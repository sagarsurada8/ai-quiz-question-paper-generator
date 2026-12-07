import json
import os
import re
import time
from pathlib import Path
from typing import Callable

from dotenv import load_dotenv
from google import genai
from google.genai import errors as genai_errors

ENV_PATH = Path(__file__).resolve().parent / ".env"
FALLBACK_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-3.6-flash",
    "gemini-3.1-flash-lite",
]

QUESTION_TYPE_MAP = {
    "multiple choice questions": "MCQ",
    "multiple choice questions (mcq)": "MCQ",
    "mcq": "MCQ",
    "true/false": "True/False",
    "true or false": "True/False",
    "short answer": "Short Answer",
    "long answer": "Long Answer",
}


def normalize_question_type(value: str) -> str:
    cleaned = (value or "MCQ").strip().lower()
    return QUESTION_TYPE_MAP.get(cleaned, value.strip() or "MCQ")


def _load_api_config(api_key_override: str | None = None) -> tuple[str, str]:
    load_dotenv(dotenv_path=ENV_PATH, override=True)
    raw_key = api_key_override if api_key_override else os.getenv("GEMINI_API_KEY")
    api_key = (raw_key or "").strip().strip('"').strip("'")
    model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"
    return api_key, model


def _get_gemini_client(api_key_override: str | None = None) -> tuple[genai.Client, str]:
    api_key, model = _load_api_config(api_key_override=api_key_override)
    if not api_key or api_key == "PASTE_YOUR_API_KEY_HERE":
        raise ValueError("Gemini API key is missing. Add it to your .env file.")

    if not (api_key.startswith("AIza") or api_key.startswith("AQ.")):
        raise ValueError(
            "The configured GEMINI_API_KEY does not look like a valid Google Gemini key "
            "(expected 'AIza...' or 'AQ....' from Google AI Studio). "
            "Check AI_Quiz_Generator/.env or enter a valid key in the sidebar."
        )

    return genai.Client(api_key=api_key), model


def check_gemini_status(verify_live: bool = False) -> dict:
    """Return Gemini API configuration/connectivity status without exposing secrets."""
    api_key, model = _load_api_config()
    configured = bool(api_key and api_key != "PASTE_YOUR_API_KEY_HERE")
    valid_format = bool(configured and (api_key.startswith("AIza") or api_key.startswith("AQ.")))

    if not configured:
        return {
            "configured": False,
            "valid_format": False,
            "connected": False,
            "model": model,
            "message": "GEMINI_API_KEY is missing in backend .env.",
        }

    if not valid_format:
        return {
            "configured": True,
            "valid_format": False,
            "connected": False,
            "model": model,
            "message": "GEMINI_API_KEY format is invalid. Update backend .env.",
        }

    if not verify_live:
        return {
            "configured": True,
            "valid_format": True,
            "connected": True,
            "model": model,
            "message": "Gemini API key configured and ready.",
        }

    try:
        client = genai.Client(api_key=api_key)
        next(iter(client.models.list()), None)
        return {
            "configured": True,
            "valid_format": True,
            "connected": True,
            "model": model,
            "message": "Connected to Google Gemini API.",
        }
    except Exception as exc:
        return {
            "configured": True,
            "valid_format": True,
            "connected": False,
            "model": model,
            "message": f"Gemini API connection failed: {exc}",
        }


def _strip_json_fences(raw_text: str) -> str:
    text = (raw_text or "").strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    return text.strip()


def _is_transient_ai_error(exc: Exception) -> bool:
    code = getattr(exc, "code", None)
    if code in (429, 500, 502, 503, 504):
        return True
    msg = str(exc).upper()
    return any(tok in msg for tok in ("503", "429", "UNAVAILABLE", "HIGH DEMAND", "OVERLOADED", "RESOURCE_EXHAUSTED"))


