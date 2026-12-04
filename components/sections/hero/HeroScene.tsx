"use client";

import { useRef, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

type Props = {
  /** When false the render loop is stopped completely (offscreen / hidden tab). */
  active: boolean;
  onReady?: () => void;
};

const LIME = "#A3E635";
const NAVY = "#070A12";

/* ---------- shared pointer (no React state, no re-renders) ---------- */
function usePointer() {
  const p = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      p.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      p.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  return p;
}

/* ---------- glass sphere + chrome rings ---------- */
function Orb({
  pointer,
}: {
  pointer: React.MutableRefObject<{ x: number; y: number }>;
}) {
  const root = useRef<THREE.Group>(null!);
  const sphere = useRef<THREE.Mesh>(null!);
  const ringA = useRef<THREE.Mesh>(null!);
  const ringB = useRef<THREE.Mesh>(null!);
  const { viewport } = useThree();

  const s = Math.min(viewport.width, viewport.height) * 0.55;
  const base = new THREE.Vector3(
    viewport.width * 0.27,
    viewport.height * 0.27,
    0,
  );

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const px = pointer.current.x;
    const py = pointer.current.y;

    // gentle float + soft parallax (damped, never snaps)
    root.current.position.x = THREE.MathUtils.damp(
      root.current.position.x,
      base.x + px * 0.12,
      2.5,
      dt,
    );
    root.current.position.y = THREE.MathUtils.damp(
      root.current.position.y,
      base.y + Math.sin(t * 0.7) * 0.07 - py * 0.08,
      2.5,
      dt,
    );
    root.current.rotation.y = THREE.MathUtils.damp(
      root.current.rotation.y,
      px * 0.18,
      2.5,
      dt,
    );
    root.current.rotation.x = THREE.MathUtils.damp(
      root.current.rotation.x,
      py * 0.12,
      2.5,
      dt,
    );

    sphere.current.rotation.y = t * 0.12;
    sphere.current.rotation.x = t * 0.05;
    ringA.current.rotation.z = t * 0.18;
    ringB.current.rotation.z = -t * 0.11;
  });

  return (
    <group ref={root} position={base} scale={s}>
      <mesh ref={sphere}>
        <icosahedronGeometry args={[1, 5]} />
        <meshPhysicalMaterial
          color="#0d1b17"
          metalness={0.15}
          roughness={0.04}
          clearcoat={1}
          clearcoatRoughness={0.03}
          transparent
          opacity={0.55}
          envMapIntensity={1.6}
          depthWrite={false}
        />
      </mesh>
      {/* inner core gives the glass something to refract visually */}
      <mesh scale={0.55}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial
          color={LIME}
          metalness={0.7}
          roughness={0.35}
          emissive={LIME}
          emissiveIntensity={0.12}
        />
      </mesh>

      <mesh ref={ringA} rotation={[Math.PI / 2.4, 0.2, 0]}>
        <torusGeometry args={[1.5, 0.028, 16, 160]} />
        <meshStandardMaterial
          color="#dfe7ef"
          metalness={1}
          roughness={0.14}
          envMapIntensity={1.8}
        />
      </mesh>
      <mesh ref={ringB} rotation={[Math.PI / 1.7, -0.5, 0]}>
        <torusGeometry args={[1.85, 0.016, 16, 160]} />
        <meshStandardMaterial
          color="#c8d3df"
          metalness={1}
          roughness={0.2}
          envMapIntensity={1.6}
        />
      </mesh>
    </group>
  );
}

