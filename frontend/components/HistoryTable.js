"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Eye, Trash2, FileText } from "lucide-react";

export default function HistoryTable({
  items = [],
  onDownloadPdf,
  onDelete,
  deletingId = null,
}) {
  if (!items.length) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="saas-card"
      >
        <div className="saas-card-body text-center py-5">
          <div
            className="mx-auto mb-3 rounded-circle d-flex align-items-center justify-content-center"
            style={{
              width: 48,
              height: 48,
              backgroundColor: "var(--color-primary-soft)",
              color: "var(--color-primary)",
            }}
          >
            <FileText size={22} />
          </div>
          <h3 className="h6 fw-semibold mb-1">No records found</h3>
          <p className="mb-3" style={{ fontSize: "0.85rem", color: "var(--color-text-secondary)" }}>
            Generate and save a quiz or examination paper to view it here.
          </p>
          <Link href="/quiz-generator" className="btn-primary-saas">
            Generate First Quiz
          </Link>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="saas-card overflow-hidden"
    >
      <div className="table-responsive">
        <table className="table table-saas mb-0">
          <thead>
            <tr>
              <th>Title</th>
              <th>Subject</th>
              <th>Type</th>
              <th>Questions</th>
              <th>Status</th>
              <th>Date Generated</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <AnimatePresence initial={false}>
              {items.map((item, idx) => (
                <motion.tr
                  key={item.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.25) }}
                >
                  <td>
                    <div className="fw-semibold">{item.title}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
                      {item.kind === "paper" ? "Question Paper" : "Quiz"} •{" "}
                      {item.difficulty}
                      {item.total_marks ? ` • ${item.total_marks} Marks` : ""}
                    </div>
                  </td>
                  <td>{item.subject}</td>
                  <td>
                    <span className="badge-soft badge-indigo">
                      {item.question_type}
                    </span>
                  </td>
                  <td>{item.total_questions}</td>
                  <td>
                    <span
                      className={`badge-soft ${
                        item.pdf_filename ? "badge-success" : "badge-neutral"
                      }`}
                    >
                      {item.status || "Saved"}
                    </span>
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>{item.created_at}</td>
                  <td className="text-end">
                    <div className="d-inline-flex align-items-center gap-1">
                      <Link
                        href={`/generated-papers/${item.id}`}
                        className="btn-outline-saas py-1 px-2"
                        title="View details"
                      >
                        <Eye size={14} />
                        <span className="d-none d-xl-inline">View</span>
                      </Link>
                      <button
                        type="button"
                        className="btn-outline-saas py-1 px-2"
                        onClick={() => onDownloadPdf?.(item)}
                        title="Download PDF"
                      >
                        <Download size={14} />
                        <span className="d-none d-xl-inline">PDF</span>
                      </button>
                      <button
                        type="button"
                        className="btn-outline-saas py-1 px-2 text-danger"
                        disabled={deletingId === item.id}
                        onClick={() => onDelete?.(item.id)}
                        title="Delete record"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
