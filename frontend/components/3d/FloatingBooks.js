"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";

function SingleBook({ position, rotation, coverColor, scale = 1 }) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Hardcover */}
      <RoundedBox args={[0.72, 0.14, 0.96]} radius={0.025} smoothness={2}>
        <meshStandardMaterial color={coverColor} roughness={0.4} metalness={0.12} />
      </RoundedBox>
      {/* Pages block */}
      <mesh position={[0.02, 0, 0]}>
        <boxGeometry args={[0.66, 0.1, 0.9]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.75} />
      </mesh>
      {/* Spine Accent */}
      <mesh position={[-0.34, 0, 0]}>
        <boxGeometry args={[0.05, 0.145, 0.96]} />
        <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

export function FloatingQuestionMark({ position = [0, 0, 0], scale = 1, color = "#38BDF8" }) {
  const ref = useRef(null);

  useFrame((state) => {
    if (ref.current) {
      const t = state.clock.elapsedTime;
      ref.current.position.y = position[1] + Math.sin(t * 2 + position[0]) * 0.12;
      ref.current.rotation.y = Math.sin(t * 1.1 + position[0]) * 0.45;
    }
  });

  return (
    <group ref={ref} position={position} scale={scale}>
      {/* Top Curve */}
      <mesh position={[0, 0.16, 0]} rotation={[0, 0, -0.35]}>
        <torusGeometry args={[0.13, 0.04, 12, 24, Math.PI * 1.35]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} />
      </mesh>
      {/* Stem */}
      <mesh position={[0, -0.02, 0]}>
        <cylinderGeometry args={[0.036, 0.036, 0.14, 12]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} />
      </mesh>
      {/* Dot */}
      <mesh position={[0, -0.17, 0]}>
        <sphereGeometry args={[0.045, 14, 14]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5} />
      </mesh>
    </group>
  );
}

export function GraduationCapAndPencil({ position = [0, 0, 0], scale = 1 }) {
  const groupRef = useRef(null);

  useFrame((state, delta) => {
    if (groupRef.current) {
      const t = state.clock.elapsedTime;
      groupRef.current.rotation.y += delta * 0.35;
      groupRef.current.position.y = position[1] + Math.sin(t * 1.7) * 0.08;
    }
  });

  return (
    <group ref={groupRef} position={position} scale={scale}>
      {/* Graduation Cap */}
      <group position={[0, 0.32, 0]} rotation={[0.18, 0.3, -0.1]}>
        <mesh position={[0, 0.12, 0]} rotation={[0, Math.PI / 4, 0]}>
          <boxGeometry args={[1.05, 0.06, 1.05]} />
          <meshStandardMaterial color="#171B2D" roughness={0.35} metalness={0.2} />
        </mesh>
        <mesh position={[0, -0.04, 0]}>
          <cylinderGeometry args={[0.36, 0.42, 0.28, 24]} />
          <meshStandardMaterial color="#272D4A" roughness={0.4} />
        </mesh>
        {/* Tassel */}
        <mesh position={[0.42, 0.02, 0.1]}>
          <cylinderGeometry args={[0.022, 0.035, 0.32, 10]} />
          <meshStandardMaterial color="#F59E0B" emissive="#D97706" emissiveIntensity={0.4} />
        </mesh>
      </group>

      {/* Examination Paper Sheet */}
      <group position={[-0.25, -0.35, 0.15]} rotation={[0.15, 0.25, 0.08]}>
        <RoundedBox args={[0.82, 1.06, 0.04]} radius={0.02}>
          <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
        </RoundedBox>
        <mesh position={[0, 0.32, 0.026]}>
          <boxGeometry args={[0.56, 0.08, 0.01]} />
          <meshStandardMaterial color="#5146E5" />
        </mesh>
        <mesh position={[-0.06, 0.12, 0.026]}>
          <boxGeometry args={[0.46, 0.04, 0.01]} />
          <meshStandardMaterial color="#94A3B8" />
        </mesh>
        <mesh position={[-0.02, -0.02, 0.026]}>
          <boxGeometry args={[0.54, 0.04, 0.01]} />
          <meshStandardMaterial color="#CBD5E1" />
        </mesh>
        <mesh position={[-0.08, -0.16, 0.026]}>
          <boxGeometry args={[0.4, 0.04, 0.01]} />
          <meshStandardMaterial color="#CBD5E1" />
        </mesh>
      </group>

      {/* Floating Pencil */}
      <group position={[0.58, -0.18, 0.38]} rotation={[0.25, 0.2, -0.62]}>
        <mesh>
          <cylinderGeometry args={[0.055, 0.055, 0.95, 6]} />
          <meshStandardMaterial color="#FBBF24" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.56, 0]}>
          <coneGeometry args={[0.055, 0.18, 6]} />
          <meshStandardMaterial color="#FDE68A" />
        </mesh>
        <mesh position={[0, 0.63, 0]}>
          <coneGeometry args={[0.02, 0.06, 6]} />
          <meshStandardMaterial color="#1E293B" />
        </mesh>
        <mesh position={[0, -0.52, 0]}>
          <cylinderGeometry args={[0.055, 0.055, 0.1, 12]} />
          <meshStandardMaterial color="#F472B6" />
        </mesh>
      </group>
    </group>
  );
}

export default function FloatingBooks({ position = [0, 0, 0], scale = 1 }) {
  const groupRef = useRef(null);

  useFrame((state) => {
    if (groupRef.current) {
      const t = state.clock.elapsedTime;
      groupRef.current.position.y = position[1] + Math.sin(t * 1.5) * 0.1;
      groupRef.current.rotation.y = Math.sin(t * 0.5) * 0.22;
    }
  });

  return (
    <group ref={groupRef} position={position} scale={scale}>
      <SingleBook
        position={[0, -0.18, 0]}
        rotation={[0.08, 0.25, -0.06]}
        coverColor="#5146E5"
      />
      <SingleBook
        position={[0.06, 0.01, 0.03]}
        rotation={[0.04, -0.15, 0.05]}
        coverColor="#1E293B"
      />
      <SingleBook
        position={[-0.04, 0.2, -0.02]}
        rotation={[-0.05, 0.42, 0.08]}
        coverColor="#0284C7"
      />
    </group>
  );
}