def _generate_content_resilient(
    client: genai.Client,
    primary_model: str,
    contents: str,
):
    """Call Gemini with automatic fallback across Flash models on transient 503/429 demand spikes."""
    candidates = [primary_model] + [m for m in FALLBACK_MODELS if m != primary_model]
    last_transient: Exception | None = None

    for idx, candidate in enumerate(candidates):
        try:
            return client.models.generate_content(
                model=candidate,
                contents=contents,
                config={"response_mime_type": "application/json"},
            )
        except genai_errors.APIError as exc:
            if _is_transient_ai_error(exc) and idx + 1 < len(candidates):
                last_transient = exc
                time.sleep(1.0)
                continue
            if _is_transient_ai_error(exc):
                raise RuntimeError(
                    "Gemini AI servers are experiencing temporary high demand (503). "
                    "Automatic fallback retries were also busy — please wait a few seconds and try again."
                ) from exc
            raise

    raise RuntimeError(
        f"Gemini AI is temporarily unavailable due to high demand: {last_transient}"
    )


def _parse_json_with_retry(
    client: genai.Client,
    model: str,
    prompt: str,
    validator_fn: Callable[[dict], dict],
    max_attempts: int = 2,
) -> dict:
    """Call Gemini and parse/validate JSON with one controlled retry on schema/JSON errors."""
    last_error: Exception | None = None
    active_prompt = prompt

    for attempt in range(max_attempts):
        response = _generate_content_resilient(client, model, active_prompt)
        raw_text = _strip_json_fences(response.text or "")
        try:
            parsed = json.loads(raw_text)
            if not isinstance(parsed, dict):
                raise ValueError("AI output must be a JSON object.")
            return validator_fn(parsed)
        except Exception as exc:
            last_error = exc
            if attempt + 1 < max_attempts:
                active_prompt = (
                    f"{prompt}\n\n"
                    f"CORRECTION REQUIRED: Your previous JSON failed validation ({exc}). "
                    "Return valid JSON strictly matching the requested schema and exact counts."
                )

    raise ValueError(f"Gemini returned invalid structured output: {last_error}")


def _normalize_single_question(raw_q: dict, expected_type: str, default_difficulty: str, default_marks: int) -> dict:
    if not isinstance(raw_q, dict) or "question" not in raw_q or "answer" not in raw_q:
        raise ValueError("A generated question is missing required fields.")

    q_type = normalize_question_type(str(raw_q.get("type") or expected_type))
    question_text = str(raw_q.get("question") or "").strip()
    answer_text = str(raw_q.get("answer") or "").strip()
    explanation_text = str(raw_q.get("explanation") or "").strip()
    q_diff = str(raw_q.get("difficulty") or default_difficulty).strip() or "Medium"
    if q_diff.lower() == "mixed":
        q_diff = "Medium"

    try:
        marks = max(1, int(raw_q.get("marks") or default_marks))
    except (TypeError, ValueError):
        marks = default_marks

    raw_options = [str(opt).strip() for opt in (raw_q.get("options") or []) if str(opt).strip()]

    if not question_text or not answer_text:
        raise ValueError("A generated question or answer was empty.")

    if q_type == "MCQ":
        if len(raw_options) != 4:
            raise ValueError("An MCQ must have exactly 4 non-empty options.")
        if answer_text not in raw_options:
            # Handle letter-only answers like "A" or "B." if Gemini emitted a label
            letter_match = re.match(r"^([A-Da-d])(?:[.)\s]|$)", answer_text)
            if letter_match:
                idx = ord(letter_match.group(1).upper()) - 65
                if 0 <= idx < 4:
                    answer_text = raw_options[idx]
            if answer_text not in raw_options:
                raise ValueError("An MCQ answer must match one of its 4 options.")
        options = raw_options
    elif q_type == "True/False":
        options = ["True", "False"]
        lower_ans = answer_text.lower()
        if lower_ans in ("true", "t", "yes"):
            answer_text = "True"
        elif lower_ans in ("false", "f", "no"):
            answer_text = "False"
        else:
            raise ValueError("A True/False question answer must be 'True' or 'False'.")
    else:
        options = []

    return {
        "question": question_text,
        "type": q_type,
        "options": options,
        "answer": answer_text,
        "explanation": explanation_text,
        "marks": marks,
        "difficulty": q_diff,
    }


