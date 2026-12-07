"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import NeuralNetwork from "./NeuralNetwork";

export default function AIBrain({
  position = [0, 0, 0],
  scale = 1,
  intensity = 1,
}) {
  const outerRef = useRef(null);
  const ring1Ref = useRef(null);
  const ring2Ref = useRef(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (outerRef.current) {
      outerRef.current.rotation.y += delta * 0.22 * intensity;
      outerRef.current.position.y = Math.sin(t * 1.4) * 0.06;
      const pulse = 1 + Math.sin(t * 2.2) * 0.025;
      outerRef.current.scale.setScalar(pulse);
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.55 * intensity;
      ring1Ref.current.rotation.x = Math.PI / 3 + Math.sin(t * 0.6) * 0.1;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= delta * 0.42 * intensity;
      ring2Ref.current.rotation.y = Math.PI / 4 + Math.cos(t * 0.5) * 0.12;
    }
  });

  return (
    <group position={position} scale={scale}>
      <NeuralNetwork
        nodeCount={30}
        radius={1.08}
        particleCount={80}
        speed={0.28 * intensity}
      />

      <group ref={outerRef}>
        {/* Left & Right Cerebral Lobes */}
        <mesh position={[-0.24, 0.04, 0]} scale={[0.88, 0.96, 1.12]}>
          <icosahedronGeometry args={[0.78, 2]} />
          <meshStandardMaterial
            color="#5146E5"
            emissive="#5146E5"
            emissiveIntensity={0.45 * intensity}
            wireframe
            transparent
            opacity={0.34}
          />
        </mesh>
        <mesh position={[0.24, 0.04, 0]} scale={[0.88, 0.96, 1.12]}>
          <icosahedronGeometry args={[0.78, 2]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#38BDF8"
            emissiveIntensity={0.45 * intensity}
            wireframe
            transparent
            opacity={0.34}
          />
        </mesh>

        {/* Glowing Inner Core */}
        <mesh>
          <sphereGeometry args={[0.42, 24, 24]} />
          <meshStandardMaterial
            color="#6366F1"
            emissive="#38BDF8"
            emissiveIntensity={0.85 * intensity}
            transparent
            opacity={0.35}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Holographic Energy Rings */}
      <mesh ref={ring1Ref} rotation={[Math.PI / 3, 0.2, 0]}>
        <torusGeometry args={[1.45, 0.018, 12, 72]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#38BDF8"
          emissiveIntensity={1.2}
          transparent
          opacity={0.75}
        />
      </mesh>
      <mesh ref={ring2Ref} rotation={[-Math.PI / 3.5, -0.3, 0]}>
        <torusGeometry args={[1.65, 0.014, 12, 72]} />
        <meshStandardMaterial
          color="#818CF8"
          emissive="#5146E5"
          emissiveIntensity={1.1}
          transparent
          opacity={0.65}
        />
      </mesh>
    </group>
  );
}
