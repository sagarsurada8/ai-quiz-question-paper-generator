"use client";

import { useEffect, useState } from "react";
import Tilt3D from "./Tilt3D";

export default function StatCard({ label, value, icon: Icon, subtitle, delayClass = "" }) {
  const isNumber = typeof value === "number" && Number.isFinite(value);
  const [displayValue, setDisplayValue] = useState(isNumber ? 0 : value);

  useEffect(() => {
    if (!isNumber) {
      setDisplayValue(value);
      return;
    }

    let frameId = 0;
    const duration = 550;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(value * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    }

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, isNumber]);

  return (
    <Tilt3D className={`h-100 animate-enter ${delayClass}`}>
      <div className="stat-card">
        <div>
          <div className="stat-label">{label}</div>
          <div className="stat-value">{displayValue}</div>
          {subtitle && (
            <div
              className="mt-1"
              style={{ fontSize: "0.76rem", color: "var(--color-text-secondary)" }}
            >
              {subtitle}
            </div>
          )}
        </div>
        {Icon && (
          <div className="stat-icon-box">
            <Icon size={20} />
          </div>
        )}
      </div>
    </Tilt3D>
  );
}
