import io
import os
from contextlib import asynccontextmanager
from typing import Any, Optional

from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel, Field

from ai_generator import (
    check_gemini_status,
    generate_question_paper,
    generate_quiz_structured,
    normalize_question_type,
    regenerate_single_question,
)
from database import (
    create_table,
    delete_generated_item,
    get_dashboard_stats,
    get_extracted_pdf,
    get_generated_item,
    get_history as get_legacy_quiz_attempts,
    list_extracted_pdfs,
    list_generated_items,
    save_extracted_pdf,
    save_generated_item,
    update_generated_item_pdf,
)
from pdf_generator import (
    generate_question_paper_pdf,
    generate_quiz_pdf,
    resolve_pdf_path,
)
from pdf_reader import extract_pdf_text

MAX_PDF_BYTES = 15 * 1024 * 1024  # 15 MB


@asynccontextmanager
async def lifespan(_app: FastAPI):
    create_table()
    yield


app = FastAPI(
    title="AI Quiz and Question Paper Generator API",
    version="2.0.0",
    description="FastAPI backend integrating Google Gemini AI, PDF extraction, ReportLab PDF generation, and SQLite persistence.",
    lifespan=lifespan,
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class QuizGenerateRequest(BaseModel):
    subject: str = Field(..., min_length=1, max_length=150)
    topic: str = Field(..., min_length=1, max_length=500)
    class_level: str = Field(default="", max_length=100)
    education_level: str = Field(default="", max_length=100)
    difficulty: str = Field(default="Medium")
    question_type: str = Field(default="MCQ")
    number_of_questions: int = Field(default=5, ge=1, le=25)
    additional_instructions: str = Field(default="", max_length=1000)
    source_content: str = Field(default="", max_length=35000)
    pdf_id: Optional[int] = None


class QuizRegenerateRequest(BaseModel):
    mode: str = Field(default="single")  # "single" or "all"
    subject: str = Field(..., min_length=1)
    topic: str = Field(..., min_length=1)
    class_level: str = Field(default="")
    education_level: str = Field(default="")
    question_type: str = Field(default="MCQ")
    difficulty: str = Field(default="Medium")
    number_of_questions: int = Field(default=5, ge=1, le=25)
    additional_instructions: str = Field(default="")
    source_content: str = Field(default="")
    pdf_id: Optional[int] = None
    marks: int = Field(default=1, ge=1, le=50)
    target_question: str = Field(default="")
    existing_questions: list[str] = Field(default_factory=list)


class SaveGeneratedRequest(BaseModel):
    id: Optional[int] = None
    kind: str = Field(default="quiz")  # "quiz" or "paper"
    title: str = Field(..., min_length=1, max_length=250)
    subject: str = Field(..., min_length=1, max_length=150)
    topic: str = Field(default="", max_length=500)
    class_level: str = Field(default="", max_length=100)
    education_level: str = Field(default="", max_length=100)
    difficulty: str = Field(default="Medium")
    question_type: str = Field(default="MCQ")
    total_questions: int = Field(..., ge=1)
    total_marks: int = Field(default=0, ge=0)
    status: str = Field(default="Saved")
    source_type: str = Field(default="topic")
    source_filename: str = Field(default="")
    content: dict[str, Any]


class PaperGenerateRequest(BaseModel):
    institution_name: str = Field(..., min_length=1, max_length=200)
    exam_title: str = Field(..., min_length=1, max_length=200)
    subject: str = Field(..., min_length=1, max_length=150)
    class_semester: str = Field(default="", max_length=100)
    academic_year: str = Field(default="2026-27", max_length=40)
    total_marks: int = Field(default=50, ge=5, le=500)
    duration: str = Field(default="2 Hours", max_length=60)
    number_of_questions: int = Field(default=10, ge=1, le=40)
    difficulty: str = Field(default="Medium")
    question_types: list[str] = Field(default_factory=lambda: ["MCQ", "Short Answer", "Long Answer"])
    topic: str = Field(default="", max_length=2000)
    source_content: str = Field(default="", max_length=35000)
    pdf_id: Optional[int] = None
    additional_instructions: str = Field(default="", max_length=1000)
    save_to_history: bool = True


class PaperDownloadRequest(BaseModel):
    item_id: Optional[int] = None
    kind: str = Field(default="paper")  # "paper" or "quiz"
    include_answers: bool = False
    payload: dict[str, Any]


class PdfQuizRequest(BaseModel):
    pdf_id: int
    subject: str = Field(default="Uploaded Document")
    class_level: str = Field(default="")
    education_level: str = Field(default="")
    difficulty: str = Field(default="Medium")
    question_type: str = Field(default="MCQ")
    number_of_questions: int = Field(default=5, ge=1, le=25)
    additional_instructions: str = Field(default="")


def _resolve_source_text(topic: str, source_content: str, pdf_id: Optional[int]) -> tuple[str, str, str]:
    if pdf_id is not None:
        pdf_rec = get_extracted_pdf(pdf_id)
        if not pdf_rec:
            raise HTTPException(status_code=404, detail="Selected PDF record was not found.")
        return pdf_rec["extracted_text"], "pdf", pdf_rec["filename"]
    cleaned_source = (source_content or "").strip()
    if cleaned_source:
        return cleaned_source, "topic", ""
    return topic.strip(), "topic", ""


def _handle_ai_error(exc: Exception) -> HTTPException:
    if isinstance(exc, ValueError):
        return HTTPException(status_code=400, detail=str(exc))
    if isinstance(exc, RuntimeError) or "503" in str(exc) or "UNAVAILABLE" in str(exc).upper():
        return HTTPException(status_code=503, detail=str(exc))
    return HTTPException(status_code=502, detail=f"Gemini AI generation error: {exc}")


async def _process_pdf_upload(file: UploadFile) -> dict:
    filename = file.filename or "document.pdf"
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only .pdf files are supported.")

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded PDF file is empty.")
    if len(raw_bytes) > MAX_PDF_BYTES:
        raise HTTPException(
            status_code=400,
            detail="PDF file exceeds the 15 MB size limit.",
        )
    if not raw_bytes.lstrip().startswith(b"%PDF"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file signature. Please upload a valid PDF document.",
        )

    try:
        extracted_text = extract_pdf_text(io.BytesIO(raw_bytes))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=422,
            detail=f"Could not extract text from PDF: {exc}",
        ) from exc

    pdf_id = save_extracted_pdf(filename, len(raw_bytes), extracted_text)
    return {
        "pdf_id": pdf_id,
        "filename": filename,
        "file_size": len(raw_bytes),
        "char_count": len(extracted_text),
        "extracted_text": extracted_text,
        "preview": extracted_text[:3000],
    }


