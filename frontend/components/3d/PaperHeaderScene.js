"use client";

import CanvasWrapper from "./CanvasWrapper";
import { GraduationCapAndPencil } from "./FloatingBooks";
import AIRobot from "./AIRobot";

function PaperRig() {
  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 5, 5]} intensity={1.3} color="#FFFFFF" />
      <pointLight position={[-3, 2, 3]} intensity={1.8} color="#5146E5" />
      <pointLight position={[3, 1, 3]} intensity={1.5} color="#38BDF8" />
      <GraduationCapAndPencil position={[0, 0.05, 0]} scale={1.1} />
    </>
  );
}

export function PaperHeaderScene({ height = 170 }) {
  return (
    <CanvasWrapper
      height={height}
      camera={{ position: [0, 0.15, 3.6], fov: 42 }}
      fallbackLabel="Examination Paper Studio"
    >
      <PaperRig />
    </CanvasWrapper>
  );
}

function RobotRig() {
  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 5, 4]} intensity={1.25} color="#FFFFFF" />
      <pointLight position={[-2.5, 2, 2]} intensity={1.8} color="#5146E5" />
      <pointLight position={[2.5, 1.5, 2]} intensity={1.6} color="#38BDF8" />
      <AIRobot position={[0, -0.1, 0]} scale={1.12} />
    </>
  );
}

export function RobotMascotScene({ height = 185 }) {
  return (
    <CanvasWrapper
      height={height}
      camera={{ position: [0, 0.2, 3.5], fov: 42 }}
      fallbackLabel="QuizGen AI Assistant"
    >
      <RobotRig />
    </CanvasWrapper>
  );
}
