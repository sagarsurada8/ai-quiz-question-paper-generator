# QuizGen AI – AI Quiz and Question Paper Generator

**Tagline:** Learn • Generate • Excel  
A full-stack **Generative AI web application** that creates structured quizzes, context-aware PDF-grounded assessments, and university-grade examination papers using **Google Gemini**, **FastAPI**, **SQLite**, **ReportLab**, **Next.js**, **Bootstrap 5**, **Three.js (React Three Fiber)**, and **Framer Motion**.

---

## 1. Skills & Technologies Demonstrated

### Generative AI & Prompt Engineering
- **Google Gemini API (`google-genai` SDK):** Live inference using `gemini-3.5-flash-lite` with automatic fallback across `gemini-3.5-flash`, `gemini-3.6-flash`, and `gemini-3.1-flash-lite` on transient `503`/`429` demand spikes.
- **Structured Output Enforcement:** JSON-mode generation (`response_mime_type: "application/json"`) with schema normalization and controlled retry (`_parse_json_with_retry`).
- **Context-Grounded Generation:** Extracts text from uploaded PDFs (up to `30,000` characters) and restricts generated questions to supplied study material.
- **Assessment Design Automation:** Generates `MCQ` (4 options), `True/False`, `Short Answer`, and `Long Answer` formats across `Easy`, `Medium`, `Hard`, and `Mixed` difficulties, including answer explanations and single-question non-repetitive regeneration.
- **Sectioned Exam Paper Synthesis:** Organizes questions into sections (Section A/B/C), generates tailored examination instructions, and deterministically balances marks to match the requested `total_marks`.

### Backend & REST API Engineering
- **Python & FastAPI (`api.py`):** RESTful endpoints with Pydantic request validation, HTTP status error handling (`400`, `404`, `422`, `502`, `503`), CORS middleware, and OpenAPI Swagger documentation (`/docs`).
- **Environment & Credential Management (`python-dotenv`):** Server-side `.env` loading supporting both `AIza...` and `AQ....` Google AI Studio key formats without ever exposing secrets to the browser.

### PDF Processing & Document Generation
- **PDF Text Extraction (`pdf_reader.py` + `pypdf`):** Validates `.pdf` extension, `%PDF` file signature, and 15 MB upload limit; extracts selectable text and gracefully reports scanned/image-only PDFs (`422`).
- **Programmatic PDF Generation (`pdf_generator.py` + `ReportLab`):** Renders real multi-page examination PDFs (`A4`, custom `NumberedCanvas` with `Page X of Y` footers, institution metadata table, section headers, right-aligned marks badges, and optional Answer Key) saved inside `generated_papers/`.

### Database & Persistence
- **SQLite (`database.py` + `quiz_history.db`):**
  - `generated_items`: Stores saved quizzes and examination papers, metadata, PDF filenames, and full JSON payloads.
  - `extracted_pdfs`: Stores uploaded PDF filenames, sizes, character counts, and extracted text for reuse.
  - `quiz_history`: Preserved legacy table for Streamlit quiz attempt scores.
  - Real-time aggregation queries (`get_dashboard_stats`) powering dashboard metrics and subject/format breakdowns.

### Frontend, 3D Graphics & UI/UX
- **Next.js (App Router, JavaScript) & React 19:** Modular component architecture and dynamic client-side loading (`next/dynamic(..., { ssr: false })`).
- **Three.js, React Three Fiber (`@react-three/fiber` v9) & `@react-three/drei`:**
  - Interactive 3D Hero Scene (`HeroScene.js`) with camera parallax.
  - 3D Holographic AI Brain & Neural Network (`AIBrain.js`, `NeuralNetwork.js`).
  - Original 3D Robot Mascot (`AIRobot.js`) with mouse-tracking head and floating halo.
  - 3D Educational Assets (`FloatingBooks.js`, `FloatingPDF.js`, `PaperHeaderScene.js`, `PDFUploadScene.js`).
  - `CanvasWrapper.js` with `Suspense`, WebGL error boundary, `dpr={[1, 1.5]}`, and `prefers-reduced-motion` fallback.
- **Framer Motion, Bootstrap 5 & Custom CSS:** Responsive dark-navy sidebar (`#171B2D`), `#5146E5` indigo + `#38BDF8` electric-blue accents, frosted navbar, 3D tactile buttons/cards (`Tilt3D.js`), and print-ready CSS (`@media print`).

---

## 2. What Was Built & Upgraded in This Project

### Backend & AI Improvements
1. **Fixed Gemini API Key & Model Compatibility (`ai_generator.py`, `.env.example`):**
   - Added runtime `.env` reloading, whitespace/quote sanitization, support for `AQ.` and `AIza` keys, updated default model to `gemini-3.5-flash-lite`, and added automatic fallback retries for `503 UNAVAILABLE` spikes.
2. **Extended Database Layer (`database.py`):**
   - Resolved `DB_NAME` relative to module path and added `generated_items`, `extracted_pdfs`, CRUD operations, and SQLite dashboard statistics while preserving existing `quiz_history` functions.