@app.get("/api/health")
def health(verify_ai: bool = Query(default=False)):
    db_ok = True
    try:
        create_table()
    except Exception:
        db_ok = False

    gemini = check_gemini_status(verify_live=verify_ai)
    return {
        "status": "ok" if db_ok else "degraded",
        "backend": "connected",
        "database": "connected" if db_ok else "error",
        "gemini": gemini,
        "version": app.version,
    }


@app.get("/api/dashboard/stats")
def dashboard_stats():
    return get_dashboard_stats()


@app.post("/api/quiz/generate")
def api_generate_quiz(req: QuizGenerateRequest):
    content, source_type, source_filename = _resolve_source_text(
        f"{req.subject} - {req.topic}", req.source_content, req.pdf_id
    )
    try:
        quiz = generate_quiz_structured(
            content=content,
            subject=req.subject,
            topic=req.topic,
            class_level=req.class_level,
            education_level=req.education_level,
            question_type=req.question_type,
            difficulty=req.difficulty,
            number=req.number_of_questions,
            additional_instructions=req.additional_instructions,
        )
        return {
            **quiz,
            "class_level": req.class_level,
            "education_level": req.education_level,
            "question_type": normalize_question_type(req.question_type),
            "difficulty": req.difficulty,
            "source_type": source_type,
            "source_filename": source_filename,
        }
    except Exception as exc:
        raise _handle_ai_error(exc) from exc


@app.post("/api/quiz/regenerate")
def api_regenerate_quiz(req: QuizRegenerateRequest):
    content, _, _ = _resolve_source_text(
        f"{req.subject} - {req.topic}", req.source_content, req.pdf_id
    )
    try:
        if req.mode == "all":
            quiz = generate_quiz_structured(
                content=content,
                subject=req.subject,
                topic=req.topic,
                class_level=req.class_level,
                education_level=req.education_level,
                question_type=req.question_type,
                difficulty=req.difficulty,
                number=req.number_of_questions,
                additional_instructions=req.additional_instructions,
            )
            return quiz

        question = regenerate_single_question(
            content=content,
            subject=req.subject,
            topic=req.topic,
            question_type=req.question_type,
            difficulty=req.difficulty,
            marks=req.marks,
            existing_questions=req.existing_questions,
            target_question=req.target_question,
            additional_instructions=req.additional_instructions,
        )
        return {"question": question}
    except Exception as exc:
        raise _handle_ai_error(exc) from exc


