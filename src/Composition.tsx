import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { DioramaScene } from './scenes/DioramaScene';
import { CaptionsOverlay } from './scenes/CaptionsOverlay';
import timingData from '../public/timing.json';

export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const VIDEO_FPS = 30;

export const ExplainerVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const currentBeat =
    timingData.beats.find((b) => frame >= b.startFrame && frame < b.endFrame) ||
    timingData.beats[timingData.beats.length - 1];

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#070b14',
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <Audio src={staticFile('narration.mp3')} />

      <ThreeCanvas
        width={width}
        height={height}
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          powerPreference: 'default',
          preserveDrawingBuffer: true,
        }}
      >
        <DioramaScene frame={frame} beatIndex={currentBeat?.index ?? 0} />
      </ThreeCanvas>

      {/* Top HUD Pill */}
      <div
        style={{
          position: 'absolute',
          top: 96,
          left: 60,
          right: 60,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.88)',
            border: '2px solid rgba(250, 204, 21, 0.75)',
            borderRadius: 999,
            padding: '12px 28px',
            color: '#facc15',
            fontWeight: 800,
            fontSize: 28,
            letterSpacing: 1.5,
            textTransform: 'uppercase',
          }}
        >
          {currentBeat?.hudBadge || 'PHYSICS EXPLAINER'}
        </div>
      </div>

      <CaptionsOverlay frame={frame} beats={timingData.beats} />
    </AbsoluteFill>
  );
};
