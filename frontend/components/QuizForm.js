"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";

const INITIAL_FORM = {
  subject: "",
  topic: "",
  class_level: "",
  education_level: "Undergraduate",
  difficulty: "Medium",
  question_type: "MCQ",
  number_of_questions: 5,
  additional_instructions: "",
  source_content: "",
};

export default function QuizForm({ onGenerate, loading }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = {};
    if (!form.subject.trim()) nextErrors.subject = "Subject name is required.";
    if (!form.topic.trim()) nextErrors.topic = "Topic is required.";
    const count = Number(form.number_of_questions);
    if (!Number.isInteger(count) || count < 1 || count > 25) {
      nextErrors.number_of_questions = "Choose between 1 and 25 questions.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onGenerate({
      ...form,
      number_of_questions: count,
    });
  }

  return (
    <form className="saas-card animate-enter" onSubmit={handleSubmit} noValidate>
      <div className="saas-card-header">
        <div>
          <h2 className="mb-0" style={{ fontSize: "1rem", fontWeight: 700 }}>
            Quiz Configuration
          </h2>
          <div style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>
            Configure subject, difficulty, format, and optional study notes.
          </div>
        </div>
      </div>

      <div className="saas-card-body">
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <label htmlFor="quiz-subject" className="form-label-saas">
              Subject <span className="text-danger">*</span>
            </label>
            <input
              id="quiz-subject"
              type="text"
              className={`form-control ${errors.subject ? "is-invalid" : ""}`}
              placeholder="e.g., Data Structures & Algorithms"
              value={form.subject}
              onChange={(e) => updateField("subject", e.target.value)}
            />
            {errors.subject && (
              <div className="invalid-feedback">{errors.subject}</div>
            )}
          </div>

          <div className="col-12 col-md-6">
            <label htmlFor="quiz-topic" className="form-label-saas">
              Topic <span className="text-danger">*</span>
            </label>
            <input
              id="quiz-topic"
              type="text"
              className={`form-control ${errors.topic ? "is-invalid" : ""}`}
              placeholder="e.g., Binary Search Trees and AVL Rotations"
              value={form.topic}
              onChange={(e) => updateField("topic", e.target.value)}
            />
            {errors.topic && (
              <div className="invalid-feedback">{errors.topic}</div>
            )}
          </div>

          <div className="col-12 col-sm-6 col-lg-3">
            <label htmlFor="quiz-class" className="form-label-saas">
              Class / Semester
            </label>
            <input
              id="quiz-class"
              type="text"
              className="form-control"
              placeholder="e.g., Semester 4 / Grade 12"
              value={form.class_level}
              onChange={(e) => updateField("class_level", e.target.value)}
            />
          </div>

          <div className="col-12 col-sm-6 col-lg-3">
            <label htmlFor="quiz-education" className="form-label-saas">
              Education Level
            </label>
            <select
              id="quiz-education"
              className="form-select"
              value={form.education_level}
              onChange={(e) => updateField("education_level", e.target.value)}
            >
              <option value="High School">High School</option>
              <option value="Undergraduate">Undergraduate</option>
              <option value="Postgraduate">Postgraduate</option>
              <option value="Competitive Exam">Competitive Exam</option>
            </select>
          </div>

          <div className="col-12 col-sm-4 col-lg-2">
            <label htmlFor="quiz-difficulty" className="form-label-saas">
              Difficulty
            </label>
            <select
              id="quiz-difficulty"
              className="form-select"
              value={form.difficulty}
              onChange={(e) => updateField("difficulty", e.target.value)}
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
              <option value="Mixed">Mixed</option>
            </select>
          </div>

          <div className="col-12 col-sm-4 col-lg-2">
            <label htmlFor="quiz-type" className="form-label-saas">
              Question Type
            </label>
            <select
              id="quiz-type"
              className="form-select"
              value={form.question_type}
              onChange={(e) => updateField("question_type", e.target.value)}
            >
              <option value="MCQ">Multiple Choice Questions</option>
              <option value="True/False">True or False</option>
              <option value="Short Answer">Short Answer</option>
              <option value="Long Answer">Long Answer</option>
            </select>
          </div>

          <div className="col-12 col-sm-4 col-lg-2">
            <label htmlFor="quiz-count" className="form-label-saas">
              Questions
            </label>
            <input
              id="quiz-count"
              type="number"
              min={1}
              max={25}
              className={`form-control ${
                errors.number_of_questions ? "is-invalid" : ""
              }`}
              value={form.number_of_questions}
              onChange={(e) => updateField("number_of_questions", e.target.value)}
            />
            {errors.number_of_questions && (
              <div className="invalid-feedback">{errors.number_of_questions}</div>
            )}
          </div>

          <div className="col-12 col-lg-6">
            <label htmlFor="quiz-source" className="form-label-saas">
              Study Content / Context (Optional)
            </label>
            <textarea
              id="quiz-source"
              rows={3}
              className="form-control"
              placeholder="Paste reference notes or paragraphs here to restrict questions to this text..."
              value={form.source_content}
              onChange={(e) => updateField("source_content", e.target.value)}
            />
          </div>

          <div className="col-12 col-lg-6">
            <label htmlFor="quiz-instructions" className="form-label-saas">
              Additional Instructions (Optional)
            </label>
            <textarea
              id="quiz-instructions"
              rows={3}
              className="form-control"
              placeholder="e.g., Focus on application-based scenarios and avoid trivia."
              value={form.additional_instructions}
              onChange={(e) =>
                updateField("additional_instructions", e.target.value)
              }
            />
          </div>
        </div>

        <div className="d-flex justify-content-end mt-4">
          <button
            type="submit"
            className="btn-primary-saas"
            disabled={loading}
          >
            <Sparkles size={16} />
            <span>{loading ? "Generating Quiz..." : "Generate Quiz"}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
