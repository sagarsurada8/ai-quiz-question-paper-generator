"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import CanvasWrapper from "./CanvasWrapper";
import AIRobot from "./AIRobot";
import AIBrain from "./AIBrain";
import FloatingBooks, { FloatingQuestionMark } from "./FloatingBooks";
import FloatingPDF from "./FloatingPDF";

function HeroRig() {
  const rigRef = useRef(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // Smooth camera parallax + subtle drift
    state.camera.position.x = THREE.MathUtils.lerp(
      state.camera.position.x,
      state.pointer.x * 0.48,
      0.04
    );
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      0.35 + state.pointer.y * 0.3,
      0.04
    );
    state.camera.lookAt(0, 0.1, 0);

    if (rigRef.current) {
      rigRef.current.rotation.y = Math.sin(t * 0.25) * 0.08;
    }
  });

  return (
    <>
      <ambientLight intensity={0.65} />
      <directionalLight position={[4, 6, 5]} intensity={1.3} color="#FFFFFF" />
      <pointLight position={[-3.5, 2.5, 3]} intensity={2.2} color="#5146E5" />
      <pointLight position={[3.5, 1.5, 2.5]} intensity={2.0} color="#38BDF8" />

      <group ref={rigRef}>
        {/* Central Holographic AI Brain */}
        <AIBrain position={[1.45, 0.55, -0.7]} scale={0.68} intensity={0.95} />

        {/* Original QuizGen AI Robot Mascot */}
        <AIRobot position={[-0.25, -0.1, 0.55]} scale={1.08} />

        {/* Floating Educational Textbooks */}
        <FloatingBooks position={[-1.95, -0.65, -0.25]} scale={0.88} />

        {/* Floating PDF Document */}
        <FloatingPDF
          position={[1.75, -0.75, 0.45]}
          rotation={[0.1, -0.4, 0.08]}
          scale={0.78}
        />

        {/* Floating Question Marks */}
        <FloatingQuestionMark position={[-1.65, 1.15, 0.2]} scale={0.9} color="#38BDF8" />
        <FloatingQuestionMark position={[0.55, 1.55, -0.4]} scale={0.72} color="#A5B4FC" />
      </group>
    </>
  );
}

export default function HeroScene({ height = 390 }) {
  return (
    <CanvasWrapper
      height={height}
      camera={{ position: [0, 0.35, 6.1], fov: 44 }}
      fallbackLabel="QuizGen AI Interactive 3D Studio"
    >
      <HeroRig />
    </CanvasWrapper>
  );
}