def format_quiz_output(questions: list[dict], question_type: str) -> str:
    """Format generated questions and answers in the required plain-text structure."""
    blocks = []
    for index, item in enumerate(questions, start=1):
        lines = [f"Q{index}. {item['question']}", ""]
        options = item.get("options") or []
        answer = item["answer"]

        if question_type == "MCQ" and options:
            answer_display = answer
            for opt_index, option in enumerate(options):
                letter = chr(65 + opt_index)
                lines.append(f"{letter}. {option}")
                if option == answer:
                    answer_display = f"{letter}. {option}"
            lines.append("")
            lines.append(f"Correct Answer: {answer_display}")
        else:
            lines.append(f"Correct Answer: {answer}")

        blocks.append("\n".join(lines))

    return "\n\n".join(blocks)


def generate_questions(
    content: str,
    question_type: str,
    difficulty: str,
    number: int,
    api_key_override: str | None = None,
) -> dict:
    """Generate quiz questions strictly from the supplied topic or content (used by Streamlit app)."""
    client, model = _get_gemini_client(api_key_override=api_key_override)
    norm_type = normalize_question_type(question_type)

    prompt = f"""
Generate quiz questions only from the following input.

Input topic/content:
{content[:30000]}

Requirements:
- Generate exactly {number} questions.
- Difficulty: {difficulty.upper()}.
- Question type: {norm_type.upper()}.
- Use only the supplied topic or content.
- Keep questions clear, relevant, and non-repetitive.
- For MCQs, provide exactly 4 options (representing A, B, C, D) and indicate the correct answer matching one option verbatim.
- For short and long answers, provide a concise expected answer and an empty options array.
- Do not generate an introduction, conclusion, explanations, extra notes, or unrelated content.

Return valid JSON only, in this exact structure:
{{
  "questions": [
    {{
      "question": "Question text",
      "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
      "answer": "Exact correct option text or concise expected answer"
    }}
  ]
}}
"""

    def validate(data: dict) -> dict:
        questions = data.get("questions")
        if not isinstance(questions, list) or not questions:
            raise ValueError("The AI response did not contain a valid questions list.")
        if len(questions) > number:
            questions = questions[:number]
        elif len(questions) < number:
            raise ValueError(f"Expected {number} questions, but received {len(questions)}.")

        normalized = []
        for q in questions:
            item = _normalize_single_question(q, norm_type, difficulty, default_marks=1)
            normalized.append(
                {
                    "question": item["question"],
                    "options": item["options"],
                    "answer": item["answer"],
                }
            )
        return {"questions": normalized}

    return _parse_json_with_retry(client, model, prompt, validate)


def generate_quiz_structured(
    *,
    content: str,
    subject: str,
    topic: str,
    class_level: str = "",
    education_level: str = "",
    question_type: str = "MCQ",
    difficulty: str = "Medium",
    number: int = 5,
    additional_instructions: str = "",
) -> dict:
    """Generate structured quiz questions with answers, explanations, marks, and difficulty."""
    client, model = _get_gemini_client()
    norm_type = normalize_question_type(question_type)
    default_marks = 1 if norm_type in ("MCQ", "True/False") else (3 if norm_type == "Short Answer" else 5)

    prompt = f"""
You are an expert academic assessment designer. Generate a structured quiz strictly based on the provided details and source content.

Subject: {subject}
Topic / Context: {topic}
Class / Semester: {class_level or "General"}
Education Level: {education_level or "General"}
Question Type: {norm_type}
Difficulty: {difficulty}
Number of Questions: {number}
Additional Instructions: {additional_instructions or "None"}

SOURCE CONTENT:
{content[:30000]}

Requirements:
- Generate EXACTLY {number} clear, non-repetitive questions grounded in the source content/topic.
- For MCQ: provide exactly 4 distinct options and set "answer" verbatim to one of those 4 options.
- For True/False: set "options" to ["True", "False"] and "answer" to "True" or "False".
- For Short Answer and Long Answer: set "options" to [] and provide a clear model answer in "answer".
- If Difficulty is "Mixed", vary question difficulties across Easy, Medium, and Hard.
- Include a concise educational "explanation" for each answer.
- Set integer "marks" per question (default {default_marks} for {norm_type}).

Return valid JSON only in this exact schema:
{{
  "title": "Concise quiz title",
  "questions": [
    {{
      "question": "Question text",
      "type": "{norm_type}",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": "Exact correct answer",
      "explanation": "Why this answer is correct",
      "marks": {default_marks},
      "difficulty": "Easy"
    }}
  ]
}}
"""

    def validate(data: dict) -> dict:
        questions = data.get("questions")
        if not isinstance(questions, list) or not questions:
            raise ValueError("Gemini did not return a valid questions list.")
        if len(questions) > number:
            questions = questions[:number]
        elif len(questions) < number:
            raise ValueError(f"Expected {number} questions, got {len(questions)}.")

        normalized = []
        for idx, q in enumerate(questions, start=1):
            item = _normalize_single_question(q, norm_type, difficulty, default_marks)
            item["id"] = idx
            normalized.append(item)

        title = str(data.get("title") or f"{subject}: {topic}".strip(": ")).strip()
        return {
            "title": title,
            "subject": subject,
            "topic": topic,
            "questions": normalized,
        }

    return _parse_json_with_retry(client, model, prompt, validate)


