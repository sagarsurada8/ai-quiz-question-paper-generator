"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

export default function AIRobot({
  position = [0, 0, 0],
  scale = 1,
  followMouse = true,
}) {
  const rootRef = useRef(null);
  const headRef = useRef(null);
  const haloRef = useRef(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.position.y = position[1] + Math.sin(t * 2.1) * 0.11;
      const targetScale = hovered ? scale * 1.06 : scale;
      const nextS = THREE.MathUtils.lerp(rootRef.current.scale.x, targetScale, 0.08);
      rootRef.current.scale.setScalar(nextS);
    }
    if (headRef.current && followMouse) {
      const targetRotY = state.pointer.x * 0.35;
      const targetRotX = -state.pointer.y * 0.22;
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        targetRotY,
        0.07
      );
      headRef.current.rotation.x = THREE.MathUtils.lerp(
        headRef.current.rotation.x,
        targetRotX,
        0.07
      );
    }
    if (haloRef.current) {
      haloRef.current.rotation.z += delta * 0.9;
    }
  });

  return (
    <group
      ref={rootRef}
      position={position}
      scale={scale}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      {/* Head Assembly */}
      <group ref={headRef} position={[0, 0.72, 0]}>
        <RoundedBox args={[0.92, 0.68, 0.74]} radius={0.22} smoothness={4}>
          <meshStandardMaterial
            color="#F8FAFC"
            roughness={0.22}
            metalness={0.18}
          />
        </RoundedBox>

        {/* Dark Navy Visor */}
        <RoundedBox
          args={[0.74, 0.4, 0.1]}
          radius={0.1}
          smoothness={4}
          position={[0, 0.01, 0.34]}
        >
          <meshStandardMaterial
            color="#171B2D"
            roughness={0.12}
            metalness={0.5}
          />
        </RoundedBox>

        {/* Glowing Electric-Blue Eyes */}
        <mesh position={[-0.17, 0.05, 0.4]}>
          <sphereGeometry args={[0.072, 18, 18]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#38BDF8"
            emissiveIntensity={2.0}
          />
        </mesh>
        <mesh position={[0.17, 0.05, 0.4]}>
          <sphereGeometry args={[0.072, 18, 18]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#38BDF8"
            emissiveIntensity={2.0}
          />
        </mesh>

        {/* Friendly Smile Bar */}
        <mesh position={[0, -0.09, 0.4]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.08, 0.016, 10, 24, Math.PI]} />
          <meshStandardMaterial
            color="#818CF8"
            emissive="#818CF8"
            emissiveIntensity={1.6}
          />
        </mesh>

        {/* Side Ear Pods */}
        <mesh position={[-0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.12, 0.12, 0.1, 18]} />
          <meshStandardMaterial
            color="#5146E5"
            emissive="#5146E5"
            emissiveIntensity={0.6}
          />
        </mesh>
        <mesh position={[0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.12, 0.12, 0.1, 18]} />
          <meshStandardMaterial
            color="#5146E5"
            emissive="#5146E5"
            emissiveIntensity={0.6}
          />
        </mesh>

        {/* Antenna & Floating Halo */}
        <mesh position={[0, 0.42, 0]}>
          <cylinderGeometry args={[0.025, 0.035, 0.18, 12]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.54, 0]}>
          <sphereGeometry args={[0.065, 16, 16]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#38BDF8"
            emissiveIntensity={2.2}
          />
        </mesh>
        <mesh ref={haloRef} position={[0, 0.54, 0]} rotation={[Math.PI / 2.2, 0, 0]}>
          <torusGeometry args={[0.24, 0.014, 10, 36]} />
          <meshStandardMaterial
            color="#818CF8"
            emissive="#5146E5"
            emissiveIntensity={1.4}
          />
        </mesh>
      </group>

      {/* Smooth Body */}
      <group position={[0, -0.1, 0]}>
        <RoundedBox args={[0.78, 0.82, 0.58]} radius={0.22} smoothness={4}>
          <meshStandardMaterial
            color="#EEF2FF"
            roughness={0.25}
            metalness={0.15}
          />
        </RoundedBox>

        {/* Chest Core Emblem */}
        <mesh position={[0, 0.05, 0.3]}>
          <cylinderGeometry args={[0.16, 0.16, 0.04, 24]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial
            color="#5146E5"
            emissive="#5146E5"
            emissiveIntensity={1.1}
          />
        </mesh>
        <mesh position={[0, 0.05, 0.33]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#38BDF8"
            emissiveIntensity={1.8}
          />
        </mesh>

        {/* Hovering Side Arms */}
        <RoundedBox
          args={[0.18, 0.5, 0.2]}
          radius={0.08}
          position={[-0.54, 0.04, 0.04]}
          rotation={[0, 0, 0.18]}
        >
          <meshStandardMaterial color="#E2E8F0" roughness={0.25} metalness={0.2} />
        </RoundedBox>
        <RoundedBox
          args={[0.18, 0.5, 0.2]}
          radius={0.08}
          position={[0.54, 0.04, 0.04]}
          rotation={[0, 0, -0.18]}
        >
          <meshStandardMaterial color="#E2E8F0" roughness={0.25} metalness={0.2} />
        </RoundedBox>

        {/* Bottom Anti-Gravity Ring */}
        <mesh position={[0, -0.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.28, 0.032, 12, 36]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#38BDF8"
            emissiveIntensity={1.6}
          />
        </mesh>
      </group>
    </group>
  );
}
