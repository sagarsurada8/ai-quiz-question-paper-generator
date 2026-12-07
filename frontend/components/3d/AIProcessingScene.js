"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import CanvasWrapper from "./CanvasWrapper";
import AIBrain from "./AIBrain";
import AIRobot from "./AIRobot";

const DEFAULT_STAGES = [
  "Reading study material",
  "Understanding context",
  "Generating questions",
  "Preparing answers",
  "Creating results",
];

function ProcessingRig() {
  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 5, 4]} intensity={1.1} color="#FFFFFF" />
      <pointLight position={[-3, 2, 3]} intensity={2.4} color="#5146E5" />
      <pointLight position={[3, -1, 3]} intensity={2.2} color="#38BDF8" />
      <AIBrain position={[0.45, 0.05, 0]} scale={1.08} intensity={1.3} />
      <AIRobot position={[-1.75, -0.35, 0.45]} scale={0.65} />
    </>
  );
}

export default function AIProcessingScene({
  isProcessing = true,
  currentStage = 2,
  stages = DEFAULT_STAGES,
  title = "QuizGen AI Neural Engine Active",
  subtitle = "Waiting for live Gemini API response...",
}) {
  // Advance only through intermediate pre-completion stages while backend processes;
  // stage 5 ("Creating results") is ONLY shown if caller marks currentStage >= 4.
  const [visualStage, setVisualStage] = useState(0);

  useEffect(() => {
    if (!isProcessing) {
      setVisualStage(currentStage);
      return undefined;
    }
    setVisualStage(0);
    const timers = [
      setTimeout(() => setVisualStage((s) => Math.max(s, 1)), 900),
      setTimeout(() => setVisualStage((s) => Math.max(s, 2)), 2100),
      setTimeout(() => setVisualStage((s) => Math.max(s, 3)), 4200),
    ];
    return () => timers.forEach(clearTimeout);
  }, [isProcessing, currentStage]);

  const activeIdx = Math.max(visualStage, currentStage);

  return (
    <div
      className="rounded-4 overflow-hidden border mb-4"
      style={{
        background:
          "radial-gradient(circle at 25% 25%, rgba(81,70,229,0.28), transparent 50%), linear-gradient(135deg, #111526 0%, #171B2D 60%, #1E1B4B 100%)",
        borderColor: "rgba(99, 102, 241, 0.35)",
        color: "#F8FAFC",
        boxShadow: "0 20px 45px -16px rgba(17, 21, 38, 0.55)",
      }}
    >
      <div className="row g-0 align-items-center">
        <div className="col-12 col-lg-6">
          <CanvasWrapper
            height={280}
            camera={{ position: [0, 0.1, 5.2], fov: 44 }}
            fallbackLabel="AI Brain Processing"
          >
            <ProcessingRig />
          </CanvasWrapper>
        </div>

        <div className="col-12 col-lg-6 p-4">
          <div
            className="d-inline-flex align-items-center gap-2 px-2 py-1 rounded-2 mb-2"
            style={{
              background: "rgba(56, 189, 248, 0.14)",
              color: "#38BDF8",
              fontSize: "0.75rem",
              fontWeight: 600,
            }}
          >
            <Loader2 size={13} className="spinner-border-sm" />
            <span>LIVE GEMINI PIPELINE</span>
          </div>

          <h3 className="mb-1" style={{ fontSize: "1.12rem", fontWeight: 700 }}>
            {title}
          </h3>
          <p className="mb-3" style={{ fontSize: "0.84rem", color: "#94A3B8" }}>
            {subtitle}
          </p>

          <div className="d-flex flex-column gap-2">
            {stages.map((label, idx) => {
              const isDone = idx < activeIdx;
              const isActive = idx === activeIdx && isProcessing;
              return (
                <div
                  key={label}
                  className="d-flex align-items-center gap-2 px-3 py-2 rounded-2"
                  style={{
                    background: isActive
                      ? "rgba(81, 70, 229, 0.35)"
                      : "rgba(255, 255, 255, 0.04)",
                    border: isActive
                      ? "1px solid rgba(56, 189, 248, 0.45)"
                      : "1px solid rgba(255, 255, 255, 0.06)",
                    fontSize: "0.84rem",
                    color: isDone || isActive ? "#FFFFFF" : "#64748B",
                  }}
                >
                  {isDone ? (
                    <CheckCircle2 size={16} style={{ color: "#38BDF8" }} />
                  ) : isActive ? (
                    <div
                      className="spinner-border spinner-border-sm"
                      style={{ color: "#38BDF8" }}
                      role="status"
                    />
                  ) : (
                    <span
                      className="rounded-circle"
                      style={{
                        width: 14,
                        height: 14,
                        border: "1.5px solid #475569",
                        display: "inline-block",
                      }}
                    />
                  )}
                  <span className="fw-medium">
                    {idx + 1}. {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