def regenerate_single_question(
    *,
    content: str,
    subject: str,
    topic: str,
    question_type: str,
    difficulty: str,
    marks: int,
    existing_questions: list[str],
    target_question: str = "",
    additional_instructions: str = "",
) -> dict:
    """Regenerate one non-repetitive replacement question using Gemini."""
    client, model = _get_gemini_client()
    norm_type = normalize_question_type(question_type)
    avoid_list = "\n".join(f"- {q}" for q in existing_questions[:20]) or "- None"

    prompt = f"""
Generate 1 brand-new replacement {difficulty}-level {norm_type} question grounded in the source content below.

Subject: {subject}
Topic: {topic}
Marks: {marks}
Additional Instructions: {additional_instructions or "None"}

SOURCE CONTENT:
{content[:25000]}

Do NOT repeat or closely paraphrase any of these existing questions:
{avoid_list}
(Replacing question: {target_question})

Return valid JSON only:
{{
  "question": "New question text",
  "type": "{norm_type}",
  "options": [],
  "answer": "Exact answer",
  "explanation": "Short explanation",
  "marks": {marks},
  "difficulty": "{difficulty}"
}}
"""

    def validate(data: dict) -> dict:
        return _normalize_single_question(data, norm_type, difficulty, marks)

    return _parse_json_with_retry(client, model, prompt, validate)


