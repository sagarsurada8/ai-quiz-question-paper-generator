"use client";

import { useEffect } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

export default function Toast({ message, type = "success", onClose }) {
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => {
      onClose?.();
    }, 4500);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;

  const isError = type === "error";

  return (
    <div
      className="position-fixed bottom-0 end-0 p-3 no-print"
      style={{ zIndex: 1080, maxWidth: "400px" }}
    >
      <div
        className="saas-card d-flex align-items-start gap-2 p-3"
        style={{
          borderLeft: `4px solid ${isError ? "#DC2626" : "#16A34A"}`,
        }}
        role="alert"
      >
        {isError ? (
          <AlertCircle size={18} className="text-danger flex-shrink-0 mt-1" />
        ) : (
          <CheckCircle2 size={18} className="text-success flex-shrink-0 mt-1" />
        )}
        <div className="flex-grow-1" style={{ fontSize: "0.86rem" }}>
          {message}
        </div>
        <button
          type="button"
          className="btn btn-sm p-0 text-secondary"
          onClick={onClose}
          aria-label="Close notification"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
