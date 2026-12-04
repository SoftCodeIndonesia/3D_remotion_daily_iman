import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export interface HudCue {
  id: string;
  startFrame: number;
  endFrame: number;
  topText?: string;
  redBanner?: string;
  checkBadge?: boolean;
  topPx?: number;
}

export interface HudOverlayProps {
  channelName?: string;
  channelMonogram?: string;
  channelSubtitle?: string;
  cues: HudCue[];
}

const TITLE_STYLE: React.CSSProperties = {
  fontFamily: '"Montserrat", "Poppins", "Arial Black", "Impact", sans-serif',
  fontWeight: 900,
  textTransform: 'uppercase',
  letterSpacing: '-0.02em',
  color: '#FFFFFF',
  WebkitTextStroke: '4px #0E0E0E',
  paintOrder: 'stroke fill',
  textShadow: '0 8px 20px rgba(0,0,0,0.65)',
  lineHeight: 1.08,
};

const RED_BANNER_STYLE: React.CSSProperties = {
  display: 'inline-block',
  background: 'linear-gradient(180deg, #D92626 0%, #991616 100%)',
  border: '4px solid #121212',
  borderRadius: 16,
  padding: '10px 38px',
  boxShadow: '0 10px 28px rgba(0,0,0,0.58)',
  marginTop: 10,
};

/**
 * Full HD (1920x1080) Reusable HUD Overlay with Daily Iman top-right watermark
 * and spring-animated documentary headlines & crimson punchline banners.
 */
export const HudOverlay: React.FC<HudOverlayProps> = ({
  channelName = 'DAILY IMAN',
  channelMonogram = 'DI',
  channelSubtitle = 'Daily Iman',
  cues,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* Persistent Top-Right Daily Iman Channel Watermark */}
      <div
        style={{
          position: 'absolute',
          top: 34,
          right: 42,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          background: 'rgba(15, 20, 34, 0.56)',
          padding: '8px 20px 8px 10px',
          borderRadius: 999,
          border: '2px solid rgba(255,255,255,0.24)',
          backdropFilter: 'blur(6px)',
          boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
        }}
      >
        <div
          style={{
            width: 46,
            height: 46,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #E11D48 0%, #991B1B 100%)',
            border: '2.5px solid #FACC15',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            fontFamily: '"Montserrat", "Arial Black", sans-serif',
            fontWeight: 900,
            fontSize: 19,
            letterSpacing: '-0.03em',
          }}
        >
          {channelMonogram}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span
            style={{
              color: '#FFFFFF',
              fontFamily: '"Montserrat", "Arial Black", sans-serif',
              fontWeight: 900,
              fontSize: 20,
              letterSpacing: '0.04em',
              lineHeight: 1.1,
            }}
          >
            {channelName}
          </span>
          <span
            style={{
              color: '#E2E8F0',
              fontFamily: 'system-ui, sans-serif',
              fontWeight: 600,
              fontSize: 14,
              lineHeight: 1.25,
            }}
          >
            ▶ {channelSubtitle}
          </span>
        </div>
      </div>

      {/* Dynamic Shot-Synced Headlines & Crimson Punchline Banners */}
      {cues.map((cue) => {
        if (frame < cue.startFrame || frame >= cue.endFrame) return null;
        const localFrame = frame - cue.startFrame;
        const pop = spring({
          frame: localFrame,
          fps,
          config: { damping: 13, stiffness: 230 },
        });
        const fadeOut = interpolate(
          frame,
          [cue.endFrame - 6, cue.endFrame],
          [1, 0],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
        );

        return (
          <div
            key={cue.id}
            style={{
              position: 'absolute',
              top: cue.topPx ?? 108,
              left: 0,
              right: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              opacity: fadeOut,
              transform: `scale(${pop})`,
            }}
          >
            {cue.topText && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                }}
              >
                <span style={{ ...TITLE_STYLE, fontSize: 92 }}>{cue.topText}</span>
                {cue.checkBadge && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 84,
                      height: 84,
                      borderRadius: 16,
                      background: '#22C55E',
                      border: '5px solid #0E0E0E',
                      boxShadow: '0 8px 20px rgba(0,0,0,0.48)',
                      color: '#FFFFFF',
                      fontSize: 56,
                      fontWeight: 900,
                    }}
                  >
                    ✓
                  </span>
                )}
              </div>
            )}

            {cue.redBanner && (
              <div style={{ ...RED_BANNER_STYLE, transform: 'rotate(-1.1deg)' }}>
                <span
                  style={{
                    ...TITLE_STYLE,
                    fontSize: 88,
                    WebkitTextStroke: '3.5px #0E0E0E',
                  }}
                >
                  {cue.redBanner}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
