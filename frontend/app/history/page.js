"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, RotateCcw } from "lucide-react";
import HistoryTable from "../../components/HistoryTable";
import Toast from "../../components/Toast";
import {
  deleteHistoryItem,
  downloadHistoryItemPdf,
  extractErrorMessage,
  getHistory,
} from "../../services/api";

export default function HistoryPage() {
  const [items, setItems] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [filters, setFilters] = useState({
    search: "",
    subject: "All",
    kind: "All",
    date: "",
  });
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [toast, setToast] = useState({ message: "", type: "success" });

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getHistory({
        search: filters.search,
        subject: filters.subject === "All" ? "" : filters.subject,
        kind: filters.kind === "All" ? "" : filters.kind,
        date: filters.date,
      });
      setItems(data.items || []);
      setSubjects(data.subjects || []);
      setAttempts(data.quiz_attempts || []);
    } catch (err) {
      setToast({
        message: extractErrorMessage(err, "Failed to load history from SQLite."),
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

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

  async function handleDelete(id) {
    setDeletingId(id);
    try {
      await deleteHistoryItem(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      setToast({ message: "Deleted history record.", type: "success" });
    } catch (err) {
      setToast({
        message: extractErrorMessage(err, "Could not delete record."),
        type: "error",
      });
    } finally {
      setDeletingId(null);
    }
  }

  function resetFilters() {
    setFilters({ search: "", subject: "All", kind: "All", date: "" });
  }

  return (
    <div>
      {/* Search and Filter Bar */}
      <div className="saas-card mb-4">
        <div className="saas-card-body">
          <div className="row g-3 align-items-end">
            <div className="col-12 col-md-4">
              <label className="form-label-saas">Search</label>
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <Search size={15} />
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Title, subject, or topic..."
                  value={filters.search}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, search: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="col-12 col-sm-6 col-md-3">
              <label className="form-label-saas">Filter by Subject</label>
              <select
                className="form-select"
                value={filters.subject}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, subject: e.target.value }))
                }
              >
                <option value="All">All Subjects</option>
                {subjects.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-6 col-md-2">
              <label className="form-label-saas">Type</label>
              <select
                className="form-select"
                value={filters.kind}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, kind: e.target.value }))
                }
              >
                <option value="All">All</option>
                <option value="quiz">Quizzes</option>
                <option value="paper">Papers</option>
              </select>
            </div>

            <div className="col-6 col-md-2">
              <label className="form-label-saas">Date</label>
              <input
                type="date"
                className="form-control"
                value={filters.date}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, date: e.target.value }))
                }
              />
            </div>

            <div className="col-12 col-md-1 d-flex justify-content-md-end">
              <button
                type="button"
                className="btn-outline-saas w-100"
                onClick={resetFilters}
                title="Reset filters"
              >
                <RotateCcw size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="saas-card p-4 text-center text-secondary">
          Loading SQLite history...
        </div>
      ) : (
        <HistoryTable
          items={items}
          onDownloadPdf={handleDownload}
          onDelete={handleDelete}
          deletingId={deletingId}
        />
      )}

      {attempts.length > 0 && (
        <div className="saas-card mt-4 overflow-hidden">
          <div className="saas-card-header">
            <h3 className="mb-0" style={{ fontSize: "0.95rem", fontWeight: 700 }}>
              MCQ Quiz Attempt Scores (Streamlit History)
            </h3>
          </div>
          <div className="table-responsive">
            <table className="table table-saas mb-0">
              <thead>
                <tr>
                  <th>Topic</th>
                  <th>Difficulty</th>
                  <th>Type</th>
                  <th>Score</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((row, idx) => (
                  <tr key={idx}>
                    <td className="fw-medium">{row.topic}</td>
                    <td>{row.difficulty}</td>
                    <td>{row.question_type}</td>
                    <td>
                      <span className="badge-soft badge-success">
                        {row.score} / {row.total_questions}
                      </span>
                    </td>
                    <td>{row.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
