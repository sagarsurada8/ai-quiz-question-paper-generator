"use client";

export default function LoadingState({
  title = "Generating with Gemini AI...",
  subtitle = "Analyzing your input and building structured questions.",
}) {
  return (
    <div className="saas-card animate-enter">
      <div className="saas-card-body text-center py-5">
        <div className="orbit-loader" role="status" aria-label="Loading">
          <div className="orbit-ring-1" />
          <div className="orbit-ring-2" />
        </div>
        <div className="fw-semibold mb-1" style={{ fontSize: "1rem" }}>
          {title}
        </div>
        <div style={{ fontSize: "0.85rem", color: "var(--color-text-secondary)" }}>
          {subtitle}
        </div>
      </div>
    </div>
  );
}