3. **Added University-Grade PDF Generator (`pdf_generator.py`):**
   - Built `generate_question_paper_pdf` and `generate_quiz_pdf` outputting downloadable PDFs into `generated_papers/`.
4. **Created FastAPI REST API (`api.py`):**
   - `GET /api/health`
   - `GET /api/dashboard/stats`
   - `POST /api/quiz/generate`, `POST /api/quiz/regenerate`, `POST /api/quiz/save`
   - `POST /api/paper/generate`, `POST /api/paper/download`, `GET /api/papers/{filename}`
   - `POST /api/pdf/upload`, `POST /api/pdf/extract`, `GET /api/pdfs`, `POST /api/pdf/generate-quiz`
   - `GET /api/history`, `GET /api/history/{id}`, `PUT /api/history/{id}`, `DELETE /api/history/{id}`, `GET /api/history/{id}/pdf`
5. **Preserved Existing Streamlit App (`app.py`):**
   - Kept `app.py` working alongside the new FastAPI + Next.js stack.

### Next.js + Three.js Frontend (`frontend/`)
- **Studio Landing Page (`/` — `app/page.js`):** 3D Hero Section (`HeroScene`), live SQLite summary cards, and quick-launch cards.
- **Dashboard (`/dashboard` — `app/dashboard/page.js`):** Real SQLite metrics, subject/format breakdowns, recent activity, `PaperHeaderScene`, and `AIRobot` empty-state mascot.
- **AI Quiz Generator (`/quiz-generator` — `app/quiz-generator/page.js`):** Full form validation, live 5-stage `AIProcessingScene` during Gemini generation, inline question/option/answer/marks editing, single-question & full regeneration, save to SQLite, and PDF export.
- **Question Paper Generator (`/question-paper` — `app/question-paper/page.js`):** Supports topic/syllabus, new PDF upload, or previously extracted PDFs; sectioned paper generation; inline editing; live preview (`PaperPreview.js`); ReportLab PDF download; and print support.
- **PDF Question Extraction (`/pdf-extraction` — `app/pdf-extraction/page.js`):** Interactive `PDFUploadScene`, drag-and-drop `PDFUploader.js` with upload progress bar, extracted text preview, error handling for invalid/scanned PDFs, and PDF-grounded Gemini quiz generation.
- **Generated Papers & Preview (`/generated-papers` & `/generated-papers/[id]`):** Dedicated document library and realistic exam sheet preview with edit-and-save persistence.
- **Quiz History (`/history` — `app/history/page.js`):** Search, filter by subject/type/date, view details, download PDF, and delete records with Framer Motion animations.
- **Settings (`/settings` — `app/settings/page.js`):** Live backend, SQLite, and Gemini API status checks, theme preference (`Light` / `Slate`), and default exam paper settings (no API keys exposed).

---

## 3. Project Folder Structure

```text
AI_Quiz_Generator/
├── .env
├── .env.example
├── .gitignore
├── ai_generator.py
├── api.py
├── app.py
├── database.py
├── pdf_generator.py
├── pdf_reader.py
├── PROJECT_OVERVIEW.md
├── quiz_history.db
├── requirements.txt
├── generated_papers/
└── frontend/
    ├── .env.local
    ├── .env.local.example
    ├── next.config.mjs
    ├── package.json
    ├── app/
    │   ├── layout.js
    │   ├── page.js
    │   ├── dashboard/page.js
    │   ├── generated-papers/page.js
    │   ├── generated-papers/[id]/page.js
    │   ├── history/page.js
    │   ├── pdf-extraction/page.js
    │   ├── question-paper/page.js
    │   ├── quiz-generator/page.js
    │   └── settings/page.js
    ├── components/
    │   ├── AppShell.js
    │   ├── HistoryTable.js
    │   ├── LoadingState.js
    │   ├── Navbar.js
    │   ├── PaperPreview.js
    │   ├── PDFUploader.js
    │   ├── QuestionCard.js
    │   ├── QuizForm.js
    │   ├── Sidebar.js
    │   ├── StatCard.js
    │   ├── Tilt3D.js
    │   ├── Toast.js
    │   └── 3d/
    │       ├── AIBrain.js
    │       ├── AIProcessingScene.js
    │       ├── AIRobot.js
    │       ├── CanvasWrapper.js
    │       ├── FloatingBooks.js
    │       ├── FloatingPDF.js
    │       ├── HeroScene.js
    │       ├── NeuralNetwork.js
    │       ├── PaperHeaderScene.js
    │       └── PDFUploadScene.js
    ├── services/api.js
    └── styles/
        ├── globals.css
        └── dashboard.css
```

---

## 4. Running the Application

**Backend (Port 8000):**
```powershell
cd "d:\SAGAR\ai quiz generator\AI_Quiz_Generator"
& "d:\SAGAR\ai quiz generator\venv\Scripts\uvicorn.exe" api:app --host 0.0.0.0 --port 8000
```

**Frontend (Port 3000):**
```powershell
cd "d:\SAGAR\ai quiz generator\AI_Quiz_Generator\frontend"
npm run dev
```

- **Frontend:** http://localhost:3000
- **Backend API Docs:** http://localhost:8000/docs
