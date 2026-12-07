import pandas as pd
import streamlit as st

from ai_generator import format_quiz_output, generate_questions
from database import create_table, get_history, save_result
from pdf_reader import extract_pdf_text

st.set_page_config(
    page_title="AI quiz generator",
    page_icon=":material/quiz:",
    layout="wide",
)
create_table()

st.title("AI quiz and question paper generator")
st.caption("Generate quiz questions strictly from your supplied topic, text, or PDF.")

st.session_state.setdefault("quiz_data", None)
st.session_state.setdefault("quiz_meta", None)
st.session_state.setdefault("submitted", False)
st.session_state.setdefault("last_score", 0)
st.session_state.setdefault("last_answers", [])

page = st.sidebar.radio(
    "Navigation",
    ["Generate questions", "Attempt MCQ quiz", "Quiz history"],
    key="nav_page",
)

api_key_override = st.sidebar.text_input(
    "Gemini API key (optional)",
    type="password",
    placeholder="AIza... or AQ....",
    help="Overrides GEMINI_API_KEY in .env for this session.",
    key="api_key_override",
)

if page == "Generate questions":
    st.header("Generate a question paper")
    source_type = st.segmented_control(
        "Source",
        ["Paste topic or text", "Upload a PDF"],
        default="Paste topic or text",
        key="source_type",
    )

    content = ""
    topic_label = ""

    if source_type == "Upload a PDF":
        uploaded_pdf = st.file_uploader(
            "Upload a text-based PDF", type=["pdf"], key="pdf_uploader"
        )
        if uploaded_pdf is not None:
            try:
                content = extract_pdf_text(uploaded_pdf)
                topic_label = uploaded_pdf.name
                st.success(f"PDF text extracted ({len(content)} characters).")
                preview_expander = st.expander(
                    "Preview extracted text", on_change="rerun"
                )
                if preview_expander.open:
                    with preview_expander:
                        st.text(content[:3000])
            except Exception as exc:
                st.error(f"Could not read this PDF: {exc}")
    else:
        raw_input = st.text_area(
            "Input topic or content",
            placeholder="Paste your topic or text here...",
            height=180,
            key="content_input",
        )
        content = raw_input.strip()
        if content:
            first_line = content.splitlines()[0].strip()
            topic_label = first_line[:80] + ("..." if len(first_line) > 80 else "")

    col1, col2, col3 = st.columns(3)
    with col1:
        question_type = st.selectbox(
            "Question type",
            ["MCQ", "Short Answer", "Long Answer"],
            key="question_type",
        )
    with col2:
        difficulty = st.selectbox(
            "Difficulty",
            ["Easy", "Medium", "Hard"],
            key="difficulty",
        )
    with col3:
        number = st.slider(
            "Number of questions",
            min_value=1,
            max_value=20,
            value=5,
            key="num_questions",
        )

    if st.button(
        "Generate questions",
        type="primary",
        icon=":material/auto_awesome:",
        key="generate_btn",
    ):
        if not content:
            st.warning("Please enter a topic/content or upload a readable PDF first.")
        else:
            try:
                with st.spinner("Generating questions with Gemini AI..."):
                    result = generate_questions(
                        content,
                        question_type,
                        difficulty,
                        number,
                        api_key_override=api_key_override.strip() or None,
                    )
                st.session_state.quiz_data = result
                st.session_state.quiz_meta = {
                    "topic": topic_label,
                    "difficulty": difficulty,
                    "question_type": question_type,
                }
                st.session_state.submitted = False
                st.success("Questions generated successfully.")
            except Exception as exc:
                st.error(f"Generation failed: {exc}")

    if st.session_state.quiz_data and st.session_state.quiz_meta:
        data = st.session_state.quiz_data
        meta = st.session_state.quiz_meta
        formatted_output = format_quiz_output(
            data["questions"], meta["question_type"]
        )

        st.divider()
        st.subheader("Generated questions")
        st.download_button(
            "Download questions (.txt)",
            data=formatted_output,
            file_name="question_paper.txt",
            mime="text/plain",
            icon=":material/download:",
            key="download_btn",
        )

        formatted_tab, plain_tab = st.tabs(["Formatted view", "Plain text"])
        with formatted_tab:
            for i, q in enumerate(data["questions"], start=1):
                with st.container(border=True):
                    st.markdown(f"**Q{i}. {q['question']}**")
                    options = q.get("options") or []
                    answer_display = q.get("answer", "")
                    if meta["question_type"] == "MCQ" and options:
                        for j, option in enumerate(options):
                            letter = chr(65 + j)
                            st.write(f"{letter}. {option}")
                            if option == answer_display:
                                answer_display = f"{letter}. {option}"
                    st.markdown(f"**Correct Answer:** {answer_display}")
        with plain_tab:
            st.code(formatted_output, language=None)

        if meta["question_type"] == "MCQ":
            st.info("Open 'Attempt MCQ quiz' in the sidebar to take this quiz.")

elif page == "Attempt MCQ quiz":
    st.header("Attempt your MCQ quiz")
    data = st.session_state.quiz_data
    meta = st.session_state.quiz_meta

    if not data or not meta:
        st.warning("Generate an MCQ quiz first in the Generate questions section.")
    elif meta["question_type"] != "MCQ":
        st.warning(
            "The currently generated questions are not MCQs. Generate an MCQ quiz first."
        )
    else:
        with st.form("quiz_form"):
            answers = []
            for i, q in enumerate(data["questions"]):
                st.markdown(f"**Q{i + 1}. {q['question']}**")
                options = q.get("options", [])
                selected = st.radio(
                    f"Choose an answer for question {i + 1}",
                    options,
                    key=f"answer_{i}",
                    index=None,
                    label_visibility="collapsed",
                )
                answers.append(selected)
            submitted = st.form_submit_button("Submit quiz", type="primary")

        if submitted:
            score = sum(
                1
                for q, answer in zip(data["questions"], answers)
                if answer == q["answer"]
            )
            total = len(data["questions"])
            st.session_state.submitted = True
            st.session_state.last_score = score
            st.session_state.last_answers = answers
            save_result(
                meta["topic"], meta["difficulty"], meta["question_type"], total, score
            )

        if st.session_state.submitted:
            score = st.session_state.last_score
            answers = st.session_state.last_answers
            total = len(data["questions"])
            st.success(f"Your score: {score} / {total}")
            st.progress(score / total if total else 0)
            for i, (q, answer) in enumerate(zip(data["questions"], answers), start=1):
                correct = answer == q["answer"]
                st.markdown(f"**Q{i}. {q['question']}**")
                st.write("Your answer:", answer if answer else "Not answered")
                st.write("Correct answer:", q["answer"])
                st.write("Result:", "Correct" if correct else "Incorrect")
                st.divider()

elif page == "Quiz history":
    st.header("Previous quiz attempts")
    rows = get_history()
    if rows:
        df = pd.DataFrame(
            rows,
            columns=[
                "Topic",
                "Difficulty",
                "Question Type",
                "Total Questions",
                "Score",
                "Date",
            ],
        )
        st.dataframe(
            df,
            width="stretch",
            hide_index=True,
            alt="Previous quiz attempts history table",
        )
    else:
        st.info("No quiz attempts have been saved yet.")
