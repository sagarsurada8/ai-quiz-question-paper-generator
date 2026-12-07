import re
from datetime import datetime
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    HRFlowable,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

GENERATED_PAPERS_DIR = Path(__file__).resolve().parent / "generated_papers"


class NumberedCanvas(canvas.Canvas):
    """Canvas that adds subtle header rules and Page X of Y footers."""

    def __init__(self, *args, footer_label: str = "AI Quiz & Question Paper Generator", **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []
        self._footer_label = footer_label

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        total_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self._draw_footer(total_pages)
            super().showPage()
        super().save()

    def _draw_footer(self, total_pages: int):
        page_num = self._pageNumber
        width, _ = A4
        self.saveState()
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.6)
        self.line(18 * mm, 15 * mm, width - 18 * mm, 15 * mm)
        self.setFont("Helvetica", 8.5)
        self.setFillColor(colors.HexColor("#64748B"))
        self.drawString(18 * mm, 10.5 * mm, self._footer_label[:75])
        self.drawRightString(width - 18 * mm, 10.5 * mm, f"Page {page_num} of {total_pages}")
        self.restoreState()


def sanitize_filename(name: str, prefix: str = "paper") -> str:
    """Create a safe PDF filename inside generated_papers/."""
    GENERATED_PAPERS_DIR.mkdir(parents=True, exist_ok=True)
    slug = re.sub(r"[^A-Za-z0-9_-]+", "_", (name or prefix).strip()).strip("_")[:48]
    if not slug:
        slug = prefix
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    return f"{slug}_{stamp}.pdf"


def resolve_pdf_path(filename: str) -> Path:
    """Resolve a filename safely inside generated_papers/."""
    GENERATED_PAPERS_DIR.mkdir(parents=True, exist_ok=True)
    safe_name = Path(filename).name
    target = (GENERATED_PAPERS_DIR / safe_name).resolve()
    if target.parent != GENERATED_PAPERS_DIR.resolve():
        raise ValueError("Invalid PDF filename.")
    return target


def _build_styles():
    base = getSampleStyleSheet()
    return {
        "institution": ParagraphStyle(
            "InstitutionHeader",
            parent=base["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=15,
            leading=19,
            alignment=TA_CENTER,
            textColor=colors.HexColor("#171B2D"),
            spaceAfter=2,
        ),
        "exam_title": ParagraphStyle(
            "ExamTitle",
            parent=base["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=12,
            leading=16,
            alignment=TA_CENTER,
            textColor=colors.HexColor("#334155"),
            spaceAfter=6,
        ),
        "meta": ParagraphStyle(
            "MetaCell",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9.5,
            leading=13,
            textColor=colors.HexColor("#1E293B"),
        ),
        "section_heading": ParagraphStyle(
            "SectionHeading",
            parent=base["Heading3"],
            fontName="Helvetica-Bold",
            fontSize=11,
            leading=15,
            textColor=colors.HexColor("#171B2D"),
            spaceBefore=10,
            spaceAfter=4,
        ),
        "instructions_title": ParagraphStyle(
            "InstructionsTitle",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=9.5,
            leading=13,
            textColor=colors.HexColor("#171B2D"),
            spaceAfter=2,
        ),
        "instructions": ParagraphStyle(
            "InstructionsBody",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9,
            leading=13,
            textColor=colors.HexColor("#334155"),
            leftIndent=8,
            spaceAfter=2,
        ),
        "question": ParagraphStyle(
            "QuestionText",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=10,
            leading=14,
            textColor=colors.HexColor("#0F172A"),
        ),
        "marks": ParagraphStyle(
            "MarksText",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=9,
            leading=13,
            alignment=TA_RIGHT,
            textColor=colors.HexColor("#475569"),
        ),
        "option": ParagraphStyle(
            "OptionText",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9.5,
            leading=13,
            leftIndent=18,
            textColor=colors.HexColor("#1E293B"),
            spaceAfter=2,
        ),
        "answer": ParagraphStyle(
            "AnswerText",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9.5,
            leading=13,
            leftIndent=12,
            textColor=colors.HexColor("#1E293B"),
            spaceAfter=4,
        ),
    }


def _question_row(number: int, text: str, marks: int, styles: dict) -> Table:
    q_para = Paragraph(f"<b>Q{number}.</b> {escape(text)}", styles["question"])
    m_para = Paragraph(f"[{marks} {'Mark' if marks == 1 else 'Marks'}]", styles["marks"])
    tbl = Table([[q_para, m_para]], colWidths=[148 * mm, 26 * mm])
    tbl.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ]
        )
    )
    return tbl


