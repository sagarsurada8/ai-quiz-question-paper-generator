"use client";

import { useRef, useState } from "react";

export default function Tilt3D({ children, className = "", maxTilt = 6 }) {
  const cardRef = useRef(null);
  const [style, setStyle] = useState({});

  function handleMouseMove(e) {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * (maxTilt * 2);
    const rotateX = (0.5 - py) * (maxTilt * 2);

    setStyle({
      transform: `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`,
      backgroundImage: `radial-gradient(circle at ${Math.round(px * 100)}% ${Math.round(py * 100)}%, rgba(81, 70, 229, 0.06), transparent 60%)`,
    });
  }

  function handleMouseLeave() {
    setStyle({
      transform: "perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)",
      backgroundImage: "none",
    });
  }

  return (
    <div
      ref={cardRef}
      className={`tilt-3d-wrap ${className}`}
      style={style}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {children}
    </div>
  );
}
