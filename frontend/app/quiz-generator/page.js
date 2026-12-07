"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import {
  Save,
  Download,
  RefreshCw,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react";
import QuizForm from "../../components/QuizForm";
import QuestionCard from "../../components/QuestionCard";
import LoadingState from "../../components/LoadingState";
import Toast from "../../components/Toast";
import {
  downloadPaperPdf,
  extractErrorMessage,
  generateQuiz,
  regenerateQuiz,
  saveGeneratedItem,
} from "../../services/api";

const AIProcessingScene = dynamic(
  () => import("../../components/3d/AIProcessingScene"),
  {
    ssr: false,
    loading: () => <LoadingState />,
  }
);

export default function QuizGeneratorPage() {
  const [lastPayload, setLastPayload] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(false);
  const [regenIndex, setRegenIndex] = useState(null);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [savedId, setSavedId] = useState(null);
  const [showAnswers, setShowAnswers] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  async function handleGenerate(payload) {
    setLoading(true);
    setError("");
    setSavedId(null);
    setLastPayload(payload);
    try {
      const data = await generateQuiz(payload);
      setQuiz(data);
      setToast({
        message: `Generated ${data.questions?.length || 0} questions with Gemini AI.`,
        type: "success",
      });
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to generate quiz."));
    } finally {
      setLoading(false);
    }
  }

  async function handleRegenerateAll() {
    if (!lastPayload) return;
    setLoading(true);
    setError("");
    setSavedId(null);
    try {
      const data = await regenerateQuiz({ ...lastPayload, mode: "all" });
      setQuiz((prev) => ({
        ...prev,
        ...data,
      }));
      setToast({ message: "Regenerated full quiz.", type: "success" });
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to regenerate quiz."));
    } finally {
      setLoading(false);
    }
  }

  async function handleRegenerateOne(index) {
    if (!quiz || !lastPayload) return;
    const target = quiz.questions[index];
    setRegenIndex(index);
    try {
      const data = await regenerateQuiz({
        ...lastPayload,
        mode: "single",
        question_type: target.type || lastPayload.question_type,
        difficulty: target.difficulty || lastPayload.difficulty,
        marks: target.marks || 1,
        target_question: target.question,
        existing_questions: quiz.questions.map((q) => q.question),
      });
      setQuiz((prev) => {
        const nextQs = [...prev.questions];
        nextQs[index] = { ...data.question, id: index + 1 };
        return { ...prev, questions: nextQs };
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

  function handleUpdateQuestion(index, updated) {
    setQuiz((prev) => {
      const nextQs = [...prev.questions];
      nextQs[index] = updated;
      return { ...prev, questions: nextQs };
    });
    setToast({ message: `Updated question ${index + 1}.`, type: "success" });
  }

  function handleDeleteQuestion(index) {
    setQuiz((prev) => {
      const nextQs = prev.questions.filter((_, i) => i !== index);
      return { ...prev, questions: nextQs };
    });
  }

  async function handleSave() {
    if (!quiz || !quiz.questions?.length) return;
    setSaving(true);
    try {
      const totalMarks = quiz.questions.reduce(
        (sum, q) => sum + (Number(q.marks) || 1),
        0
      );
      const res = await saveGeneratedItem({
        kind: "quiz",
        title: quiz.title || `${quiz.subject} Quiz`,
        subject: quiz.subject,
        topic: quiz.topic,
        class_level: quiz.class_level || "",
        education_level: quiz.education_level || "",
        difficulty: quiz.difficulty || "Medium",
        question_type: quiz.question_type || "MCQ",
        total_questions: quiz.questions.length,
        total_marks: totalMarks,
        status: "Saved",
        source_type: quiz.source_type || "topic",
        source_filename: quiz.source_filename || "",
        content: quiz,
      });
      setSavedId(res.id);
      setToast({ message: "Quiz saved to SQLite history.", type: "success" });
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
    if (!quiz || !quiz.questions?.length) return;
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
      <div className="mb-4">
        <QuizForm onGenerate={handleGenerate} loading={loading} />
      </div>

      {error && (
        <div className="alert alert-danger d-flex align-items-start gap-2 mb-4">
          <AlertCircle size={18} className="mt-1 flex-shrink-0" />
          <div>{error}</div>
        </div>
      )}

      {loading && (
        <AIProcessingScene
          isProcessing={true}
          title="QuizGen AI Neural Brain Processing"
          subtitle={`Generating ${lastPayload?.number_of_questions || ""} ${lastPayload?.difficulty || ""} ${lastPayload?.question_type || ""} questions via live Gemini API...`}
        />
      )}

      {!loading && quiz && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <div className="saas-card mb-3">
            <div className="saas-card-body d-flex flex-wrap align-items-center justify-content-between gap-3">
              <div>
                <h3 className="mb-1" style={{ fontSize: "1.08rem", fontWeight: 700 }}>
                  {quiz.title}
                </h3>
                <div style={{ fontSize: "0.82rem", color: "var(--color-text-secondary)" }}>
                  {quiz.subject} • {quiz.topic} • {quiz.questions.length} Questions •{" "}
                  {quiz.questions.reduce((s, q) => s + (Number(q.marks) || 1), 0)} Total
                  Marks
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
                  onClick={handleRegenerateAll}
                >
                  <RefreshCw size={15} />
                  <span>Regenerate Quiz</span>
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
              onUpdate={handleUpdateQuestion}
              onRegenerate={handleRegenerateOne}
              onDelete={handleDeleteQuestion}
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
