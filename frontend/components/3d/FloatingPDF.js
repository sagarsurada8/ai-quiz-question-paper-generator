"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

export default function FloatingPDF({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  spin = false,
}) {
  const groupRef = useRef(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.position.y = position[1] + Math.sin(t * 1.8 + position[0]) * 0.09;
    if (spin) {
      groupRef.current.rotation.y += delta * 0.45;
    } else {
      groupRef.current.rotation.y =
        rotation[1] + Math.sin(t * 0.9) * 0.14;
    }
    const target = hovered ? scale * 1.08 : scale;
    const nextS = THREE.MathUtils.lerp(groupRef.current.scale.x, target, 0.1);
    groupRef.current.scale.setScalar(nextS);
  });

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={rotation}
      scale={scale}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      {/* Document Card */}
      <RoundedBox args={[0.92, 1.22, 0.05]} radius={0.04} smoothness={4}>
        <meshStandardMaterial
          color="#FFFFFF"
          roughness={0.28}
          metalness={0.08}
        />
      </RoundedBox>

      {/* Top Crimson/Indigo PDF Header Strip */}
      <mesh position={[0, 0.44, 0.032]}>
        <boxGeometry args={[0.74, 0.16, 0.014]} />
        <meshStandardMaterial
          color="#EF4444"
          emissive="#DC2626"
          emissiveIntensity={0.35}
        />
      </mesh>

      {/* Content Line Bars */}
      <mesh position={[-0.04, 0.18, 0.032]}>
        <boxGeometry args={[0.66, 0.055, 0.012]} />
        <meshStandardMaterial color="#5146E5" />
      </mesh>
      <mesh position={[0, 0.04, 0.032]}>
        <boxGeometry args={[0.72, 0.042, 0.012]} />
        <meshStandardMaterial color="#94A3B8" />
      </mesh>
      <mesh position={[-0.08, -0.09, 0.032]}>
        <boxGeometry args={[0.56, 0.042, 0.012]} />
        <meshStandardMaterial color="#CBD5E1" />
      </mesh>
      <mesh position={[0, -0.22, 0.032]}>
        <boxGeometry args={[0.72, 0.042, 0.012]} />
        <meshStandardMaterial color="#CBD5E1" />
      </mesh>
      <mesh position={[-0.12, -0.35, 0.032]}>
        <boxGeometry args={[0.48, 0.042, 0.012]} />
        <meshStandardMaterial color="#CBD5E1" />
      </mesh>
    </group>
  );
}
