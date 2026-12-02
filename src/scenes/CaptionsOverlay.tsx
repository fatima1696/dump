import React from 'react';

export interface CaptionBeat {
  index: number;
  startFrame: number;
  endFrame: number;
  hudBadge: string;
  caption: string;
  highlight: string;
}

interface CaptionsOverlayProps {
  frame: number;
  beats: CaptionBeat[];
}

export const CaptionsOverlay: React.FC<CaptionsOverlayProps> = ({ frame, beats }) => {
  const active = beats.find((b) => frame >= b.startFrame && frame < b.endFrame);
  if (!active) return null;

  const parts = active.caption.split(new RegExp(`(${active.highlight})`, 'i'));

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 220,
        left: 64,
        right: 64,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          backgroundColor: 'rgba(9, 13, 22, 0.92)',
          border: '2px solid rgba(255, 255, 255, 0.22)',
          borderRadius: 24,
          padding: '24px 34px',
          maxWidth: 940,
          textAlign: 'center',
          boxShadow: '0 14px 36px rgba(0, 0, 0, 0.55)',
        }}
      >
        <div
          style={{
            color: '#f8fafc',
            fontSize: 44,
            fontWeight: 800,
            lineHeight: 1.22,
            letterSpacing: -0.5,
          }}
        >
          {parts.map((part, idx) => {
            const isMatch = part.toLowerCase() === active.highlight.toLowerCase();
            return (
              <span
                key={idx}
                style={{
                  color: isMatch ? '#facc15' : '#f8fafc',
                }}
              >
                {part}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};