def generate_question_paper_pdf(
    paper_data: dict,
    *,
    include_answers: bool = False,
    filename: str | None = None,
) -> Path:
    """Render a university-style question paper PDF and return its file path."""
    styles = _build_styles()
    institution = paper_data.get("institution_name") or "Department of Academic Studies"
    exam_title = paper_data.get("exam_title") or paper_data.get("title") or "Examination Question Paper"
    subject = paper_data.get("subject") or "General Studies"
    class_semester = paper_data.get("class_semester") or "All Levels"
    academic_year = paper_data.get("academic_year") or str(datetime.now().year)
    duration = paper_data.get("duration") or "3 Hours"
    total_marks = paper_data.get("total_marks") or 0
    difficulty = paper_data.get("difficulty") or "Medium"
    instructions = paper_data.get("instructions") or [
        "All questions are compulsory unless stated otherwise.",
        "Figures to the right indicate full marks.",
        "Write neat and legible answers.",
    ]
    sections = paper_data.get("sections") or []

    pdf_name = filename or sanitize_filename(f"{subject}_{exam_title}", prefix="question_paper")
    output_path = resolve_pdf_path(pdf_name)

    doc = SimpleDocTemplate(
        str(output_path),
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=20 * mm,
        title=exam_title,
        author=institution,
    )

    story = [
        Paragraph(escape(institution.upper()), styles["institution"]),
        Paragraph(escape(exam_title), styles["exam_title"]),
    ]

    meta_rows = [
        [
            Paragraph(f"<b>Subject:</b> {escape(str(subject))}", styles["meta"]),
            Paragraph(f"<b>Class / Semester:</b> {escape(str(class_semester))}", styles["meta"]),
        ],
        [
            Paragraph(f"<b>Academic Year:</b> {escape(str(academic_year))}", styles["meta"]),
            Paragraph(f"<b>Duration:</b> {escape(str(duration))}", styles["meta"]),
        ],
        [
            Paragraph(f"<b>Difficulty:</b> {escape(str(difficulty))}", styles["meta"]),
            Paragraph(f"<b>Maximum Marks:</b> {escape(str(total_marks))}", styles["meta"]),
        ],
    ]
    meta_table = Table(meta_rows, colWidths=[87 * mm, 87 * mm])
    meta_table.setStyle(
        TableStyle(
            [
                ("BOX", (0, 0), (-1, -1), 0.7, colors.HexColor("#94A3B8")),
                ("INNERGRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.extend([meta_table, Spacer(1, 8)])

    story.append(Paragraph("General Instructions:", styles["instructions_title"]))
    for idx, instr in enumerate(instructions, start=1):
        story.append(Paragraph(f"{idx}. {escape(str(instr))}", styles["instructions"]))

    story.extend(
        [
            Spacer(1, 4),
            HRFlowable(width="100%", thickness=1, color=colors.HexColor("#171B2D")),
            Spacer(1, 6),
        ]
    )

    q_counter = 1
    answer_entries = []

    for section in sections:
        sec_title = section.get("title") or "Section"
        sec_questions = section.get("questions") or []
        sec_marks = sum(int(q.get("marks", 1)) for q in sec_questions)
        sec_label = f"{sec_title}  (Total: {sec_marks} Marks)"
        story.append(Paragraph(escape(sec_label), styles["section_heading"]))
        if section.get("instructions"):
            story.append(Paragraph(escape(str(section["instructions"])), styles["instructions"]))

        for q in sec_questions:
            marks = int(q.get("marks", 1))
            story.append(_question_row(q_counter, q.get("question", ""), marks, styles))
            options = q.get("options") or []
            for opt_idx, opt in enumerate(options):
                letter = chr(65 + opt_idx)
                story.append(Paragraph(f"({letter}) {escape(str(opt))}", styles["option"]))
            story.append(Spacer(1, 4))
            answer_entries.append((q_counter, q))
            q_counter += 1

    if include_answers and answer_entries:
        story.append(PageBreak())
        story.append(Paragraph(escape(f"{exam_title} — Answer Key"), styles["institution"]))
        story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#64748B")))
        story.append(Spacer(1, 8))
        for q_num, q in answer_entries:
            ans = escape(str(q.get("answer", "")))
            exp = str(q.get("explanation", "")).strip()
            line = f"<b>Q{q_num}. Answer:</b> {ans}"
            if exp:
                line += f"<br/><i>Explanation:</i> {escape(exp)}"
            story.append(Paragraph(line, styles["answer"]))

    doc.build(
        story,
        canvasmaker=lambda *args, **kwargs: NumberedCanvas(
            *args, footer_label=f"{institution} | {subject}", **kwargs
        ),
    )
    return output_path


def generate_quiz_pdf(
    quiz_data: dict,
    *,
    include_answers: bool = True,
    filename: str | None = None,
) -> Path:
    """Render a structured quiz PDF and return its file path inside generated_papers/."""
    questions = quiz_data.get("questions") or []
    total_marks = sum(int(q.get("marks", 1)) for q in questions)
    paper_like = {
        "institution_name": quiz_data.get("institution_name") or "AI Quiz & Assessment Studio",
        "exam_title": quiz_data.get("title") or "Generated Quiz",
        "subject": quiz_data.get("subject") or "General",
        "class_semester": quiz_data.get("class_level") or quiz_data.get("education_level") or "All Levels",
        "academic_year": datetime.now().strftime("%Y-%m-%d"),
        "duration": f"{max(10, len(questions) * 2)} Mins",
        "total_marks": total_marks,
        "difficulty": quiz_data.get("difficulty") or "Medium",
        "instructions": [
            f"Topic: {quiz_data.get('topic') or 'Custom Input'}",
            f"Total Questions: {len(questions)} | Maximum Marks: {total_marks}",
            "Answer all questions carefully.",
        ],
        "sections": [
            {
                "title": f"Quiz Questions ({quiz_data.get('question_type') or 'Mixed'})",
                "questions": questions,
            }
        ],
    }
    pdf_name = filename or sanitize_filename(
        quiz_data.get("title") or quiz_data.get("subject") or "quiz", prefix="quiz"
    )
    return generate_question_paper_pdf(
        paper_like, include_answers=include_answers, filename=pdf_name
    )
