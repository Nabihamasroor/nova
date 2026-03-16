'use client';
import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere } from '@react-three/drei';
import * as THREE from 'three';

function Globe() {
  const globeRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (globeRef.current) {
      globeRef.current.rotation.y += delta * 0.15;
    }
  });

  return (
    // Move the sphere to the right (x: 4)
    <Sphere ref={globeRef} args={[4, 64, 64]} position={[4, 0, 0]}>
      <meshBasicMaterial 
        color="black" 
        wireframe 
        transparent 
        opacity={0.3} 
      />
    </Sphere>
  );
}

export default function Visuals() {
  return (
    <div className="w-full h-full">
      <Canvas 
        dpr={[1, 2]} 
        gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 0, 10], fov: 45 }}
      >
        <Globe />
      </Canvas>
    </div>
  );
}