@app.post("/api/quiz/save")
def api_save_quiz(req: SaveGeneratedRequest):
    item_id = save_generated_item(
        kind=req.kind,
        title=req.title,
        subject=req.subject,
        topic=req.topic,
        class_level=req.class_level,
        education_level=req.education_level,
        difficulty=req.difficulty,
        question_type=req.question_type,
        total_questions=req.total_questions,
        total_marks=req.total_marks,
        status=req.status,
        source_type=req.source_type,
        source_filename=req.source_filename,
        content=req.content,
    )
    return {"id": item_id, "message": "Saved to database.", "item": get_generated_item(item_id)}


@app.post("/api/paper/generate")
def api_generate_paper(req: PaperGenerateRequest):
    content, source_type, source_filename = _resolve_source_text(
        f"{req.subject} - {req.topic}", req.source_content, req.pdf_id
    )
    if not content.strip():
        raise HTTPException(
            status_code=400,
            detail="Provide a syllabus/topic, paste study content, or select an uploaded PDF.",
        )

    try:
        paper = generate_question_paper(
            institution_name=req.institution_name,
            exam_title=req.exam_title,
            subject=req.subject,
            class_semester=req.class_semester,
            academic_year=req.academic_year,
            total_marks=req.total_marks,
            duration=req.duration,
            number_of_questions=req.number_of_questions,
            difficulty=req.difficulty,
            question_types=req.question_types,
            content=content,
            additional_instructions=req.additional_instructions,
        )
    except Exception as exc:
        raise _handle_ai_error(exc) from exc

    pdf_path = generate_question_paper_pdf(paper, include_answers=False)
    total_q = sum(len(s.get("questions", [])) for s in paper.get("sections", []))
    joined_types = ", ".join(
        dict.fromkeys(normalize_question_type(t) for t in req.question_types if t)
    ) or "Mixed"

    saved_id = None
    if req.save_to_history:
        saved_id = save_generated_item(
            kind="paper",
            title=paper["exam_title"],
            subject=paper["subject"],
            topic=req.topic or source_filename or paper["subject"],
            class_level=paper["class_semester"],
            education_level=paper["academic_year"],
            difficulty=paper["difficulty"],
            question_type=joined_types,
            total_questions=total_q,
            total_marks=paper["total_marks"],
            status="PDF Generated",
            source_type=source_type,
            source_filename=source_filename,
            pdf_filename=pdf_path.name,
            content=paper,
        )

    return {
        "id": saved_id,
        "pdf_filename": pdf_path.name,
        "paper": paper,
    }


@app.post("/api/paper/download")
def api_download_paper(req: PaperDownloadRequest):
    if req.kind == "quiz":
        pdf_path = generate_quiz_pdf(req.payload, include_answers=req.include_answers)
    else:
        pdf_path = generate_question_paper_pdf(
            req.payload, include_answers=req.include_answers
        )

    if req.item_id is not None:
        update_generated_item_pdf(req.item_id, pdf_path.name)

    pdf_bytes = pdf_path.read_bytes()
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{pdf_path.name}"',
            "X-Generated-Filename": pdf_path.name,
        },
    )


@app.get("/api/papers/{filename}")
def api_get_saved_pdf(filename: str):
    path = resolve_pdf_path(filename)
    if not path.exists():
        raise HTTPException(status_code=404, detail="PDF file not found.")
    return FileResponse(
        path=str(path),
        media_type="application/pdf",
        filename=path.name,
    )


@app.post("/api/pdf/upload")
@app.post("/api/pdf/extract")
async def api_upload_and_extract_pdf(file: UploadFile = File(...)):
    return await _process_pdf_upload(file)


@app.get("/api/pdfs")
def api_list_pdfs():
    return {"pdfs": list_extracted_pdfs()}


