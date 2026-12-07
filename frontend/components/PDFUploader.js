"use client";

import { useRef, useState } from "react";
import { FileUp, FileText, AlertCircle, X } from "lucide-react";

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function PDFUploader({
  selectedFile,
  onFileSelected,
  uploadProgress = 0,
  uploading = false,
  error = "",
}) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState("");

  function validateAndPick(file) {
    setLocalError("");
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setLocalError("Only PDF (.pdf) documents are supported.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setLocalError("PDF file exceeds the 15 MB limit.");
      return;
    }
    onFileSelected?.(file);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    validateAndPick(file);
  }

  const activeError = localError || error;

  return (
    <div>
      <div
        className={`pdf-dropzone ${dragActive ? "drag-active" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="d-none"
          onChange={(e) => validateAndPick(e.target.files?.[0])}
        />

        <div
          className="mx-auto mb-3 rounded-circle d-flex align-items-center justify-content-center"
          style={{
            width: 48,
            height: 48,
            backgroundColor: "var(--color-primary-soft)",
            color: "var(--color-primary)",
          }}
        >
          <FileUp size={22} />
        </div>

        <div className="fw-semibold mb-1" style={{ fontSize: "0.95rem" }}>
          Drag and drop your PDF file here
        </div>
        <div
          className="mb-3"
          style={{ fontSize: "0.82rem", color: "var(--color-text-secondary)" }}
        >
          Supports selectable text PDFs up to 15 MB
        </div>
        <button
          type="button"
          className="btn-outline-saas"
          onClick={(e) => {
            e.stopPropagation();
            inputRef.current?.click();
          }}
        >
          Browse PDF
        </button>
      </div>

      {selectedFile && (
        <div
          className="mt-3 p-3 rounded-2 border d-flex align-items-center justify-content-between gap-2"
          style={{
            backgroundColor: "var(--color-surface)",
            borderColor: "var(--color-border)",
          }}
        >
          <div className="d-flex align-items-center gap-2 min-w-0">
            <FileText size={18} style={{ color: "var(--color-primary)" }} />
            <div className="min-w-0">
              <div className="fw-semibold text-truncate" style={{ fontSize: "0.875rem" }}>
                {selectedFile.name}
              </div>
              <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
                {formatBytes(selectedFile.size)}
              </div>
            </div>
          </div>

          {!uploading && (
            <button
              type="button"
              className="btn btn-sm p-1 text-secondary"
              onClick={() => onFileSelected?.(null)}
              aria-label="Remove selected file"
            >
              <X size={16} />
            </button>
          )}
        </div>
      )}

      {uploading && (
        <div className="mt-3">
          <div className="d-flex justify-content-between mb-1" style={{ fontSize: "0.78rem" }}>
            <span>Uploading and extracting PDF text...</span>
            <span>{uploadProgress}%</span>
          </div>
          <div className="progress" style={{ height: 6 }}>
            <div
              className="progress-bar"
              role="progressbar"
              style={{
                width: `${uploadProgress}%`,
                backgroundColor: "var(--color-primary)",
              }}
              aria-valuenow={uploadProgress}
              aria-valuemin={0}
              aria-valuemax={100}
            />
          </div>
        </div>
      )}

      {activeError && (
        <div className="alert alert-danger d-flex align-items-start gap-2 mt-3 mb-0 py-2 px-3" style={{ fontSize: "0.84rem" }}>
          <AlertCircle size={16} className="mt-1 flex-shrink-0" />
          <span>{activeError}</span>
        </div>
      )}
    </div>
  );
}
