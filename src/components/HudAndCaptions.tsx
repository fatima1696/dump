import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BeatTiming } from '../types';

interface Props {
  beat: BeatTiming;
}

function renderHighlightedText(text: string, highlights: string[]) {
  if (!highlights.length) return text;
  const escaped = highlights.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    const isHit = highlights.some((h) => h.toLowerCase() === part.toLowerCase());
    if (isHit) {
      return (
        <span key={idx} style={{ color: '#FFD43B' }}>
          {part}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export const HudAndCaptions: React.FC<Props> = ({ beat }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = frame - beat.startFrame;

  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 16, stiffness: 180, mass: 0.7 },
  });

  const opacity = interpolate(localFrame, [0, 6], [0, 1], {
    extrapolateRight: 'clamp',
  });

  const words = beat.text.split(' ');
  const mid = Math.ceil(words.length / 2);
  const needsSplit = words.length > 10;
  const halfFrame = Math.floor(beat.durationFrames * 0.52);

  const activeText = needsSplit
    ? localFrame < halfFrame
      ? words.slice(0, mid).join(' ')
      : words.slice(mid).join(' ')
    : beat.text;

  const subFrame = needsSplit && localFrame >= halfFrame ? localFrame - halfFrame : localFrame;
  const captionScale = interpolate(
    spring({ frame: subFrame, fps, config: { damping: 18, stiffness: 220 } }),
    [0, 1],
    [0.94, 1]
  );

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '115px 60px 195px 60px',
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'center', opacity }}>
        <div
          style={{
            backgroundColor: 'rgba(9, 14, 26, 0.88)',
            border: '2px solid rgba(125, 211, 252, 0.45)',
            borderRadius: 999,
            padding: '14px 34px',
            color: '#7DD3FC',
            fontSize: 28,
            fontWeight: 800,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
            transform: `translateY(${interpolate(pop, [0, 1], [-14, 0])}px)`,
          }}
        >
          {beat.hud}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div
          style={{
            backgroundColor: 'rgba(8, 12, 22, 0.9)',
            border: '2.5px solid rgba(255, 255, 255, 0.88)',
            borderRadius: 28,
            padding: '26px 38px',
            maxWidth: 940,
            textAlign: 'center',
            boxShadow: '0 18px 45px rgba(0, 0, 0, 0.7)',
            transform: `scale(${captionScale})`,
            opacity,
          }}
        >
          <div
            style={{
              color: '#FFFFFF',
              fontSize: 50,
              fontWeight: 900,
              lineHeight: 1.18,
              letterSpacing: '-0.01em',
              textTransform: 'uppercase',
              textShadow: '0 3px 10px rgba(0,0,0,0.75)',
            }}
          >
            {renderHighlightedText(activeText, beat.highlight)}
          </div>
        </div>
      </div>
    </div>
  );
};
