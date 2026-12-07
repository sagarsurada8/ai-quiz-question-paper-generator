"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import {
  Sparkles,
  FileSearch,
  Save,
  Download,
  RefreshCw,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react";
import PDFUploader from "../../components/PDFUploader";
import QuestionCard from "../../components/QuestionCard";
import LoadingState from "../../components/LoadingState";
import Toast from "../../components/Toast";
import {
  downloadPaperPdf,
  extractErrorMessage,
  generateQuizFromPdf,
  regenerateQuiz,
  saveGeneratedItem,
  uploadAndExtractPdf,
} from "../../services/api";

const PDFUploadScene = dynamic(
  () => import("../../components/3d/PDFUploadScene"),
  { ssr: false }
);

const AIProcessingScene = dynamic(
  () => import("../../components/3d/AIProcessingScene"),
  {
    ssr: false,
    loading: () => <LoadingState />,
  }
);

export default function PdfExtractionPage() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [extracting, setExtracting] = useState(false);
  const [extracted, setExtracted] = useState(null);
  const [extractError, setExtractError] = useState("");

  const [subject, setSubject] = useState("");
  const [classLevel, setClassLevel] = useState("");
  const [difficulty, setDifficulty] = useState("Medium");
  const [questionType, setQuestionType] = useState("MCQ");
  const [numberOfQuestions, setNumberOfQuestions] = useState(5);
  const [additionalInstructions, setAdditionalInstructions] = useState("");

  const [quiz, setQuiz] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [regenIndex, setRegenIndex] = useState(null);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [savedId, setSavedId] = useState(null);
  const [showAnswers, setShowAnswers] = useState(true);
  const [genError, setGenError] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  function handleFileSelected(file) {
    setSelectedFile(file);
    setExtracted(null);
    setExtractError("");
    setQuiz(null);
    setSavedId(null);
    setGenError("");
    if (file && !subject) {
      setSubject(file.name.replace(/\.pdf$/i, ""));
    }
  }

  async function handleExtract() {
    if (!selectedFile) {
      setExtractError("Please select a PDF file first.");
      return;
    }
    setExtracting(true);
    setExtractError("");
    setUploadProgress(0);
    try {
      const res = await uploadAndExtractPdf(selectedFile, setUploadProgress);
      setExtracted(res);
      setToast({
        message: `Extracted ${res.char_count} characters from ${res.filename}.`,
        type: "success",
      });
    } catch (err) {
      setExtracted(null);
      setExtractError(
        extractErrorMessage(
          err,
          "Could not extract text from this PDF. Ensure it is not a scanned image-only PDF."
        )
      );
    } finally {
      setExtracting(false);
    }
  }

  async function handleGenerateFromPdf() {
    if (!extracted?.pdf_id && !selectedFile) {
      setGenError("Upload and extract a PDF document first.");
      return;
    }
    setGenerating(true);
    setGenError("");
    setSavedId(null);
    try {
      const data = await generateQuizFromPdf({
        file: extracted?.pdf_id ? null : selectedFile,
        pdfId: extracted?.pdf_id || null,
        subject: subject.trim() || selectedFile?.name || "PDF Study Material",
        classLevel,
        difficulty,
        questionType,
        numberOfQuestions: Number(numberOfQuestions),
        additionalInstructions,
        onProgress: setUploadProgress,
      });
      if (!extracted && data.pdf) {
        setExtracted(data.pdf);
      }
      setQuiz(data);
      setToast({
        message: `Generated ${data.questions?.length || 0} questions from PDF content.`,
        type: "success",
      });
    } catch (err) {
      setGenError(extractErrorMessage(err, "Failed to generate questions from PDF."));
    } finally {
      setGenerating(false);
    }
  }

  async function handleRegenerateOne(index) {
    if (!quiz) return;
    const target = quiz.questions[index];
    setRegenIndex(index);
    try {
      const data = await regenerateQuiz({
        mode: "single",
        subject: quiz.subject,
        topic: quiz.topic,
        question_type: target.type || questionType,
        difficulty: target.difficulty || difficulty,
        marks: target.marks || 1,
        pdf_id: extracted?.pdf_id || quiz.pdf_id,
        target_question: target.question,
        existing_questions: quiz.questions.map((q) => q.question),
        additional_instructions: additionalInstructions,
      });
      setQuiz((prev) => {
        const next = [...prev.questions];
        next[index] = { ...data.question, id: index + 1 };
        return { ...prev, questions: next };
      });
      setToast({ message: `Regenerated question ${index + 1}.`, type: "success" });
    } catch (err) {
      setToast({
        message: extractErrorMessage(err, "Could not regenerate question."),
        type: "error",
      });
    } finally {
      setRegenIndex(null);
    }
  }

  async function handleSave() {
    if (!quiz?.questions?.length) return;
    setSaving(true);
    try {
      const totalMarks = quiz.questions.reduce(
        (sum, q) => sum + (Number(q.marks) || 1),
        0
      );
      const res = await saveGeneratedItem({
        kind: "quiz",
        title: quiz.title || `${quiz.subject} (PDF Quiz)`,
        subject: quiz.subject,
        topic: quiz.topic || selectedFile?.name || "PDF Document",
        class_level: classLevel,
        difficulty,
        question_type: quiz.question_type || questionType,
        total_questions: quiz.questions.length,
        total_marks: totalMarks,
        status: "Saved",
        source_type: "pdf",
        source_filename: extracted?.filename || selectedFile?.name || "",
        content: quiz,
      });
      setSavedId(res.id);
      setToast({ message: "PDF quiz saved to SQLite history.", type: "success" });
    } catch (err) {
      setToast({
        message: extractErrorMessage(err, "Failed to save quiz."),
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleExportPdf() {
    if (!quiz?.questions?.length) return;
    setDownloading(true);
    try {
      const filename = await downloadPaperPdf({
        itemId: savedId,
        kind: "quiz",
        includeAnswers: showAnswers,
        payload: quiz,
      });
      setToast({ message: `Exported ${filename}`, type: "success" });
    } catch (err) {
      setToast({
        message: extractErrorMessage(err, "Failed to export PDF."),
        type: "error",
      });
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div>
      <div className="row g-4 mb-4">
        <div className="col-12 col-lg-6">
          <div className="saas-card h-100">
            <div className="saas-card-header">
              <div>
                <h2 className="mb-0" style={{ fontSize: "1rem", fontWeight: 700 }}>
                  1. Upload Study PDF
                </h2>
                <div style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>
                  Processed via backend pdf_reader.py
                </div>
              </div>
              <button
                type="button"
                className="btn-outline-saas"
                disabled={!selectedFile || extracting}
                onClick={handleExtract}
              >
                <FileSearch size={15} />
                <span>{extracting ? "Extracting..." : "Extract Questions / Text"}</span>
              </button>
            </div>
            <div className="saas-card-body">
              <PDFUploadScene
                active={extracting || generating}
                extracted={Boolean(extracted)}
                height={185}
              />
              <PDFUploader
                selectedFile={selectedFile}
                onFileSelected={handleFileSelected}
                uploadProgress={uploadProgress}
                uploading={extracting}
                error={extractError}
              />

              {extracted && (
                <div className="mt-3">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="badge-soft badge-success">
                      Extracted {extracted.char_count} characters
                    </span>
                  </div>
                  <pre
                    className="p-3 rounded-2 border mb-0"
                    style={{
                      maxHeight: "220px",
                      overflowY: "auto",
                      backgroundColor: "var(--color-surface-muted)",
                      borderColor: "var(--color-border)",
                      fontSize: "0.8rem",
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {extracted.preview || extracted.extracted_text}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-6">
          <div className="saas-card h-100">
            <div className="saas-card-header">
              <div>
                <h2 className="mb-0" style={{ fontSize: "1rem", fontWeight: 700 }}>
                  2. PDF Question Generation Options
                </h2>
                <div style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>
                  Gemini generates questions grounded strictly in your PDF text.
                </div>
              </div>
            </div>
            <div className="saas-card-body">
              <div className="row g-3">
                <div className="col-12 col-sm-6">
                  <label className="form-label-saas">Subject</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g., Computer Networks"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />
                </div>
                <div className="col-12 col-sm-6">
                  <label className="form-label-saas">Class / Semester</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g., Semester 5"
                    value={classLevel}
                    onChange={(e) => setClassLevel(e.target.value)}
                  />
                </div>
                <div className="col-12 col-sm-4">
                  <label className="form-label-saas">Question Type</label>
                  <select
                    className="form-select"
                    value={questionType}
                    onChange={(e) => setQuestionType(e.target.value)}
                  >
                    <option value="MCQ">MCQ</option>
                    <option value="True/False">True/False</option>
                    <option value="Short Answer">Short Answer</option>
                    <option value="Long Answer">Long Answer</option>
                  </select>
                </div>
                <div className="col-6 col-sm-4">
                  <label className="form-label-saas">Difficulty</label>
                  <select
                    className="form-select"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                    <option value="Mixed">Mixed</option>
                  </select>
                </div>
                <div className="col-6 col-sm-4">
                  <label className="form-label-saas">Questions</label>
                  <input
                    type="number"
                    min={1}
                    max={25}
                    className="form-control"
                    value={numberOfQuestions}
                    onChange={(e) => setNumberOfQuestions(e.target.value)}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label-saas">
                    Additional Instructions (Optional)
                  </label>
                  <textarea
                    rows={3}
                    className="form-control"
                    placeholder="e.g., Emphasize definitions and key algorithms from chapter 2."
                    value={additionalInstructions}
                    onChange={(e) => setAdditionalInstructions(e.target.value)}
                  />
                </div>
              </div>

              <div className="d-flex justify-content-end mt-4">
                <button
                  type="button"
                  className="btn-primary-saas"
                  disabled={generating || extracting || (!selectedFile && !extracted)}
                  onClick={handleGenerateFromPdf}
                >
                  <Sparkles size={16} />
                  <span>
                    {generating ? "Generating from PDF..." : "Generate Questions from PDF"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {genError && (
        <div className="alert alert-danger d-flex align-items-start gap-2 mb-4">
          <AlertCircle size={18} className="mt-1 flex-shrink-0" />
          <span>{genError}</span>
        </div>
      )}

      {generating && (
        <AIProcessingScene
          isProcessing={true}
          title="Analyzing PDF & Generating Questions"
          subtitle="Reading extracted document context and generating answers via Gemini."
        />
      )}

      {!generating && quiz && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <div className="saas-card mb-3">
            <div className="saas-card-body d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div>
                <h3 className="mb-1" style={{ fontSize: "1.05rem", fontWeight: 700 }}>
                  {quiz.title}
                </h3>
                <div style={{ fontSize: "0.82rem", color: "var(--color-text-secondary)" }}>
                  Source: {quiz.source_filename || selectedFile?.name} •{" "}
                  {quiz.questions.length} Questions
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-outline-saas"
                  onClick={() => setShowAnswers((v) => !v)}
                >
                  {showAnswers ? <EyeOff size={15} /> : <Eye size={15} />}
                  <span>{showAnswers ? "Hide Answers" : "Show Answers"}</span>
                </button>
                <button
                  type="button"
                  className="btn-outline-saas"
                  onClick={handleGenerateFromPdf}
                >
                  <RefreshCw size={15} />
                  <span>Regenerate All</span>
                </button>
                <button
                  type="button"
                  className="btn-outline-saas"
                  disabled={saving}
                  onClick={handleSave}
                >
                  <Save size={15} />
                  <span>{saving ? "Saving..." : savedId ? "Saved" : "Save Quiz"}</span>
                </button>
                <button
                  type="button"
                  className="btn-primary-saas"
                  disabled={downloading}
                  onClick={handleExportPdf}
                >
                  <Download size={15} />
                  <span>{downloading ? "Exporting..." : "Export PDF"}</span>
                </button>
              </div>
            </div>
          </div>

          {quiz.questions.map((q, idx) => (
            <QuestionCard
              key={`${idx}-${q.question.slice(0, 16)}`}
              question={q}
              index={idx}
              showAnswers={showAnswers}
              regenerating={regenIndex === idx}
              onUpdate={(i, updated) =>
                setQuiz((prev) => {
                  const next = [...prev.questions];
                  next[i] = updated;
                  return { ...prev, questions: next };
                })
              }
              onRegenerate={handleRegenerateOne}
              onDelete={(i) =>
                setQuiz((prev) => ({
                  ...prev,
                  questions: prev.questions.filter((_, idx2) => idx2 !== i),
                }))
              }
            />
          ))}
        </motion.div>
      )}

      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "success" })}
      />
    </div>
  );
}
