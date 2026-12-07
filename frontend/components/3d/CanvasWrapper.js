"use client";

import React, { Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";

class WebGLErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || null;
    }
    return this.props.children;
  }
}

function DefaultFallback({ height, label }) {
  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center text-center rounded-3 p-4"
      style={{
        height,
        background:
          "radial-gradient(circle at 50% 35%, rgba(81,70,229,0.22), rgba(23,27,45,0.94))",
        color: "#E2E8F0",
        border: "1px solid rgba(255,255,255,0.12)",
      }}
    >
      <div
        className="rounded-circle mb-2"
        style={{
          width: 44,
          height: 44,
          background: "linear-gradient(135deg, #5146E5, #38BDF8)",
          boxShadow: "0 0 24px rgba(56, 189, 248, 0.45)",
        }}
      />
      <div style={{ fontSize: "0.84rem", fontWeight: 600 }}>
        {label || "QuizGen AI 3D Studio"}
      </div>
    </div>
  );
}

export default function CanvasWrapper({
  children,
  height = 360,
  camera = { position: [0, 0.3, 6.2], fov: 44 },
  fallbackLabel = "QuizGen AI 3D Scene",
  className = "",
}) {
  const [supported, setSupported] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const gl =
        canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl");
      if (!gl) setSupported(false);
    } catch {
      setSupported(false);
    }

    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq?.matches) setReducedMotion(true);
  }, []);

  if (!supported || reducedMotion) {
    return <DefaultFallback height={height} label={fallbackLabel} />;
  }

  return (
    <WebGLErrorBoundary
      fallback={<DefaultFallback height={height} label={fallbackLabel} />}
    >
      <div
        className={`w-100 position-relative overflow-hidden ${className}`}
        style={{ height }}
      >
        <Suspense fallback={<DefaultFallback height={height} label="Loading 3D scene..." />}>
          <Canvas
            dpr={[1, 1.5]}
            camera={camera}
            gl={{
              antialias: true,
              alpha: true,
              powerPreference: "high-performance",
            }}
            style={{ width: "100%", height: "100%", display: "block" }}
          >
            {children}
          </Canvas>
        </Suspense>
      </div>
    </WebGLErrorBoundary>
  );
}
