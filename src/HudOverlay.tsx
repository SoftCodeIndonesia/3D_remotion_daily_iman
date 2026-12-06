import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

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
  logoFile?: string;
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
 * Loads the official Daily Iman logo image and cleanly keys out pure-white background
 * into a tight-cropped transparent data URL so it looks crisp on any 3D background.
 */
const OfficialLogoWatermark: React.FC<{ logoFile: string }> = ({ logoFile }) => {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [handle] = useState(() => delayRender('Processing official Daily Iman logo'));

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, w, h);
      const d = imageData.data;

      let minX = w;
      let minY = h;
      let maxX = 0;
      let maxY = 0;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          let a = 255;
          if (r > 246 && g > 246 && b > 246) {
            a = 0;
          } else if (r > 234 && g > 234 && b > 234 && Math.abs(r - b) < 8) {
            a = Math.max(0, Math.min(255, Math.round(((246 - Math.min(r, g, b)) / 12) * 255)));
          }
          d[i + 3] = a;
          if (a > 20) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      ctx.putImageData(imageData, 0, 0);

      const pad = 8;
      const cx = Math.max(0, minX - pad);
      const cy = Math.max(0, minY - pad);
      const cw = Math.max(1, Math.min(w - cx, maxX - minX + pad * 2));
      const ch = Math.max(1, Math.min(h - cy, maxY - minY + pad * 2));

      const out = document.createElement('canvas');
      out.width = cw;
      out.height = ch;
      out.getContext('2d')!.drawImage(c, cx, cy, cw, ch, 0, 0, cw, ch);
      setDataUrl(out.toDataURL('image/png'));
      continueRender(handle);
    };
    img.onerror = () => {
      continueRender(handle);
    };
    img.src = staticFile(logoFile);
  }, [logoFile, handle]);

  if (!dataUrl) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: 28,
        right: 38,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(15, 18, 28, 0.42)',
        padding: '10px 22px',
        borderRadius: 18,
        border: '1.5px solid rgba(255, 245, 230, 0.22)',
        backdropFilter: 'blur(5px)',
        boxShadow: '0 6px 20px rgba(0,0,0,0.35)',
      }}
    >
      <img
        src={dataUrl}
        alt="Daily Iman"
        style={{
          height: 54,
          width: 'auto',
          display: 'block',
          filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.7))',
        }}
      />
    </div>
  );
};

/**
 * Auto-scaling Full HD (1920x1080) Reusable HUD Overlay with official Daily Iman logo watermark
 * and spring-animated documentary headlines & crimson punchline banners.
 */
export const HudOverlay: React.FC<HudOverlayProps> = ({
  logoFile = 'daily-iman-logo.jpg',
  cues,
}) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const uiScale = width / 1920;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        transform: `scale(${uiScale})`,
        transformOrigin: 'top left',
        width: 1920,
        height: 1080,
      }}
    >
      {/* Official Daily Iman Calligraphic Logo Watermark */}
      <OfficialLogoWatermark logoFile={logoFile} />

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
