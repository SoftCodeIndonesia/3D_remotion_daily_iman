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
  chapterBadge?: { label: string; title: string };
  locationPill?: { text: string; leftPct: number; topPct: number };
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
  WebkitTextStroke: '3.5px #0E0E0E',
  paintOrder: 'stroke fill',
  textShadow: '0 6px 16px rgba(0,0,0,0.62)',
  lineHeight: 1.06,
};

const RED_BANNER_STYLE: React.CSSProperties = {
  display: 'inline-block',
  background: 'linear-gradient(180deg, #DC2626 0%, #991B1B 100%)',
  border: '3.5px solid #121212',
  borderRadius: 14,
  padding: '8px 30px',
  boxShadow: '0 8px 22px rgba(0,0,0,0.52)',
  marginTop: 8,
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
        top: 26,
        right: 36,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(15, 18, 28, 0.45)',
        padding: '10px 20px',
        borderRadius: 16,
        border: '1.5px solid rgba(255, 245, 230, 0.24)',
        backdropFilter: 'blur(5px)',
        boxShadow: '0 6px 20px rgba(0,0,0,0.35)',
      }}
    >
      <img
        src={dataUrl}
        alt="Daily Iman"
        style={{
          height: 50,
          width: 'auto',
          display: 'block',
          filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.7))',
        }}
      />
    </div>
  );
};

/**
 * Full HD (1920x1080) Reusable HUD Overlay with Daily Iman watermark,
 * compact Setau Kita style titles, top-left Chapter Badge, and map/city Location Pills.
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
      <OfficialLogoWatermark logoFile={logoFile} />

      {cues.map((cue) => {
        if (frame < cue.startFrame || frame >= cue.endFrame) return null;
        const localFrame = frame - cue.startFrame;
        const pop = spring({
          frame: localFrame,
          fps,
          config: { damping: 14, stiffness: 220 },
        });
        const fadeOut = interpolate(
          frame,
          [cue.endFrame - 6, cue.endFrame],
          [1, 0],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
        );

        return (
          <React.Fragment key={cue.id}>
            {/* Reference Image 2 style: Top-left Chapter Badge */}
            {cue.chapterBadge && (
              <div
                style={{
                  position: 'absolute',
                  top: 32,
                  left: 40,
                  display: 'flex',
                  alignItems: 'stretch',
                  opacity: fadeOut,
                  transform: `scale(${pop})`,
                  transformOrigin: 'top left',
                  border: '3px solid #111111',
                  borderRadius: 10,
                  overflow: 'hidden',
                  boxShadow: '0 8px 20px rgba(0,0,0,0.48)',
                }}
              >
                <div
                  style={{
                    background: '#FACC15',
                    color: '#111111',
                    fontFamily: '"Montserrat", "Arial Black", sans-serif',
                    fontWeight: 900,
                    fontSize: 30,
                    padding: '10px 22px',
                    letterSpacing: '0.02em',
                  }}
                >
                  {cue.chapterBadge.label}
                </div>
                <div
                  style={{
                    background: 'rgba(17, 24, 39, 0.92)',
                    color: '#FFFFFF',
                    fontFamily: '"Montserrat", "Arial Black", sans-serif',
                    fontWeight: 800,
                    fontSize: 30,
                    padding: '10px 26px',
                    textTransform: 'uppercase',
                  }}
                >
                  {cue.chapterBadge.title}
                </div>
              </div>
            )}

            {/* Reference Image 1 style: Sleek Location Pill with Pointer */}
            {cue.locationPill && (
              <div
                style={{
                  position: 'absolute',
                  left: `${cue.locationPill.leftPct}%`,
                  top: `${cue.locationPill.topPct}%`,
                  transform: `translate(-50%, -100%) scale(${pop})`,
                  opacity: fadeOut,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    background: 'rgba(15, 23, 42, 0.88)',
                    border: '3px solid #F8FAFC',
                    borderRadius: 28,
                    padding: '10px 30px',
                    color: '#FFFFFF',
                    fontFamily: '"Montserrat", "Arial Black", sans-serif',
                    fontWeight: 900,
                    fontSize: 34,
                    letterSpacing: '0.03em',
                    boxShadow: '0 10px 24px rgba(0,0,0,0.55)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {cue.locationPill.text}
                </div>
                <div
                  style={{
                    width: 0,
                    height: 0,
                    borderLeft: '14px solid transparent',
                    borderRight: '14px solid transparent',
                    borderTop: '16px solid #F8FAFC',
                    marginTop: -1,
                  }}
                />
              </div>
            )}

            {/* Reference Image 3 style: Compact Center Headline & Crimson Pill */}
            {(cue.topText || cue.redBanner) && (
              <div
                style={{
                  position: 'absolute',
                  top: cue.topPx ?? 28,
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
                      gap: 18,
                    }}
                  >
                    <span style={{ ...TITLE_STYLE, fontSize: 68 }}>{cue.topText}</span>
                    {cue.checkBadge && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 64,
                          height: 64,
                          borderRadius: 14,
                          background: '#22C55E',
                          border: '4px solid #0E0E0E',
                          boxShadow: '0 6px 16px rgba(0,0,0,0.45)',
                          color: '#FFFFFF',
                          fontSize: 42,
                          fontWeight: 900,
                        }}
                      >
                        ✓
                      </span>
                    )}
                  </div>
                )}

                {cue.redBanner && (
                  <div style={{ ...RED_BANNER_STYLE, transform: 'rotate(-1.0deg)' }}>
                    <span
                      style={{
                        ...TITLE_STYLE,
                        fontSize: 62,
                        WebkitTextStroke: '3px #0E0E0E',
                      }}
                    >
                      {cue.redBanner}
                    </span>
                  </div>
                )}
              </div>
            )}
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
