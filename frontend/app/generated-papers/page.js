"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import HistoryTable from "../../components/HistoryTable";
import Toast from "../../components/Toast";
import {
  deleteHistoryItem,
  downloadHistoryItemPdf,
  extractErrorMessage,
  getHistory,
} from "../../services/api";

export default function GeneratedPapersPage() {
  const [items, setItems] = useState([]);
  const [kind, setKind] = useState("paper");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [toast, setToast] = useState({ message: "", type: "success" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getHistory({ kind, search });
      setItems(data.items || []);
    } catch (err) {
      setToast({
        message: extractErrorMessage(err, "Failed to load generated papers."),
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [kind, search]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDownload(item) {
    try {
      const filename = await downloadHistoryItemPdf(item.id, false);
      setToast({ message: `Downloaded ${filename}`, type: "success" });
    } catch (err) {
      setToast({
        message: extractErrorMessage(err, "PDF download failed."),
        type: "error",
      });
    }
  }

  async function handleDelete(id) {
    setDeletingId(id);
    try {
      await deleteHistoryItem(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      setToast({ message: "Removed record from database.", type: "success" });
    } catch (err) {
      setToast({
        message: extractErrorMessage(err, "Delete failed."),
        type: "error",
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div>
      <div className="saas-card mb-4">
        <div className="saas-card-body d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <div className="btn-group" role="group">
              <button
                type="button"
                className={kind === "paper" ? "btn-primary-saas" : "btn-outline-saas"}
                onClick={() => setKind("paper")}
              >
                Question Papers
              </button>
              <button
                type="button"
                className={kind === "quiz" ? "btn-primary-saas" : "btn-outline-saas"}
                onClick={() => setKind("quiz")}
              >
                Quizzes
              </button>
              <button
                type="button"
                className={kind === "All" ? "btn-primary-saas" : "btn-outline-saas"}
                onClick={() => setKind("All")}
              >
                All
              </button>
            </div>

            <div className="input-group" style={{ width: "260px" }}>
              <span className="input-group-text bg-white">
                <Search size={15} />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search title or subject..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <Link href="/question-paper" className="btn-primary-saas">
            <Plus size={16} />
            <span>New Question Paper</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="saas-card p-4 text-center text-secondary">
          Loading generated documents...
        </div>
      ) : (
        <HistoryTable
          items={items}
          onDownloadPdf={handleDownload}
          onDelete={handleDelete}
          deletingId={deletingId}
        />
      )}

      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "success" })}
      />
    </div>
  );
}
