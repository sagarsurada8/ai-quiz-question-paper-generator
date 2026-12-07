"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Download, Printer, Save, Trash2 } from "lucide-react";
import PaperPreview from "../../../components/PaperPreview";
import QuestionCard from "../../../components/QuestionCard";
import Toast from "../../../components/Toast";
import {
  deleteHistoryItem,
  downloadPaperPdf,
  extractErrorMessage,
  getHistoryItem,
  updateHistoryItem,
} from "../../../services/api";

export default function GeneratedPaperDetailPage() {
  const params = useParams();
  const router = useRouter();
  const itemId = params?.id;

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  useEffect(() => {
    if (!itemId) return;
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await getHistoryItem(itemId);
        if (active) setItem(data);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, "Document not found."));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [itemId]);

  async function handleSavePaper(updatedPaper) {
    if (!item) return;
    const totalQuestions = (updatedPaper.sections || []).reduce(
      (sum, s) => sum + (s.questions || []).length,
      0
    );
    const totalMarks = (updatedPaper.sections || []).reduce(
      (sum, s) =>
        sum + (s.questions || []).reduce((m, q) => m + (Number(q.marks) || 1), 0),
      0
    );
    setSaving(true);
    try {
      const updated = await updateHistoryItem(item.id, {
        kind: item.kind,
        title: updatedPaper.exam_title || item.title,
        subject: updatedPaper.subject || item.subject,
        topic: item.topic,
        class_level: updatedPaper.class_semester || item.class_level,
        education_level: updatedPaper.academic_year || item.education_level,
        difficulty: updatedPaper.difficulty || item.difficulty,
        question_type: item.question_type,
        total_questions: Math.max(1, totalQuestions),
        total_marks: totalMarks,
        status: item.status,
        source_type: item.source_type,
        source_filename: item.source_filename,
        content: updatedPaper,
      });
      setItem(updated);
      setToast({ message: "Saved changes to SQLite.", type: "success" });
    } catch (err) {
      setToast({
        message: extractErrorMessage(err, "Failed to save edits."),
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveQuiz() {
    if (!item) return;
    const qs = item.content?.questions || [];
    const totalMarks = qs.reduce((s, q) => s + (Number(q.marks) || 1), 0);
    setSaving(true);
    try {
      const updated = await updateHistoryItem(item.id, {
        kind: item.kind,
        title: item.title,
        subject: item.subject,
        topic: item.topic,
        class_level: item.class_level,
        education_level: item.education_level,
        difficulty: item.difficulty,
        question_type: item.question_type,
        total_questions: Math.max(1, qs.length),
        total_marks: totalMarks,
        status: item.status,
        source_type: item.source_type,
        source_filename: item.source_filename,
        content: item.content,
      });
      setItem(updated);
      setToast({ message: "Saved quiz changes to SQLite.", type: "success" });
    } catch (err) {
      setToast({
        message: extractErrorMessage(err, "Failed to save quiz."),
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDownload(payload, includeAnswers = false) {
    if (!item) return;
    setDownloading(true);
    try {
      const filename = await downloadPaperPdf({
        itemId: item.id,
        kind: item.kind,
        includeAnswers,
        payload,
      });
      setToast({ message: `Downloaded ${filename}`, type: "success" });
    } catch (err) {
      setToast({
        message: extractErrorMessage(err, "Failed to download PDF."),
        type: "error",
      });
    } finally {
      setDownloading(false);
    }
  }

  async function handleDelete() {
    if (!item) return;
    try {
      await deleteHistoryItem(item.id);
      router.push("/history");
    } catch (err) {
      setToast({
        message: extractErrorMessage(err, "Failed to delete record."),
        type: "error",
      });
    }
  }

  if (loading) {
    return (
      <div className="saas-card p-5 text-center text-secondary">
        Loading document preview...
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="saas-card p-4">
        <div className="alert alert-danger mb-3">{error || "Record not found."}</div>
        <Link href="/history" className="btn-outline-saas">
          <ArrowLeft size={15} />
          <span>Back to History</span>
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 no-print">
        <Link href="/history" className="btn-outline-saas">
          <ArrowLeft size={15} />
          <span>Back to History</span>
        </Link>

        <div className="d-flex align-items-center gap-2">
          {saving && <span className="badge-soft badge-indigo">Saving...</span>}
          <button
            type="button"
            className="btn-outline-saas text-danger"
            onClick={handleDelete}
          >
            <Trash2 size={15} />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {item.kind === "paper" ? (
        <PaperPreview
          paper={item.content}
          onChange={handleSavePaper}
          onDownloadPdf={(activePaper, includeAnswers) =>
            handleDownload(activePaper, includeAnswers)
          }
          downloading={downloading}
        />
      ) : (
        <div>
          <div className="saas-card mb-3 no-print">
            <div className="saas-card-body d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div>
                <h2 className="mb-1" style={{ fontSize: "1.1rem", fontWeight: 700 }}>
                  {item.title}
                </h2>
                <div style={{ fontSize: "0.82rem", color: "var(--color-text-secondary)" }}>
                  {item.subject} • {item.topic} • {item.total_questions} Questions •{" "}
                  {item.total_marks} Marks
                </div>
              </div>
              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-outline-saas"
                  onClick={() => window.print()}
                >
                  <Printer size={15} />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  className="btn-outline-saas"
                  disabled={saving}
                  onClick={handleSaveQuiz}
                >
                  <Save size={15} />
                  <span>{saving ? "Saving..." : "Save Edits"}</span>
                </button>
                <button
                  type="button"
                  className="btn-primary-saas"
                  disabled={downloading}
                  onClick={() =>
                    handleDownload(
                      {
                        ...item.content,
                        title: item.title,
                        subject: item.subject,
                        topic: item.topic,
                        difficulty: item.difficulty,
                        question_type: item.question_type,
                      },
                      true
                    )
                  }
                >
                  <Download size={15} />
                  <span>{downloading ? "Preparing PDF..." : "Download PDF"}</span>
                </button>
              </div>
            </div>
          </div>

          {(item.content?.questions || []).map((q, idx) => (
            <QuestionCard
              key={idx}
              question={q}
              index={idx}
              showAnswers={true}
              onUpdate={(qIdx, updatedQ) =>
                setItem((prev) => {
                  const nextQs = [...(prev.content?.questions || [])];
                  nextQs[qIdx] = updatedQ;
                  return {
                    ...prev,
                    content: { ...prev.content, questions: nextQs },
                  };
                })
              }
              onDelete={(qIdx) =>
                setItem((prev) => ({
                  ...prev,
                  content: {
                    ...prev.content,
                    questions: (prev.content?.questions || []).filter(
                      (_, i) => i !== qIdx
                    ),
                  },
                }))
              }
            />
          ))}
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
