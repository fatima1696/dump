import React, { useMemo } from 'react';
import { interpolate, spring } from 'remotion';
import { VIDEO_FPS } from '../Composition';

interface DioramaSceneProps {
  frame: number;
  beatIndex: number;
}

export const DioramaScene: React.FC<DioramaSceneProps> = ({ frame, beatIndex }) => {
  const dropProgress = spring({
    frame,
    fps: VIDEO_FPS,
    config: { damping: 16, stiffness: 90 },
  });

  const orbitAngle = interpolate(frame, [0, 1560], [0.45, 2.35], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cameraRadius = 7.2 + Math.sin(frame * 0.015) * 0.8;
  const camX = Math.sin(orbitAngle) * cameraRadius;
  const camZ = Math.cos(orbitAngle) * cameraRadius;
  const camY = interpolate(beatIndex, [0, 1, 2, 3, 4], [3.2, 2.6, 3.8, 2.9, 3.4], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const sphereY = interpolate(dropProgress, [0, 1], [3.4, -0.35]);
  const pulseScale = 1 + Math.sin(frame * 0.12) * 0.06;

  const gridPositions = useMemo(() => {
    const items: Array<{ x: number; z: number; key: string }> = [];
    for (let x = -2; x <= 2; x += 1) {
      for (let z = -2; z <= 2; z += 1) {
        items.push({ x, z, key: `${x}-${z}` });
      }
    }
    return items;
  }, []);

  return (
    <>
      <color attach="background" args={['#070b14']} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[5, 8, 5]} intensity={1.6} color="#fff7ed" />
      <pointLight position={[-4, 3, -4]} intensity={1.1} color="#38bdf8" />

      <group position={[0, 0, 0]}>
        <camera
          args={[42, 1080 / 1920, 0.1, 100]}
          position={[camX, camY, camZ]}
          onUpdate={(cam) => cam.lookAt(0, 0.2, 0)}
        />

        {/* Base plinth */}
        <mesh position={[0, -1.1, 0]} receiveShadow>
          <cylinderGeometry args={[3.2, 3.5, 0.4, 36]} />
          <meshStandardMaterial color="#1e293b" metalness={0.3} roughness={0.6} />
        </mesh>

        {/* Reference blocks on stage */}
        {gridPositions.map((item) => (
          <mesh key={item.key} position={[item.x * 0.9, -0.82, item.z * 0.9]}>
            <boxGeometry args={[0.14, 0.14, 0.14]} />
            <meshStandardMaterial color="#334155" roughness={0.5} />
          </mesh>
        ))}

        {/* Hero 3D focal object driven deterministically by frame */}
        <mesh
          position={[0, sphereY, 0]}
          rotation={[frame * 0.02, frame * 0.03, 0]}
          scale={[pulseScale, pulseScale, pulseScale]}
        >
          <icosahedronGeometry args={[0.95, 2]} />
          <meshStandardMaterial color="#facc15" metalness={0.2} roughness={0.3} />
        </mesh>

        {/* Orbital ring */}
        <mesh position={[0, 0.4, 0]} rotation={[Math.PI / 2.6, frame * 0.015, 0]}>
          <torusGeometry args={[1.9, 0.05, 16, 64]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.5} />
        </mesh>
      </group>
    </>
  );
};
