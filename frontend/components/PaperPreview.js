"use client";

import { useState } from "react";
import {
  Download,
  Printer,
  Pencil,
  Check,
  X,
  Eye,
  EyeOff,
  Plus,
  Trash2,
} from "lucide-react";

export default function PaperPreview({
  paper,
  onChange,
  onDownloadPdf,
  downloading = false,
}) {
  const [editMode, setEditMode] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const [draft, setDraft] = useState(paper);

  if (!paper) return null;

  const activePaper = editMode ? draft : paper;
  const sections = activePaper.sections || [];
  const computedTotalMarks = sections.reduce(
    (sum, sec) =>
      sum +
      (sec.questions || []).reduce((s, q) => s + (Number(q.marks) || 1), 0),
    0
  );

  function enterEdit() {
    setDraft(JSON.parse(JSON.stringify(paper)));
    setEditMode(true);
  }

  function saveEdit() {
    const updated = {
      ...draft,
      total_marks: computedTotalMarks,
    };
    onChange?.(updated);
    setEditMode(false);
  }

  function updateSectionQuestion(secIdx, qIdx, field, value) {
    setDraft((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      next.sections[secIdx].questions[qIdx][field] =
        field === "marks" ? Math.max(1, Number(value) || 1) : value;
      return next;
    });
  }

  function addQuestionToSection(secIdx) {
    setDraft((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      next.sections[secIdx].questions.push({
        question: "New examination question...",
        type: "Short Answer",
        options: [],
        answer: "Model answer",
        explanation: "",
        marks: 2,
        difficulty: next.difficulty || "Medium",
      });
      return next;
    });
  }

  function removeQuestionFromSection(secIdx, qIdx) {
    setDraft((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      next.sections[secIdx].questions.splice(qIdx, 1);
      return next;
    });
  }

  let runningNumber = 0;

  return (
    <div>
      {/* Action Toolbar */}
      <div className="saas-card mb-3 no-print">
        <div className="saas-card-body py-2 px-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <button
              type="button"
              className="btn-outline-saas"
              onClick={() => setShowAnswers((v) => !v)}
            >
              {showAnswers ? <EyeOff size={15} /> : <Eye size={15} />}
              <span>{showAnswers ? "Hide Answer Key" : "Show Answer Key"}</span>
            </button>

            {!editMode ? (
              <button type="button" className="btn-outline-saas" onClick={enterEdit}>
                <Pencil size={15} />
                <span>Edit Paper</span>
              </button>
            ) : (
              <>
                <button type="button" className="btn-primary-saas" onClick={saveEdit}>
                  <Check size={15} />
                  <span>Apply Changes</span>
                </button>
                <button
                  type="button"
                  className="btn-outline-saas"
                  onClick={() => setEditMode(false)}
                >
                  <X size={15} />
                  <span>Cancel</span>
                </button>
              </>
            )}
          </div>

          <div className="d-flex align-items-center gap-2 flex-wrap">
            <button
              type="button"
              className="btn-outline-saas"
              onClick={() => window.print()}
            >
              <Printer size={15} />
              <span>Print Paper</span>
            </button>
            <button
              type="button"
              className="btn-primary-saas"
              disabled={downloading}
              onClick={() => onDownloadPdf?.(activePaper, showAnswers)}
            >
              <Download size={15} />
              <span>{downloading ? "Preparing PDF..." : "Download PDF"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* University Examination Paper Sheet */}
      <div className="paper-sheet">
        {editMode ? (
          <div className="row g-2 mb-3 pb-3 border-bottom" style={{ fontFamily: "var(--font-inter), sans-serif" }}>
            <div className="col-12 col-md-6">
              <label className="form-label-saas">Institution Name</label>
              <input
                type="text"
                className="form-control"
                value={draft.institution_name || ""}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, institution_name: e.target.value }))
                }
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label-saas">Examination Title</label>
              <input
                type="text"
                className="form-control"
                value={draft.exam_title || ""}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, exam_title: e.target.value }))
                }
              />
            </div>
          </div>
        ) : (
          <>
            <div className="paper-institution">{activePaper.institution_name}</div>
            <div className="paper-exam-title">{activePaper.exam_title}</div>
          </>
        )}

        <div className="paper-meta-grid">
          <div className="paper-meta-cell">
            <strong>Subject:</strong> {activePaper.subject}
          </div>
          <div className="paper-meta-cell">
            <strong>Class / Semester:</strong>{" "}
            {activePaper.class_semester || "All Levels"}
          </div>
          <div className="paper-meta-cell">
            <strong>Academic Year:</strong> {activePaper.academic_year || "2026-27"}
          </div>
          <div className="paper-meta-cell">
            <strong>Duration:</strong> {activePaper.duration || "2 Hours"}
          </div>
          <div className="paper-meta-cell border-bottom-0">
            <strong>Difficulty:</strong> {activePaper.difficulty || "Medium"}
          </div>
          <div className="paper-meta-cell border-bottom-0">
            <strong>Maximum Marks:</strong> {computedTotalMarks}
          </div>
        </div>

        {(activePaper.instructions || []).length > 0 && (
          <div className="mb-3" style={{ fontFamily: "var(--font-inter), sans-serif", fontSize: "0.85rem" }}>
            <div className="fw-bold mb-1">General Instructions:</div>
            <ol className="mb-0 ps-3">
              {activePaper.instructions.map((instr, i) => (
                <li key={i} className="mb-1 text-secondary">
                  {instr}
                </li>
              ))}
            </ol>
          </div>
        )}

        {sections.map((sec, secIdx) => {
          const secMarks = (sec.questions || []).reduce(
            (sum, q) => sum + (Number(q.marks) || 1),
            0
          );
          return (
            <div key={secIdx} className="mb-4">
              <div className="paper-section-title d-flex justify-content-between align-items-center flex-wrap gap-2">
                <span>{sec.title}</span>
                <span className="badge-soft badge-neutral">
                  {secMarks} Marks
                </span>
              </div>

              {sec.instructions && (
                <p
                  className="text-secondary mb-3"
                  style={{ fontFamily: "var(--font-inter), sans-serif", fontSize: "0.84rem" }}
                >
                  {sec.instructions}
                </p>
              )}

              {(sec.questions || []).map((q, qIdx) => {
                runningNumber += 1;
                const qNum = runningNumber;

                return (
                  <div key={qIdx} className="mb-3 pb-2 border-bottom border-light">
                    {!editMode ? (
                      <>
                        <div className="d-flex justify-content-between align-items-start gap-3">
                          <div style={{ fontSize: "0.97rem", lineHeight: 1.55 }}>
                            <strong>Q{qNum}.</strong> {q.question}
                          </div>
                          <span
                            className="fw-semibold text-secondary flex-shrink-0"
                            style={{ fontFamily: "var(--font-inter), sans-serif", fontSize: "0.82rem" }}
                          >
                            [{q.marks} {Number(q.marks) === 1 ? "Mark" : "Marks"}]
                          </span>
                        </div>

                        {Array.isArray(q.options) && q.options.length > 0 && (
                          <div className="row g-1 mt-2 ps-3" style={{ fontSize: "0.91rem" }}>
                            {q.options.map((opt, optIdx) => (
                              <div key={optIdx} className="col-12 col-sm-6">
                                ({String.fromCharCode(65 + optIdx)}) {opt}
                              </div>
                            ))}
                          </div>
                        )}

                        {showAnswers && (
                          <div
                            className="mt-2 p-2 rounded-2"
                            style={{
                              backgroundColor: "#F8FAFC",
                              fontFamily: "var(--font-inter), sans-serif",
                              fontSize: "0.82rem",
                            }}
                          >
                            <strong className="text-success">Answer:</strong>{" "}
                            {q.answer}
                            {q.explanation && (
                              <span className="text-secondary">
                                {" "}
                                — {q.explanation}
                              </span>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <div
                        className="row g-2 p-2 rounded-2 bg-light"
                        style={{ fontFamily: "var(--font-inter), sans-serif" }}
                      >
                        <div className="col-12 col-md-9">
                          <label className="form-label-saas">Q{qNum} Text</label>
                          <textarea
                            rows={2}
                            className="form-control"
                            value={q.question}
                            onChange={(e) =>
                              updateSectionQuestion(
                                secIdx,
                                qIdx,
                                "question",
                                e.target.value
                              )
                            }
                          />
                        </div>
                        <div className="col-8 col-md-2">
                          <label className="form-label-saas">Marks</label>
                          <input
                            type="number"
                            min={1}
                            className="form-control"
                            value={q.marks}
                            onChange={(e) =>
                              updateSectionQuestion(
                                secIdx,
                                qIdx,
                                "marks",
                                e.target.value
                              )
                            }
                          />
                        </div>
                        <div className="col-4 col-md-1 d-flex align-items-end">
                          <button
                            type="button"
                            className="btn-outline-saas text-danger w-100"
                            onClick={() => removeQuestionFromSection(secIdx, qIdx)}
                            title="Remove question"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <div className="col-12">
                          <label className="form-label-saas">Expected Answer</label>
                          <input
                            type="text"
                            className="form-control"
                            value={q.answer}
                            onChange={(e) =>
                              updateSectionQuestion(
                                secIdx,
                                qIdx,
                                "answer",
                                e.target.value
                              )
                            }
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {editMode && (
                <button
                  type="button"
                  className="btn-outline-saas mt-1"
                  onClick={() => addQuestionToSection(secIdx)}
                >
                  <Plus size={14} />
                  <span>Add Question to {sec.title}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
