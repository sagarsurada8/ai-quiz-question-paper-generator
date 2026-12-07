"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { FileText, Sparkles, AlertCircle, ExternalLink } from "lucide-react";
import PDFUploader from "../../components/PDFUploader";
import PaperPreview from "../../components/PaperPreview";
import LoadingState from "../../components/LoadingState";
import Toast from "../../components/Toast";
import {
  downloadPaperPdf,
  extractErrorMessage,
  generatePaper,
  listExtractedPdfs,
  uploadAndExtractPdf,
} from "../../services/api";

const PaperHeaderScene = dynamic(
  () => import("../../components/3d/PaperHeaderScene").then((m) => m.PaperHeaderScene),
  { ssr: false }
);

const AIProcessingScene = dynamic(
  () => import("../../components/3d/AIProcessingScene"),
  {
    ssr: false,
    loading: () => <LoadingState />,
  }
);

export default function QuestionPaperPage() {
  const [sourceMode, setSourceMode] = useState("topic"); // "topic" | "upload" | "existing"
  const [existingPdfs, setExistingPdfs] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadedPdfId, setUploadedPdfId] = useState(null);

  const [form, setForm] = useState({
    institution_name: "Department of Computer Science & Engineering",
    exam_title: "Mid-Semester Examination",
    subject: "",
    class_semester: "B.Tech Semester IV",
    academic_year: "2026-27",
    total_marks: 30,
    duration: "2 Hours",
    number_of_questions: 8,
    difficulty: "Medium",
    question_types: ["MCQ", "Short Answer", "Long Answer"],
    topic: "",
    source_content: "",
    pdf_id: "",
    additional_instructions: "",
  });

  const [paper, setPaper] = useState(null);
  const [savedId, setSavedId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  useEffect(() => {
    const savedInst = localStorage.getItem("aqg_default_institution");
    const savedYear = localStorage.getItem("aqg_default_year");
    if (savedInst || savedYear) {
      setForm((prev) => ({
        ...prev,
        institution_name: savedInst || prev.institution_name,
        academic_year: savedYear || prev.academic_year,
      }));
    }

    listExtractedPdfs()
      .then((pdfs) => setExistingPdfs(pdfs))
      .catch(() => {});
  }, []);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function toggleQuestionType(qType) {
    setForm((prev) => {
      const exists = prev.question_types.includes(qType);
      const next = exists
        ? prev.question_types.filter((t) => t !== qType)
        : [...prev.question_types, qType];
      return { ...prev, question_types: next };
    });
  }

  async function handleFileSelected(file) {
    setSelectedFile(file);
    setUploadError("");
    setUploadedPdfId(null);
    if (!file) return;

    setUploading(true);
    setUploadProgress(0);
    try {
      const res = await uploadAndExtractPdf(file, setUploadProgress);
      setUploadedPdfId(res.pdf_id);
      setToast({
        message: `Extracted ${res.char_count} characters from ${res.filename}.`,
        type: "success",
      });
      listExtractedPdfs().then(setExistingPdfs).catch(() => {});
    } catch (err) {
      setUploadError(extractErrorMessage(err, "Failed to extract PDF text."));
    } finally {
      setUploading(false);
    }
  }

  async function handleGeneratePaper(e) {
    e.preventDefault();
    setError("");

    if (!form.institution_name.trim() || !form.exam_title.trim() || !form.subject.trim()) {
      setError("Institution name, examination title, and subject are required.");
      return;
    }
    if (form.question_types.length === 0) {
      setError("Select at least one question format.");
      return;
    }

    let resolvedPdfId = null;
    if (sourceMode === "upload") {
      if (!uploadedPdfId) {
        setError("Please upload a valid text-based PDF first.");
        return;
      }
      resolvedPdfId = uploadedPdfId;
    } else if (sourceMode === "existing") {
      if (!form.pdf_id) {
        setError("Select an existing extracted PDF document.");
        return;
      }
      resolvedPdfId = Number(form.pdf_id);
    } else if (!form.topic.trim() && !form.source_content.trim()) {
      setError("Please provide a syllabus or topic.");
      return;
    }

    setLoading(true);
    try {
      const res = await generatePaper({
        institution_name: form.institution_name,
        exam_title: form.exam_title,
        subject: form.subject,
        class_semester: form.class_semester,
        academic_year: form.academic_year,
        total_marks: Number(form.total_marks),
        duration: form.duration,
        number_of_questions: Number(form.number_of_questions),
        difficulty: form.difficulty,
        question_types: form.question_types,
        topic: form.topic,
        source_content: sourceMode === "topic" ? form.source_content : "",
        pdf_id: resolvedPdfId,
        additional_instructions: form.additional_instructions,
        save_to_history: true,
      });
      setPaper(res.paper);
      setSavedId(res.id);
      setToast({
        message: "Question paper generated and saved to history.",
        type: "success",
      });
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to generate question paper."));
    } finally {
      setLoading(false);
    }
  }

  async function handleDownloadPdf(activePaper, includeAnswers) {
    setDownloading(true);
    try {
      const filename = await downloadPaperPdf({
        itemId: savedId,
        kind: "paper",
        includeAnswers,
        payload: activePaper,
      });
      setToast({ message: `Downloaded ${filename}`, type: "success" });
    } catch (err) {
      setToast({
        message: extractErrorMessage(err, "Failed to generate PDF."),
        type: "error",
      });
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div>
      <div className="hero-banner-3d mb-4 no-print" style={{ padding: "1.25rem 1.75rem" }}>
        <div className="row align-items-center g-3">
          <div className="col-12 col-md-8">
            <h2 className="mb-1" style={{ fontSize: "1.25rem", fontWeight: 750 }}>
              University Examination Paper Studio
            </h2>
            <p className="mb-0" style={{ fontSize: "0.87rem", color: "#CBD5E1" }}>
              Configure institution details, syllabus or PDF source, and section
              marks to generate an exam-ready ReportLab PDF.
            </p>
          </div>
          <div className="col-12 col-md-4 d-none d-md-block">
            <PaperHeaderScene height={145} />
          </div>
        </div>
      </div>

      <form className="saas-card mb-4 no-print" onSubmit={handleGeneratePaper}>
        <div className="saas-card-header">
          <div>
            <h2 className="mb-0" style={{ fontSize: "1rem", fontWeight: 700 }}>
              Examination Paper Blueprint
            </h2>
            <div style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>
              Generate sectioned university-grade question papers with automatic marks
              allocation and real ReportLab PDF export.
            </div>
          </div>
        </div>

        <div className="saas-card-body">
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label className="form-label-saas">
                Institution Name <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                className="form-control"
                value={form.institution_name}
                onChange={(e) => updateField("institution_name", e.target.value)}
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label-saas">
                Examination Title <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                className="form-control"
                value={form.exam_title}
                onChange={(e) => updateField("exam_title", e.target.value)}
              />
            </div>

            <div className="col-12 col-md-4">
              <label className="form-label-saas">
                Subject <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g., Operating Systems"
                value={form.subject}
                onChange={(e) => updateField("subject", e.target.value)}
              />
            </div>

            <div className="col-12 col-sm-6 col-md-4">
              <label className="form-label-saas">Class / Semester</label>
              <input
                type="text"
                className="form-control"
                value={form.class_semester}
                onChange={(e) => updateField("class_semester", e.target.value)}
              />
            </div>

            <div className="col-12 col-sm-6 col-md-4">
              <label className="form-label-saas">Academic Year</label>
              <input
                type="text"
                className="form-control"
                value={form.academic_year}
                onChange={(e) => updateField("academic_year", e.target.value)}
              />
            </div>

            <div className="col-6 col-md-3">
              <label className="form-label-saas">Total Marks</label>
              <input
                type="number"
                min={5}
                max={500}
                className="form-control"
                value={form.total_marks}
                onChange={(e) => updateField("total_marks", e.target.value)}
              />
            </div>

            <div className="col-6 col-md-3">
              <label className="form-label-saas">Duration</label>
              <input
                type="text"
                className="form-control"
                value={form.duration}
                onChange={(e) => updateField("duration", e.target.value)}
              />
            </div>

            <div className="col-6 col-md-3">
              <label className="form-label-saas">Number of Questions</label>
              <input
                type="number"
                min={1}
                max={40}
                className="form-control"
                value={form.number_of_questions}
                onChange={(e) =>
                  updateField("number_of_questions", e.target.value)
                }
              />
            </div>

            <div className="col-6 col-md-3">
              <label className="form-label-saas">Difficulty</label>
              <select
                className="form-select"
                value={form.difficulty}
                onChange={(e) => updateField("difficulty", e.target.value)}
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
                <option value="Mixed">Mixed</option>
              </select>
            </div>

            <div className="col-12">
              <label className="form-label-saas d-block">
                Included Question Formats (Organized into Sections)
              </label>
              <div className="d-flex flex-wrap gap-3">
                {["MCQ", "True/False", "Short Answer", "Long Answer"].map((qt) => (
                  <label key={qt} className="form-check form-check-inline m-0">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      checked={form.question_types.includes(qt)}
                      onChange={() => toggleQuestionType(qt)}
                    />
                    <span className="form-check-label" style={{ fontSize: "0.88rem" }}>
                      {qt}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Source Selector */}
            <div className="col-12">
              <label className="form-label-saas d-block">Content Source</label>
              <div className="btn-group mb-3" role="group" aria-label="Paper source mode">
                <button
                  type="button"
                  className={
                    sourceMode === "topic" ? "btn-primary-saas" : "btn-outline-saas"
                  }
                  onClick={() => setSourceMode("topic")}
                >
                  Topic / Syllabus
                </button>
                <button
                  type="button"
                  className={
                    sourceMode === "upload" ? "btn-primary-saas" : "btn-outline-saas"
                  }
                  onClick={() => setSourceMode("upload")}
                >
                  Upload PDF
                </button>
                <button
                  type="button"
                  className={
                    sourceMode === "existing" ? "btn-primary-saas" : "btn-outline-saas"
                  }
                  onClick={() => setSourceMode("existing")}
                >
                  Existing Extracted PDF ({existingPdfs.length})
                </button>
              </div>

              {sourceMode === "topic" && (
                <div className="row g-3">
                  <div className="col-12 col-md-5">
                    <label className="form-label-saas">Topic / Units</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g., Process Scheduling, Deadlocks, Virtual Memory"
                      value={form.topic}
                      onChange={(e) => updateField("topic", e.target.value)}
                    />
                  </div>
                  <div className="col-12 col-md-7">
                    <label className="form-label-saas">
                      Detailed Syllabus or Study Notes (Optional)
                    </label>
                    <textarea
                      rows={3}
                      className="form-control"
                      placeholder="Paste syllabus outline or study material..."
                      value={form.source_content}
                      onChange={(e) => updateField("source_content", e.target.value)}
                    />
                  </div>
                </div>
              )}

              {sourceMode === "upload" && (
                <PDFUploader
                  selectedFile={selectedFile}
                  onFileSelected={handleFileSelected}
                  uploadProgress={uploadProgress}
                  uploading={uploading}
                  error={uploadError}
                />
              )}

              {sourceMode === "existing" && (
                <div>
                  <select
                    className="form-select"
                    value={form.pdf_id}
                    onChange={(e) => updateField("pdf_id", e.target.value)}
                  >
                    <option value="">Select an extracted PDF document...</option>
                    {existingPdfs.map((pdf) => (
                      <option key={pdf.id} value={pdf.id}>
                        {pdf.filename} ({pdf.char_count} chars • {pdf.created_at})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="col-12">
              <label className="form-label-saas">
                Additional Instructions (Optional)
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g., Include numerical or scenario-based questions in Section C."
                value={form.additional_instructions}
                onChange={(e) =>
                  updateField("additional_instructions", e.target.value)
                }
              />
            </div>
          </div>

          <div className="d-flex justify-content-end mt-4">
            <button
              type="submit"
              className="btn-primary-saas"
              disabled={loading || uploading}
            >
              <Sparkles size={16} />
              <span>{loading ? "Generating Paper..." : "Generate Paper"}</span>
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div className="alert alert-danger d-flex align-items-start gap-2 mb-4 no-print">
          <AlertCircle size={18} className="mt-1 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <AIProcessingScene
          isProcessing={true}
          title="Building Sectioned Examination Paper"
          subtitle="Organizing sections, balancing marks, and rendering ReportLab PDF..."
        />
      )}

      {!loading && paper && (
        <div>
          {savedId && (
            <div className="d-flex justify-content-end mb-2 no-print">
              <Link
                href={`/generated-papers/${savedId}`}
                className="d-inline-flex align-items-center gap-1"
                style={{ fontSize: "0.84rem", color: "var(--color-primary)", fontWeight: 600 }}
              >
                <FileText size={14} />
                <span>Open Dedicated Preview Page</span>
                <ExternalLink size={13} />
              </Link>
            </div>
          )}
          <PaperPreview
            paper={paper}
            onChange={(updated) => setPaper(updated)}
            onDownloadPdf={handleDownloadPdf}
            downloading={downloading}
          />
        </div>
      )}

      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "success" })}
      />
    </div>
  );
}
