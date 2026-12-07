"use client";

import { useState } from "react";
import {
  Check,
  Pencil,
  RefreshCw,
  Trash2,
  X,
  CheckCircle2,
} from "lucide-react";

export default function QuestionCard({
  question,
  index,
  showAnswers = true,
  regenerating = false,
  onUpdate,
  onRegenerate,
  onDelete,
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(question);

  function startEdit() {
    setDraft({
      ...question,
      options: [...(question.options || [])],
    });
    setEditing(true);
  }

  function saveEdit() {
    onUpdate?.(index, {
      ...draft,
      marks: Math.max(1, Number(draft.marks) || 1),
    });
    setEditing(false);
  }

  function updateOption(optIndex, value) {
    setDraft((prev) => {
      const nextOptions = [...(prev.options || [])];
      const oldOption = nextOptions[optIndex];
      nextOptions[optIndex] = value;
      const nextAnswer = prev.answer === oldOption ? value : prev.answer;
      return { ...prev, options: nextOptions, answer: nextAnswer };
    });
  }

  const diffBadge =
    question.difficulty === "Easy"
      ? "badge-success"
      : question.difficulty === "Hard"
      ? "badge-danger"
      : "badge-warning";

  return (
    <div className="saas-card saas-card-interactive animate-enter mb-3">
      <div className="saas-card-header flex-wrap">
        <div className="d-flex align-items-center flex-wrap gap-2">
          <span className="badge-soft badge-indigo">Q{index + 1}</span>
          <span className="badge-soft badge-neutral">{question.type}</span>
          <span className={`badge-soft ${diffBadge}`}>
            {question.difficulty || "Medium"}
          </span>
          <span className="badge-soft badge-neutral">
            {question.marks || 1} {Number(question.marks) === 1 ? "Mark" : "Marks"}
          </span>
        </div>

        <div className="d-flex align-items-center gap-2 no-print">
          {!editing ? (
            <>
              <button
                type="button"
                className="btn-outline-saas py-1 px-2"
                onClick={startEdit}
                title="Edit question"
              >
                <Pencil size={14} />
                <span className="d-none d-sm-inline">Edit</span>
              </button>
              {onRegenerate && (
                <button
                  type="button"
                  className="btn-outline-saas py-1 px-2"
                  onClick={() => onRegenerate(index)}
                  disabled={regenerating}
                  title="Regenerate this question"
                >
                  <RefreshCw
                    size={14}
                    className={regenerating ? "spinner-border-sm" : ""}
                  />
                  <span className="d-none d-sm-inline">
                    {regenerating ? "Regenerating..." : "Regenerate"}
                  </span>
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  className="btn-outline-saas py-1 px-2 text-danger"
                  onClick={() => onDelete(index)}
                  title="Delete question"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn-primary-saas py-1 px-2"
                onClick={saveEdit}
              >
                <Check size={14} />
                <span>Save</span>
              </button>
              <button
                type="button"
                className="btn-outline-saas py-1 px-2"
                onClick={() => setEditing(false)}
              >
                <X size={14} />
                <span>Cancel</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="saas-card-body">
        {!editing ? (
          <>
            <p className="fw-semibold mb-3" style={{ fontSize: "0.97rem" }}>
              {question.question}
            </p>

            {Array.isArray(question.options) && question.options.length > 0 && (
              <div className="row g-2 mb-3">
                {question.options.map((opt, optIdx) => {
                  const letter = String.fromCharCode(65 + optIdx);
                  const isCorrect = showAnswers && opt === question.answer;
                  return (
                    <div key={optIdx} className="col-12 col-md-6">
                      <div
                        className="p-2 px-3 rounded-2 border d-flex align-items-center justify-content-between gap-2"
                        style={{
                          fontSize: "0.88rem",
                          backgroundColor: isCorrect
                            ? "var(--color-success-bg)"
                            : "var(--color-surface-muted)",
                          borderColor: isCorrect
                            ? "#86EFAC"
                            : "var(--color-border)",
                        }}
                      >
                        <span>
                          <strong className="me-2">{letter}.</strong>
                          {opt}
                        </span>
                        {isCorrect && (
                          <CheckCircle2
                            size={16}
                            className="text-success flex-shrink-0"
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {showAnswers && (
              <div
                className="p-3 rounded-2 border"
                style={{
                  backgroundColor: "#FAFBFD",
                  borderColor: "var(--color-border)",
                  fontSize: "0.86rem",
                }}
              >
                <div className="mb-1">
                  <strong className="text-success">Correct Answer:</strong>{" "}
                  <span>{question.answer}</span>
                </div>
                {question.explanation && (
                  <div style={{ color: "var(--color-text-secondary)" }}>
                    <strong style={{ color: "var(--color-text)" }}>
                      Explanation:
                    </strong>{" "}
                    {question.explanation}
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label-saas">Question Text</label>
              <textarea
                rows={2}
                className="form-control"
                value={draft.question}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, question: e.target.value }))
                }
              />
            </div>

            {Array.isArray(draft.options) && draft.options.length > 0 && (
              <div className="col-12">
                <label className="form-label-saas">Answer Options</label>
                <div className="row g-2">
                  {draft.options.map((opt, optIdx) => (
                    <div key={optIdx} className="col-12 col-md-6">
                      <div className="input-group">
                        <span className="input-group-text">
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <input
                          type="text"
                          className="form-control"
                          value={opt}
                          onChange={(e) => updateOption(optIdx, e.target.value)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="col-12 col-md-8">
              <label className="form-label-saas">Correct Answer</label>
              {Array.isArray(draft.options) && draft.options.length > 0 ? (
                <select
                  className="form-select"
                  value={draft.answer}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, answer: e.target.value }))
                  }
                >
                  {draft.options.map((opt, optIdx) => (
                    <option key={optIdx} value={opt}>
                      {String.fromCharCode(65 + optIdx)}. {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <textarea
                  rows={2}
                  className="form-control"
                  value={draft.answer}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, answer: e.target.value }))
                  }
                />
              )}
            </div>

            <div className="col-12 col-md-4">
              <label className="form-label-saas">Marks</label>
              <input
                type="number"
                min={1}
                max={50}
                className="form-control"
                value={draft.marks || 1}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, marks: e.target.value }))
                }
              />
            </div>

            <div className="col-12">
              <label className="form-label-saas">Explanation</label>
              <textarea
                rows={2}
                className="form-control"
                value={draft.explanation || ""}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, explanation: e.target.value }))
                }
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
