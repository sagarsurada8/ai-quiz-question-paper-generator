"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Sparkles,
  FileText,
  HelpCircle,
  FileUp,
  History,
  ArrowRight,
  Download,
  Eye,
  AlertCircle,
} from "lucide-react";
import StatCard from "../../components/StatCard";
import Toast from "../../components/Toast";
import {
  downloadHistoryItemPdf,
  extractErrorMessage,
  getDashboardStats,
} from "../../services/api";

const PaperHeaderScene = dynamic(
  () => import("../../components/3d/PaperHeaderScene").then((m) => m.PaperHeaderScene),
  { ssr: false }
);

const RobotMascotScene = dynamic(
  () => import("../../components/3d/PaperHeaderScene").then((m) => m.RobotMascotScene),
  { ssr: false }
);

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await getDashboardStats();
        if (active) setStats(data);
      } catch (err) {
        if (active) {
          setError(
            extractErrorMessage(
              err,
              "Unable to reach the FastAPI backend on port 8000."
            )
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleDownload(item) {
    try {
      const filename = await downloadHistoryItemPdf(item.id, false);
      setToast({ message: `Downloaded ${filename}`, type: "success" });
    } catch (err) {
      setToast({
        message: extractErrorMessage(err, "Failed to download PDF."),
        type: "error",
      });
    }
  }

  const maxSubjectCount = Math.max(
    1,
    ...(stats?.stats_by_subject || []).map((s) => s.count)
  );
  const maxTypeCount = Math.max(
    1,
    ...(stats?.stats_by_type || []).map((t) => t.count)
  );

  return (
    <div>
      {/* Welcome Banner with Subtle 3D Educational Illustration */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="hero-banner-3d mb-4"
      >
        <div className="row align-items-center g-3">
          <div className="col-12 col-xl-9">
            <div
              className="d-inline-flex align-items-center gap-2 px-2 py-1 rounded-2 mb-2"
              style={{
                background: "rgba(56, 189, 248, 0.14)",
                border: "1px solid rgba(56, 189, 248, 0.28)",
                color: "#38BDF8",
                fontSize: "0.75rem",
                fontWeight: 600,
              }}
            >
              <Sparkles size={13} />
              <span>QuizGen AI • Dashboard Overview</span>
            </div>

            <h2
              className="mb-2"
              style={{ fontSize: "1.45rem", fontWeight: 750, letterSpacing: "-0.02em" }}
            >
              Welcome back to QuizGen AI
            </h2>
            <p
              className="mb-3"
              style={{ fontSize: "0.9rem", color: "#CBD5E1", maxWidth: "640px" }}
            >
              Monitor live SQLite assessment metrics, launch Gemini quiz generation,
              extract PDF study materials, or export formatted exam papers.
            </p>

            <div className="d-flex flex-wrap gap-2">
              <Link href="/quiz-generator" className="hero-btn-light">
                <Sparkles size={15} />
                <span>Generate New Quiz</span>
              </Link>
              <Link href="/question-paper" className="hero-btn-glass">
                <FileText size={15} />
                <span>Create Question Paper</span>
              </Link>
              <Link href="/pdf-extraction" className="hero-btn-glass">
                <FileUp size={15} />
                <span>Upload PDF</span>
              </Link>
              <Link href="/history" className="hero-btn-glass">
                <History size={15} />
                <span>View Quiz History</span>
              </Link>
            </div>
          </div>

          <div className="col-12 col-xl-3 d-none d-xl-block">
            <PaperHeaderScene height={165} />
          </div>
        </div>
      </motion.div>

      {error && (
        <div className="alert alert-danger d-flex align-items-center gap-2 mb-4">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Database-Driven Animated Stat Cards */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Total Quizzes Generated"
            value={loading ? "—" : stats?.total_quizzes ?? 0}
            icon={Sparkles}
            subtitle="Saved in SQLite"
            delayClass="delay-1"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Question Papers Created"
            value={loading ? "—" : stats?.total_papers ?? 0}
            icon={FileText}
            subtitle="Ready for PDF export"
            delayClass="delay-2"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Total Questions Generated"
            value={loading ? "—" : stats?.total_questions ?? 0}
            icon={HelpCircle}
            subtitle="Across quizzes & papers"
            delayClass="delay-3"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="PDFs Processed"
            value={loading ? "—" : stats?.total_pdfs ?? 0}
            icon={FileUp}
            subtitle="Text extracted via pypdf"
            delayClass="delay-4"
          />
        </div>
      </div>

      <div className="row g-4">
        {/* Recent Activity (with 3D AI Robot mascot in empty state) */}
        <div className="col-12 col-lg-7">
          <div className="saas-card saas-card-interactive h-100">
            <div className="saas-card-header">
              <h3 className="mb-0" style={{ fontSize: "0.98rem", fontWeight: 700 }}>
                Recent Quiz &amp; Paper Activity
              </h3>
              <Link
                href="/history"
                className="d-inline-flex align-items-center gap-1"
                style={{ fontSize: "0.82rem", color: "var(--color-primary)", fontWeight: 600 }}
              >
                <span>View all</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="table-responsive">
              {loading ? (
                <div className="p-4 text-center text-secondary">Loading activity...</div>
              ) : (stats?.recent_activity || []).length === 0 ? (
                <div className="p-4 text-center">
                  <div
                    className="mx-auto mb-3 rounded-3 overflow-hidden"
                    style={{
                      maxWidth: 260,
                      background:
                        "radial-gradient(circle at 50% 45%, rgba(81,70,229,0.18), rgba(23,27,45,0.95))",
                    }}
                  >
                    <RobotMascotScene height={165} />
                  </div>
                  <div className="fw-semibold mb-1" style={{ fontSize: "0.95rem" }}>
                    Ready to create your first assessment
                  </div>
                  <p
                    className="mb-3"
                    style={{ fontSize: "0.84rem", color: "var(--color-text-secondary)" }}
                  >
                    No saved quizzes or question papers yet. Ask QuizGen AI to build
                    one from any topic or PDF.
                  </p>
                  <Link href="/quiz-generator" className="btn-primary-saas">
                    <Sparkles size={15} />
                    <span>Generate First Quiz</span>
                  </Link>
                </div>
              ) : (
                <table className="table table-saas mb-0">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Subject</th>
                      <th>Questions</th>
                      <th>Date</th>
                      <th className="text-end">Open</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recent_activity.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="fw-semibold">{item.title}</div>
                          <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
                            {item.kind === "paper" ? "Paper" : "Quiz"} • {item.question_type}
                          </div>
                        </td>
                        <td>{item.subject}</td>
                        <td>{item.total_questions}</td>
                        <td style={{ whiteSpace: "nowrap", fontSize: "0.8rem" }}>
                          {item.created_at}
                        </td>
                        <td className="text-end">
                          <Link
                            href={`/generated-papers/${item.id}`}
                            className="btn-outline-saas py-1 px-2"
                            title="Preview"
                          >
                            <Eye size={14} />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Real Statistics Breakdown */}
        <div className="col-12 col-lg-5">
          <div className="saas-card saas-card-interactive mb-4">
            <div className="saas-card-header">
              <h3 className="mb-0" style={{ fontSize: "0.98rem", fontWeight: 700 }}>
                Quiz Generation Statistics
              </h3>
            </div>
            <div className="saas-card-body">
              {loading ? (
                <div className="text-secondary" style={{ fontSize: "0.86rem" }}>
                  Loading statistics...
                </div>
              ) : (stats?.stats_by_subject || []).length === 0 &&
                (stats?.stats_by_type || []).length === 0 ? (
                <div className="text-secondary" style={{ fontSize: "0.86rem" }}>
                  Statistics will appear here once you save quizzes or papers to SQLite.
                </div>
              ) : (
                <>
                  <div className="mb-3">
                    <div
                      className="fw-semibold mb-2"
                      style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}
                    >
                      BY SUBJECT
                    </div>
                    {(stats.stats_by_subject || []).map((row) => (
                      <div key={row.subject} className="mb-2">
                        <div className="d-flex justify-content-between mb-1" style={{ fontSize: "0.82rem" }}>
                          <span className="fw-medium">{row.subject}</span>
                          <span className="text-secondary">
                            {row.count} ({row.questions} Qs)
                          </span>
                        </div>
                        <div className="progress" style={{ height: 7 }}>
                          <div
                            className="progress-bar"
                            style={{
                              width: `${Math.round((row.count / maxSubjectCount) * 100)}%`,
                              backgroundColor: "var(--color-primary)",
                              transition: "width 0.6s ease",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div>
                    <div
                      className="fw-semibold mb-2"
                      style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}
                    >
                      BY QUESTION FORMAT
                    </div>
                    {(stats.stats_by_type || []).map((row) => (
                      <div key={row.question_type} className="mb-2">
                        <div className="d-flex justify-content-between mb-1" style={{ fontSize: "0.82rem" }}>
                          <span className="fw-medium">{row.question_type}</span>
                          <span className="text-secondary">{row.count}</span>
                        </div>
                        <div className="progress" style={{ height: 7 }}>
                          <div
                            className="progress-bar"
                            style={{
                              width: `${Math.round((row.count / maxTypeCount) * 100)}%`,
                              backgroundColor: "#38BDF8",
                              transition: "width 0.6s ease",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Recent Generated Papers */}
          <div className="saas-card saas-card-interactive">
            <div className="saas-card-header">
              <h3 className="mb-0" style={{ fontSize: "0.98rem", fontWeight: 700 }}>
                Recent Generated Papers
              </h3>
              <Link
                href="/generated-papers"
                style={{ fontSize: "0.82rem", color: "var(--color-primary)", fontWeight: 600 }}
              >
                All papers
              </Link>
            </div>
            <div className="saas-card-body py-2">
              {(stats?.recent_papers || []).length === 0 ? (
                <div className="py-3 text-secondary" style={{ fontSize: "0.85rem" }}>
                  No examination papers generated yet.
                </div>
              ) : (
                stats.recent_papers.map((paper) => (
                  <div
                    key={paper.id}
                    className="d-flex align-items-center justify-content-between gap-2 py-2 border-bottom"
                  >
                    <div className="min-w-0">
                      <div className="fw-semibold text-truncate" style={{ fontSize: "0.86rem" }}>
                        {paper.title}
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
                        {paper.subject} • {paper.total_marks} Marks
                      </div>
                    </div>
                    <div className="d-flex gap-1 flex-shrink-0">
                      <Link
                        href={`/generated-papers/${paper.id}`}
                        className="btn-outline-saas py-1 px-2"
                        title="Preview Paper"
                      >
                        <Eye size={14} />
                      </Link>
                      <button
                        type="button"
                        className="btn-outline-saas py-1 px-2"
                        onClick={() => handleDownload(paper)}
                        title="Download PDF"
                      >
                        <Download size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "success" })}
      />
    </div>
  );
}