@app.post("/api/pdf/generate-quiz")
async def api_pdf_generate_quiz(
    pdf_id: Optional[int] = Form(default=None),
    subject: str = Form(default="Uploaded Study Material"),
    class_level: str = Form(default=""),
    education_level: str = Form(default=""),
    difficulty: str = Form(default="Medium"),
    question_type: str = Form(default="MCQ"),
    number_of_questions: int = Form(default=5),
    additional_instructions: str = Form(default=""),
    file: Optional[UploadFile] = File(default=None),
):
    if file is not None:
        pdf_info = await _process_pdf_upload(file)
        active_pdf_id = pdf_info["pdf_id"]
        extracted_text = pdf_info["extracted_text"]
        filename = pdf_info["filename"]
    elif pdf_id is not None:
        pdf_rec = get_extracted_pdf(pdf_id)
        if not pdf_rec:
            raise HTTPException(status_code=404, detail="PDF record not found.")
        active_pdf_id = pdf_rec["id"]
        extracted_text = pdf_rec["extracted_text"]
        filename = pdf_rec["filename"]
        pdf_info = {
            "pdf_id": pdf_rec["id"],
            "filename": filename,
            "file_size": pdf_rec["file_size"],
            "char_count": pdf_rec["char_count"],
            "preview": extracted_text[:3000],
        }
    else:
        raise HTTPException(status_code=400, detail="Provide either a PDF file or a pdf_id.")

    try:
        quiz = generate_quiz_structured(
            content=extracted_text,
            subject=subject,
            topic=filename,
            class_level=class_level,
            education_level=education_level,
            question_type=question_type,
            difficulty=difficulty,
            number=number_of_questions,
            additional_instructions=additional_instructions,
        )
        return {
            **quiz,
            "pdf": pdf_info,
            "pdf_id": active_pdf_id,
            "class_level": class_level,
            "education_level": education_level,
            "question_type": normalize_question_type(question_type),
            "difficulty": difficulty,
            "source_type": "pdf",
            "source_filename": filename,
        }
    except Exception as exc:
        raise _handle_ai_error(exc) from exc


@app.get("/api/history")
def api_history(
    search: str = Query(default=""),
    subject: str = Query(default=""),
    kind: str = Query(default=""),
    date: str = Query(default=""),
):
    items = list_generated_items(
        search=search,
        subject=subject,
        kind=kind,
        date_filter=date,
    )
    all_items = list_generated_items()
    subjects = sorted({item["subject"] for item in all_items if item.get("subject")})
    legacy_attempts = [
        {
            "topic": row[0],
            "difficulty": row[1],
            "question_type": row[2],
            "total_questions": row[3],
            "score": row[4],
            "created_at": row[5],
        }
        for row in get_legacy_quiz_attempts()
    ]
    return {
        "items": items,
        "subjects": subjects,
        "quiz_attempts": legacy_attempts,
    }


@app.get("/api/history/{item_id}")
def api_get_history_item(item_id: int):
    item = get_generated_item(item_id)
    if not item:
        raise HTTPException(status_code=404, detail="History item not found.")
    return item


@app.put("/api/history/{item_id}")
def api_update_history_item(item_id: int, req: SaveGeneratedRequest):
    existing = get_generated_item(item_id)
    if not existing:
        raise HTTPException(status_code=404, detail="History item not found.")

    # Save updated content back via direct sqlite update through a helper or re-save
    import json
    from datetime import datetime
    from database import _connect

    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with _connect() as con:
        con.execute(
            """UPDATE generated_items
               SET title = ?, subject = ?, topic = ?, total_questions = ?,
                   total_marks = ?, status = ?, content_json = ?, updated_at = ?
               WHERE id = ?""",
            (
                req.title,
                req.subject,
                req.topic,
                req.total_questions,
                req.total_marks,
                req.status,
                json.dumps(req.content),
                now,
                item_id,
            ),
        )
    return get_generated_item(item_id)


@app.get("/api/history/{item_id}/pdf")
def api_history_item_pdf(item_id: int, include_answers: bool = Query(default=False)):
    item = get_generated_item(item_id)
    if not item:
        raise HTTPException(status_code=404, detail="History item not found.")

    if item["kind"] == "quiz":
        pdf_path = generate_quiz_pdf(
            {
                **item["content"],
                "title": item["title"],
                "subject": item["subject"],
                "topic": item["topic"],
                "class_level": item["class_level"],
                "education_level": item["education_level"],
                "difficulty": item["difficulty"],
                "question_type": item["question_type"],
            },
            include_answers=True if include_answers else True,
        )
    else:
        pdf_path = generate_question_paper_pdf(
            item["content"], include_answers=include_answers
        )

    update_generated_item_pdf(item_id, pdf_path.name)
    return FileResponse(
        path=str(pdf_path),
        media_type="application/pdf",
        filename=pdf_path.name,
    )


@app.delete("/api/history/{item_id}")
def api_delete_history_item(item_id: int):
    existing = get_generated_item(item_id)
    if not existing:
        raise HTTPException(status_code=404, detail="History item not found.")
    deleted = delete_generated_item(item_id)
    if existing.get("pdf_filename"):
        try:
            pdf_path = resolve_pdf_path(existing["pdf_filename"])
            if pdf_path.exists():
                pdf_path.unlink()
        except Exception:
            pass
    return {"deleted": deleted, "id": item_id}