def generate_question_paper(
    *,
    institution_name: str,
    exam_title: str,
    subject: str,
    class_semester: str,
    academic_year: str,
    total_marks: int,
    duration: str,
    number_of_questions: int,
    difficulty: str,
    question_types: list[str],
    content: str,
    additional_instructions: str = "",
) -> dict:
    """Generate a structured, sectioned university/college examination paper via Gemini."""
    client, model = _get_gemini_client()
    norm_types = [normalize_question_type(t) for t in question_types if t]
    if not norm_types:
        norm_types = ["MCQ", "Short Answer", "Long Answer"]

    prompt = f"""
You are a senior university examination controller. Design a formal examination question paper strictly based on the following specification and syllabus/content.

Institution Name: {institution_name}
Examination Title: {exam_title}
Subject: {subject}
Class / Semester: {class_semester}
Academic Year: {academic_year}
Total Marks: {total_marks}
Examination Duration: {duration}
Total Number of Questions: {number_of_questions}
Difficulty: {difficulty}
Included Question Types: {", ".join(norm_types)}
Additional Instructions: {additional_instructions or "None"}

SYLLABUS / STUDY CONTENT:
{content[:30000]}

Requirements:
1. Organize questions into logical Sections (e.g., "Section A – Multiple Choice Questions", "Section B – Short Answer Questions", "Section C – Long Answer Questions") matching the included question types.
2. Generate EXACTLY {number_of_questions} questions in total across all sections.
3. Allocate positive integer "marks" to every question so that the SUM of marks across all questions equals EXACTLY {total_marks}.
4. Include 3 to 5 clear general examination instructions tailored to the paper.
5. For MCQ questions, provide exactly 4 options and set "answer" verbatim to one option.
6. For True/False questions, provide ["True", "False"] and set "answer" to "True" or "False".
7. For Short/Long Answer questions, provide "options": [] and a concise model "answer".
8. Include a brief "explanation" for every question.

Return valid JSON only:
{{
  "instructions": ["Instruction 1", "Instruction 2", "Instruction 3"],
  "sections": [
    {{
      "title": "Section A – Multiple Choice Questions",
      "instructions": "Attempt all questions in this section.",
      "questions": [
        {{
          "question": "Question text",
          "type": "MCQ",
          "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
          "answer": "Option 1",
          "explanation": "Brief explanation",
          "marks": 1,
          "difficulty": "Easy"
        }}
      ]
    }}
  ]
}}
"""

    def validate(data: dict) -> dict:
        raw_sections = data.get("sections")
        if not isinstance(raw_sections, list) or not raw_sections:
            raise ValueError("Gemini did not return valid paper sections.")

        cleaned_sections = []
        flat_questions = []

        for sec in raw_sections:
            sec_title = str(sec.get("title") or "Section").strip()
            sec_instr = str(sec.get("instructions") or "").strip()
            sec_qs = []
            for q in sec.get("questions") or []:
                inferred_type = normalize_question_type(str(q.get("type") or norm_types[0]))
                item = _normalize_single_question(q, inferred_type, difficulty, default_marks=2)
                sec_qs.append(item)
                flat_questions.append(item)
            if sec_qs:
                cleaned_sections.append(
                    {"title": sec_title, "instructions": sec_instr, "questions": sec_qs}
                )

        if not flat_questions:
            raise ValueError("No questions were generated for the examination paper.")

        # Ensure total question count matches requested number_of_questions when exceeded
        if len(flat_questions) > number_of_questions:
            remaining = number_of_questions
            trimmed_sections = []
            trimmed_flat = []
            for sec in cleaned_sections:
                if remaining <= 0:
                    break
                take = sec["questions"][:remaining]
                if take:
                    trimmed_sections.append(
                        {**sec, "questions": take}
                    )
                    trimmed_flat.extend(take)
                    remaining -= len(take)
            cleaned_sections = trimmed_sections
            flat_questions = trimmed_flat
        elif len(flat_questions) < number_of_questions:
            raise ValueError(
                f"Expected {number_of_questions} questions, but generated {len(flat_questions)}."
            )

        # Deterministically rebalance marks if total != total_marks and total_marks >= len(flat_questions)
        current_sum = sum(q["marks"] for q in flat_questions)
        if total_marks >= len(flat_questions) and current_sum != total_marks:
            diff = total_marks - current_sum
            idx = len(flat_questions) - 1
            while diff != 0:
                q = flat_questions[idx]
                if diff > 0:
                    q["marks"] += 1
                    diff -= 1
                elif q["marks"] > 1:
                    q["marks"] -= 1
                    diff += 1
                idx = (idx - 1) % len(flat_questions)
                if diff < 0 and all(item["marks"] <= 1 for item in flat_questions):
                    break

        q_num = 1
        for sec in cleaned_sections:
            for q in sec["questions"]:
                q["id"] = q_num
                q_num += 1

        instructions = [
            str(i).strip()
            for i in (data.get("instructions") or [])
            if str(i).strip()
        ] or [
            "All questions are compulsory unless otherwise specified.",
            "Figures to the right indicate full marks.",
            "Write concise and well-structured answers.",
        ]

        return {
            "institution_name": institution_name,
            "exam_title": exam_title,
            "subject": subject,
            "class_semester": class_semester,
            "academic_year": academic_year,
            "total_marks": sum(q["marks"] for q in flat_questions),
            "duration": duration,
            "difficulty": difficulty,
            "instructions": instructions,
            "sections": cleaned_sections,
        }

    return _parse_json_with_retry(client, model, prompt, validate)
