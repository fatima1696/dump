import React, { useEffect, useMemo, useRef } from 'react';
import {
  AbsoluteFill,
  Audio,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BeatTiming, ScriptManifest } from './types';
import { HudAndCaptions } from './components/HudAndCaptions';

interface Props {
  manifest: ScriptManifest;
}

const StockbridgeWeightArm: React.FC<{
  side: -1 | 1;
  cableY: number;
  damperPhase: number;
  flexHeat: number;
  isRigid: boolean;
}> = ({ side, damperPhase, flexHeat, isRigid }) => {
  const armLength = side === -1 ? 1.55 : 1.25;
  const largeMassScale = side === -1 ? 1.15 : 0.92;
  const smallMassScale = side === -1 ? 0.88 : 0.72;

  const swingAngle = isRigid
    ? 0
    : Math.sin(damperPhase + (side === -1 ? 0 : 0.45)) * 0.46;

  const messengerColor = useMemo(() => {
    const base = new THREE.Color('#94a3b8');
    const hot = new THREE.Color('#ff5a1f');
    return base.lerp(hot, Math.min(1, Math.max(0, flexHeat)));
  }, [flexHeat]);

  return (
    <group position={[0, -0.32, 0]}>
      <group rotation={[0, 0, side * swingAngle]}>
        <mesh
          position={[(side * armLength) / 2, -0.14, 0]}
          rotation={[0, 0, side * 0.14]}
          castShadow
        >
          <cylinderGeometry args={[0.036, 0.036, armLength, 16]} />
          <meshStandardMaterial
            color={messengerColor}
            emissive={messengerColor}
            emissiveIntensity={flexHeat * 1.6}
            metalness={0.78}
            roughness={0.25}
          />
        </mesh>

        <group position={[side * armLength, -0.22, 0]} rotation={[0, 0, Math.PI / 2]}>
          <mesh position={[0, side * 0.16, 0]} scale={[largeMassScale, 1, largeMassScale]} castShadow>
            <cylinderGeometry args={[0.26, 0.26, 0.44, 28]} />
            <meshStandardMaterial color="#334155" metalness={0.82} roughness={0.28} />
          </mesh>
          <mesh position={[0, -side * 0.16, 0]} scale={[smallMassScale, 1, smallMassScale]} castShadow>
            <cylinderGeometry args={[0.22, 0.22, 0.34, 28]} />
            <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.24} />
          </mesh>
          <mesh position={[0, side * 0.39, 0]} scale={[largeMassScale * 0.92, 1, largeMassScale * 0.92]}>
            <cylinderGeometry args={[0.26, 0.26, 0.05, 28]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

const Scene3DContent: React.FC<{ beat: BeatTiming }> = ({ beat }) => {
  const frame = useCurrentFrame();
  const { camera } = useThree();
  const localFrame = frame - beat.startFrame;
  const progress = Math.min(1, Math.max(0, localFrame / Math.max(1, beat.durationFrames)));

  const fastOsc = frame * 0.46;
  const isDamped =
    beat.id === 'out_of_phase' || beat.id === 'heat_dissipation' || beat.scene === 'outro_line';
  const dampingEnvelope = isDamped
    ? interpolate(localFrame, [0, 55], [1, 0.14], { extrapolateRight: 'clamp' })
    : 1;

  const cableAmp =
    beat.scene === 'vortex_shedding' ||
    beat.scene === 'strand_fatigue' ||
    beat.scene === 'rigid_vs_stockbridge' ||
    beat.scene === 'damping_cutaway'
      ? 0.24 * dampingEnvelope
      : 0.05;

  const cableY = Math.sin(fastOsc) * cableAmp;
  const camTarget = useMemo(() => new THREE.Vector3(0, -0.25, 0), []);

  useEffect(() => {
    if (!camera) return;
    if (beat.scene === 'hero_line') {
      const angle = interpolate(progress, [0, 1], [-0.45, 0.45]);
      const dist = interpolate(progress, [0, 1], [6.8, 4.7]);
      camera.position.set(
        Math.sin(angle) * dist,
        0.55 + Math.cos(progress * Math.PI) * 0.35,
        Math.cos(angle) * dist
      );
      camTarget.set(0, -0.25, 0);
      camera.lookAt(camTarget);
    } else if (beat.scene === 'vortex_shedding') {
      const x = interpolate(progress, [0, 1], [-1.6, 1.4]);
      const y = interpolate(progress, [0, 1], [1.1, 0.2]);
      const z = interpolate(progress, [0, 1], [6.2, 5.1]);
      camera.position.set(x, y, z);
      camTarget.set(0.6, 0.05, 0);
      camera.lookAt(camTarget);
    } else if (beat.scene === 'strand_fatigue') {
      const z = interpolate(progress, [0, 1], [5.2, 2.7]);
      const x = interpolate(progress, [0, 1], [-0.8, -2.3]);
      camera.position.set(x, 0.45, z);
      camTarget.set(-2.8, cableY, 0);
      camera.lookAt(camTarget);
    } else if (beat.scene === 'rigid_vs_stockbridge') {
      const arc = interpolate(progress, [0, 1], [-0.35, 0.35]);
      camera.position.set(Math.sin(arc) * 6.2, 0.65, Math.cos(arc) * 6.2);
      camTarget.set(0, -0.2, 0);
      camera.lookAt(camTarget);
    } else if (beat.scene === 'damping_cutaway') {
      const x = interpolate(progress, [0, 1], [1.4, -1.4]);
      const z = interpolate(progress, [0, 1], [4.4, 3.2]);
      camera.position.set(x, -0.35, z);
      camTarget.set(0, -0.45, 0);
      camera.lookAt(camTarget);
    } else {
      const sweep = interpolate(progress, [0, 1], [0.5, -0.5]);
      const zoomOut = interpolate(progress, [0, 1], [4.5, 6.4]);
      camera.position.set(Math.sin(sweep) * zoomOut, 0.5, Math.cos(sweep) * zoomOut);
      camTarget.set(0, -0.2, 0);
      camera.lookAt(camTarget);
    }
  }, [beat.scene, cableY, camTarget, camera, progress]);

  const flexHeat =
    beat.id === 'heat_dissipation'
      ? interpolate(localFrame, [0, 45], [0.15, 1], { extrapolateRight: 'clamp' })
      : beat.id === 'out_of_phase'
      ? 0.35
      : 0;

  const vortices = useMemo(() => Array.from({ length: 16 }, (_, i) => i), []);
  const strandOffsets = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const a = (i * Math.PI) / 3;
        return [Math.sin(a) * 0.06, Math.cos(a) * 0.06] as [number, number];
      }),
    []
  );

  const wavePoints = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = -24; i <= 24; i++) {
      const x = i * 0.38;
      const standing = Math.sin(x * 1.4 - fastOsc) * cableAmp * 0.75;
      pts.push(new THREE.Vector3(x, standing, 0));
    }
    return new THREE.CatmullRomCurve3(pts);
  }, [cableAmp, fastOsc]);

  const showDamper =
    beat.scene === 'hero_line' ||
    beat.scene === 'outro_line' ||
    beat.scene === 'damping_cutaway' ||
    (beat.scene === 'rigid_vs_stockbridge' && beat.id === 'stockbridge_invent');

  return (
    <>
      <color attach="background" args={['#070e1c']} />
      <fog attach="fog" args={['#070e1c', 7, 22]} />

      <ambientLight intensity={0.55} />
      <directionalLight position={[5, 8, 6]} intensity={2.1} color="#ffffff" castShadow />
      <directionalLight position={[-6, -3, -4]} intensity={0.85} color="#38bdf8" />
      <pointLight position={[0, -0.5, 2.5]} intensity={flexHeat * 3.2} color="#ff5a1f" />

      <gridHelper args={[24, 24, '#1e3a5f', '#0f1d33']} position={[0, -2.4, 0]} />

      <group position={[0, cableY, 0]}>
        {strandOffsets.map(([sy, sz], idx) => {
          const isCracked = beat.scene === 'strand_fatigue' && idx < 2;
          return (
            <mesh key={idx} position={[0, sy, sz]}>
              <tubeGeometry args={[wavePoints, 48, 0.036, 10, false]} />
              <meshStandardMaterial
                color={isCracked ? '#ef4444' : '#e2e8f0'}
                emissive={isCracked ? '#dc2626' : '#000000'}
                emissiveIntensity={isCracked ? 0.65 + 0.35 * Math.sin(frame * 0.5) : 0}
                metalness={0.86}
                roughness={0.22}
              />
            </mesh>
          );
        })}

        {beat.scene === 'strand_fatigue' && (
          <group position={[-3.1, 0, 0]}>
            <mesh position={[0, 1.4, 0]}>
              <boxGeometry args={[0.26, 2.8, 0.26]} />
              <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.35} />
            </mesh>
            <mesh position={[0, 1.4, 0.45]} rotation={[0.35, 0, 0]}>
              <boxGeometry args={[0.12, 2.9, 0.12]} />
              <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.48, 0.34, 0.36]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
            </mesh>
            <mesh position={[0.38, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.2, 0.032, 16, 32]} />
              <meshBasicMaterial color="#ff4d4d" />
            </mesh>
          </group>
        )}

        {beat.scene === 'vortex_shedding' &&
          vortices.map((i) => {
            const cycle = (frame * 0.048 + i * 0.2) % 1;
            const vx = interpolate(cycle, [0, 1], [-1.2, 3.9]);
            const side = i % 2 === 0 ? 1 : -1;
            const vy = side * (0.35 + cycle * 0.85);
            const vz = Math.sin(i * 1.3 + frame * 0.08) * 0.45;
            const scale = interpolate(cycle, [0, 0.25, 1], [0.25, 1.05, 0.35]);
            return (
              <mesh
                key={i}
                position={[vx, vy, vz]}
                rotation={[Math.PI / 2, side * frame * 0.16, 0]}
                scale={[scale, scale, scale]}
              >
                <torusGeometry args={[0.24, 0.026, 14, 28]} />
                <meshStandardMaterial
                  color={side > 0 ? '#38bdf8' : '#fbbf24'}
                  emissive={side > 0 ? '#0284c7' : '#d97706'}
                  emissiveIntensity={0.7}
                  transparent
                  opacity={1 - cycle * 0.72}
                />
              </mesh>
            );
          })}

        {beat.scene === 'rigid_vs_stockbridge' && beat.id === 'rigid_fail' && (
          <group position={[0, -0.24, 0]}>
            <mesh position={[0, 0.24, 0]}>
              <boxGeometry args={[0.36, 0.26, 0.32]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.25, 0.25, 0.52, 24]} />
              <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
            </mesh>
          </group>
        )}

        {showDamper && (
          <group position={[0, 0, 0]}>
            <mesh position={[0, 0, 0]} castShadow>
              <boxGeometry args={[0.36, 0.32, 0.32]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.88} roughness={0.22} />
            </mesh>
            <mesh position={[0, -0.2, 0]}>
              <cylinderGeometry args={[0.06, 0.06, 0.18, 16]} />
              <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
            </mesh>

            <StockbridgeWeightArm
              side={-1}
              cableY={cableY}
              damperPhase={fastOsc + Math.PI * 0.92}
              flexHeat={flexHeat}
              isRigid={false}
            />
            <StockbridgeWeightArm
              side={1}
              cableY={cableY}
              damperPhase={fastOsc + Math.PI * 0.92}
              flexHeat={flexHeat}
              isRigid={false}
            />
          </group>
        )}
      </group>
    </>
  );
};

export const ExplainerComposition: React.FC<Props> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const currentBeat =
    manifest.beats.find((b) => frame >= b.startFrame && frame < b.endFrame) ||
    manifest.beats[manifest.beats.length - 1];

  return (
    <AbsoluteFill ref={containerRef} style={{ backgroundColor: '#070e1c' }}>
      <Audio src={staticFile('narration.mp3')} />
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ fov: 44, position: [0, 0.55, 6.2], near: 0.1, far: 100 }}
        gl={{
          antialias: true,
          powerPreference: 'default',
          preserveDrawingBuffer: true,
        }}
      >
        <Scene3DContent beat={currentBeat} />
      </Canvas>
      <HudAndCaptions beat={currentBeat} />
    </AbsoluteFill>
  );
};
