"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

function createFibonacciPoints(count, radius) {
  const pts = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    pts.push(
      new THREE.Vector3(
        Math.cos(theta) * r * radius,
        y * radius * 0.85,
        Math.sin(theta) * r * radius
      )
    );
  }
  return pts;
}

export default function NeuralNetwork({
  nodeCount = 26,
  radius = 1.25,
  particleCount = 70,
  speed = 0.25,
  position = [0, 0, 0],
  scale = 1,
  interactive = true,
}) {
  const groupRef = useRef(null);
  const particlesRef = useRef(null);

  const { nodes, edgeGeometry, particleGeometry } = useMemo(() => {
    const pts = createFibonacciPoints(nodeCount, radius);
    const edgeCoords = [];
    const maxDist = radius * 0.92;

    for (let i = 0; i < pts.length; i += 1) {
      for (let j = i + 1; j < pts.length; j += 1) {
        if (pts[i].distanceTo(pts[j]) <= maxDist) {
          edgeCoords.push(
            pts[i].x,
            pts[i].y,
            pts[i].z,
            pts[j].x,
            pts[j].y,
            pts[j].z
          );
        }
      }
    }

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(edgeCoords, 3)
    );

    const pCoords = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      const r = radius * (1.25 + ((i * 37) % 100) / 110);
      const phi = (i * 2.39996) % (Math.PI * 2);
      const costheta = ((i * 19) % 200) / 100 - 1;
      const sintheta = Math.sqrt(Math.max(0, 1 - costheta * costheta));
      pCoords[i * 3] = r * sintheta * Math.cos(phi);
      pCoords[i * 3 + 1] = r * costheta;
      pCoords[i * 3 + 2] = r * sintheta * Math.sin(phi);
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pCoords, 3));

    return { nodes: pts, edgeGeometry: lineGeo, particleGeometry: pGeo };
  }, [nodeCount, radius, particleCount]);

  useEffect(() => {
    return () => {
      edgeGeometry.dispose();
      particleGeometry.dispose();
    };
  }, [edgeGeometry, particleGeometry]);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * speed;
      if (interactive) {
        const targetX = state.pointer.y * 0.25;
        const targetZ = -state.pointer.x * 0.12;
        groupRef.current.rotation.x = THREE.MathUtils.lerp(
          groupRef.current.rotation.x,
          targetX,
          0.05
        );
        groupRef.current.rotation.z = THREE.MathUtils.lerp(
          groupRef.current.rotation.z,
          targetZ,
          0.05
        );
      }
    }
    if (particlesRef.current) {
      particlesRef.current.rotation.y -= delta * speed * 0.65;
    }
  });

  return (
    <group ref={groupRef} position={position} scale={scale}>
      <lineSegments geometry={edgeGeometry}>
        <lineBasicMaterial
          color="#38BDF8"
          transparent
          opacity={0.42}
        />
      </lineSegments>

      {nodes.map((pt, idx) => (
        <mesh key={idx} position={[pt.x, pt.y, pt.z]}>
          <sphereGeometry args={[idx % 3 === 0 ? 0.052 : 0.036, 12, 12]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? "#38BDF8" : "#818CF8"}
            emissive={idx % 2 === 0 ? "#38BDF8" : "#5146E5"}
            emissiveIntensity={1.4}
          />
        </mesh>
      ))}

      <points ref={particlesRef} geometry={particleGeometry}>
        <pointsMaterial
          color="#A5B4FC"
          size={0.045}
          transparent
          opacity={0.75}
          sizeAttenuation
        />
      </points>
    </group>
  );
}
