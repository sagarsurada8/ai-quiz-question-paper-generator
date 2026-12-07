"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import CanvasWrapper from "./CanvasWrapper";
import FloatingPDF from "./FloatingPDF";
import NeuralNetwork from "./NeuralNetwork";

function UploadRig({ active = false, extracted = false }) {
  const ringRef = useRef(null);
  const arrowRef = useRef(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * (active ? 1.4 : 0.45);
    }
    if (arrowRef.current) {
      arrowRef.current.position.y = 0.88 + Math.sin(t * (active ? 4.2 : 2.1)) * 0.1;
    }
  });

  const accent = extracted ? "#22C55E" : "#38BDF8";

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 5, 4]} intensity={1.2} color="#FFFFFF" />
      <pointLight position={[-2.5, 2, 2.5]} intensity={2.0} color="#5146E5" />
      <pointLight position={[2.5, 1, 2.5]} intensity={1.8} color={accent} />

      <NeuralNetwork
        nodeCount={16}
        radius={1.55}
        particleCount={50}
        speed={active ? 0.55 : 0.18}
      />

      {/* Rotating Document Stack */}
      <FloatingPDF position={[-0.25, -0.1, -0.35]} rotation={[0.08, -0.25, 0.05]} scale={0.78} />
      <FloatingPDF position={[0.15, -0.02, 0.1]} rotation={[0.04, 0.15, -0.04]} scale={0.86} spin={active} />

      {/* Glowing Upload Arrow */}
      <group ref={arrowRef} position={[0.15, 0.88, 0.35]}>
        <mesh position={[0, 0.16, 0]}>
          <coneGeometry args={[0.16, 0.24, 16]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.6} />
        </mesh>
        <mesh position={[0, -0.04, 0]}>
          <cylinderGeometry args={[0.055, 0.055, 0.24, 14]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.4} />
        </mesh>
      </group>

      {/* Holographic Ring */}
      <mesh ref={ringRef} position={[0, -0.78, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.05, 0.024, 12, 48]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.4} />
      </mesh>
    </>
  );
}

export default function PDFUploadScene({
  active = false,
  extracted = false,
  height = 200,
}) {
  return (
    <div
      className="rounded-3 overflow-hidden mb-3"
      style={{
        background:
          "radial-gradient(circle at 50% 40%, rgba(81,70,229,0.22), rgba(23,27,45,0.96))",
        border: "1px solid rgba(99, 102, 241, 0.28)",
      }}
    >
      <CanvasWrapper
        height={height}
        camera={{ position: [0, 0.25, 4.3], fov: 44 }}
        fallbackLabel="3D PDF Processing Studio"
      >
        <UploadRig active={active} extracted={extracted} />
      </CanvasWrapper>
    </div>
  );
}