/* ---------- floating website panel ---------- */
function BrowserPanel({
  pointer,
}: {
  pointer: React.MutableRefObject<{ x: number; y: number }>;
}) {
  const root = useRef<THREE.Group>(null!);
  const { viewport } = useThree();
  const s = Math.min(viewport.width, viewport.height) * 0.3;
  const base = new THREE.Vector3(
    -viewport.width * 0.4,
    -viewport.height * 0.08,
    0.4,
  );

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const px = pointer.current.x;
    const py = pointer.current.y;
    root.current.position.x = THREE.MathUtils.damp(
      root.current.position.x,
      base.x + px * 0.2,
      2.5,
      dt,
    );
    root.current.position.y = THREE.MathUtils.damp(
      root.current.position.y,
      base.y + Math.sin(t * 0.55 + 1.3) * 0.08 - py * 0.12,
      2.5,
      dt,
    );
    root.current.rotation.y = THREE.MathUtils.damp(
      root.current.rotation.y,
      0.42 + px * 0.12,
      2.5,
      dt,
    );
    root.current.rotation.x = THREE.MathUtils.damp(
      root.current.rotation.x,
      -0.08 - py * 0.08,
      2.5,
      dt,
    );
  });

  const z = 0.04;
  return (
    <group ref={root} position={base} scale={s}>
      <RoundedBox args={[2, 1.3, 0.06]} radius={0.06} smoothness={3}>
        <meshPhysicalMaterial
          color="#0c1424"
          metalness={0.2}
          roughness={0.12}
          clearcoat={1}
          transparent
          opacity={0.82}
          envMapIntensity={1.2}
        />
      </RoundedBox>

      {/* title bar dots */}
      {[-0.84, -0.74, -0.64].map((x, i) => (
        <mesh key={i} position={[x, 0.52, z]}>
          <circleGeometry args={[0.025, 16]} />
          <meshBasicMaterial color={i === 0 ? LIME : "#64748b"} />
        </mesh>
      ))}
      {/* address bar */}
      <mesh position={[0.1, 0.52, z]}>
        <planeGeometry args={[1.2, 0.07]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.1} />
      </mesh>

      {/* page content: headline, copy, CTA, image block */}
      <mesh position={[-0.42, 0.22, z]}>
        <planeGeometry args={[0.95, 0.12]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
      </mesh>
      <mesh position={[-0.55, 0.04, z]}>
        <planeGeometry args={[0.7, 0.12]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
      </mesh>
      <mesh position={[-0.45, -0.17, z]}>
        <planeGeometry args={[0.9, 0.04]} />
        <meshBasicMaterial color="#94a3b8" transparent opacity={0.5} />
      </mesh>
      <mesh position={[-0.5, -0.27, z]}>
        <planeGeometry args={[0.8, 0.04]} />
        <meshBasicMaterial color="#94a3b8" transparent opacity={0.5} />
      </mesh>
      <mesh position={[-0.68, -0.44, z]}>
        <planeGeometry args={[0.36, 0.11]} />
        <meshBasicMaterial color={LIME} />
      </mesh>
      <mesh position={[0.58, -0.05, z]}>
        <planeGeometry args={[0.62, 0.78]} />
        <meshBasicMaterial color={LIME} transparent opacity={0.16} />
      </mesh>
    </group>
  );
}

/* ---------- lighting (Lightformers = no network HDR download) ---------- */
function Lighting() {
  return (
    <>
      <ambientLight intensity={0.35} color="#6b86b8" />
      <directionalLight position={[3, 4, 5]} intensity={1.1} color="#ffffff" />
      <pointLight
        position={[-3, -2, 3]}
        intensity={6}
        color={LIME}
        distance={10}
      />
      <Environment resolution={256} frames={1} background={false}>
        <color attach="background" args={[NAVY]} />
        <Lightformer
          form="rect"
          intensity={3}
          position={[0, 4, 3]}
          scale={[8, 2, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="rect"
          intensity={2}
          position={[-5, 0, 2]}
          scale={[2, 6, 1]}
          color={LIME}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          position={[5, -1, 2]}
          scale={[2, 5, 1]}
          color="#6aa0ff"
        />
      </Environment>
    </>
  );
}

function Scene() {
  const pointer = usePointer();
  return (
    <>
      <Lighting />
      <Orb pointer={pointer} />
      <BrowserPanel pointer={pointer} />
    </>
  );
}

export default function HeroScene({ active, onReady }: Props) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 8], fov: 35 }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      style={{ pointerEvents: "none" }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        onReady?.();
      }}
    >
      <Scene />
    </Canvas>
  );
}
