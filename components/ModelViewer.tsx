"use client";

import React, { Suspense, useRef, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF, OrbitControls, Environment } from "@react-three/drei";
import * as THREE from "three";

// Safe global touch device detection
const isTouch = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);

interface ModelViewerProps {
  url: string;
  width?: string | number;
  height?: string | number;
  showScreenshotButton?: boolean;
  fadeIn?: boolean;
  autoRotate?: boolean;
  autoRotateSpeed?: number;
  enableMouseParallax?: boolean;
  enableHoverRotation?: boolean;
  enableManualZoom?: boolean;
  ambientIntensity?: number;
  keyLightIntensity?: number;
  fillLightIntensity?: number;
  environmentPreset?: "none" | "sunset" | "dawn" | "night" | "warehouse" | "forest" | "apartment" | "studio" | "city" | "park" | "lobby";
}

// Fallback high-tech wireframe mesh shown if the GLB is loading or missing
function WireframeFallback() {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.y = state.clock.getElapsedTime() * 0.4;
    meshRef.current.rotation.x = state.clock.getElapsedTime() * 0.2;
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[1.5, 16, 16]} />
      <meshBasicMaterial 
        color="#E53935" 
        wireframe 
        transparent 
        opacity={0.4} 
      />
    </mesh>
  );
}

// Internal GLB Loader component
function Model({ 
  url, 
  enableMouseParallax, 
  enableHoverRotation, 
  autoRotate, 
  autoRotateSpeed 
}: {
  url: string;
  enableMouseParallax: boolean;
  enableHoverRotation: boolean;
  autoRotate: boolean;
  autoRotateSpeed: number;
}) {
  const { scene } = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current) return;

    // Slow organic auto rotation
    if (autoRotate) {
      groupRef.current.rotation.y += autoRotateSpeed * 0.05 * state.clock.getDelta();
    }

    // Cursor parallax sway (disabled on touch devices to prevent cursor coordinate jumping)
    if (enableMouseParallax && !isTouch) {
      const targetY = state.pointer.x * 0.35;
      const targetX = -state.pointer.y * 0.3;
      groupRef.current.rotation.y += (targetY - groupRef.current.rotation.y) * 0.05;
      groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.05;
    }
  });

  // Automatically center and scale the loaded scene
  useEffect(() => {
    if (scene) {
      scene.position.set(0, 0, 0);
      const box = new THREE.Box3().setFromObject(scene);
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      const scale = 2.4 / maxDim; // Uniform scale to fit comfortably in view
      scene.scale.set(scale, scale, scale);
    }
  }, [scene]);

  return (
    <group ref={groupRef}>
      <primitive object={scene} />
    </group>
  );
}

// Error Boundary Fallback for missing models (prevents Next.js crash if GLB is not uploaded yet)
class ModelErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.warn("GLB Model failed to load, using high-tech wireframe fallback instead.", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export default function ModelViewer({
  url,
  width = "100%",
  height = "100vh",
  showScreenshotButton = false,
  fadeIn = true,
  autoRotate = true,
  autoRotateSpeed = 0.15,
  enableMouseParallax = true,
  enableHoverRotation = true,
  enableManualZoom = false,
  ambientIntensity = 0.15,
  keyLightIntensity = 0.7,
  fillLightIntensity = 0.3,
  environmentPreset = "none",
}: ModelViewerProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div
      style={{
        width,
        height,
        opacity: fadeIn ? 1 : 0.85,
        transition: "opacity 1.5s ease-in-out",
        position: "relative",
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 5], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
        style={{ width: "100%", height: "100%", background: "transparent" }}
      >
        {/* Deep tech atmospheric lighting */}
        <ambientLight intensity={ambientIntensity} />
        
        {/* Directional Key Light */}
        <directionalLight 
          position={[5, 5, 5]} 
          intensity={keyLightIntensity} 
          color="#efebe2" 
        />
        
        {/* Muted Blue/Crimson Fill Light for premium contrast */}
        <directionalLight 
          position={[-5, -2, -5]} 
          intensity={fillLightIntensity} 
          color="#E53935" 
        />

        {/* Dynamic environment reflections */}
        {environmentPreset !== "none" && (
          <Environment preset={environmentPreset} />
        )}

        <Suspense fallback={<WireframeFallback />}>
          <ModelErrorBoundary fallback={<WireframeFallback />}>
            <Model
              url={url}
              enableMouseParallax={enableMouseParallax}
              enableHoverRotation={enableHoverRotation}
              autoRotate={autoRotate}
              autoRotateSpeed={autoRotateSpeed}
            />
          </ModelErrorBoundary>
        </Suspense>

        {/* Orbit controls (restricted to avoid breaking page scroll) */}
        <OrbitControls
          enableZoom={enableManualZoom}
          enablePan={false}
          enableDamping
          dampingFactor={0.05}
          maxPolarAngle={Math.PI / 1.8}
          minPolarAngle={Math.PI / 2.5}
        />
      </Canvas>
    </div>
  );
}
