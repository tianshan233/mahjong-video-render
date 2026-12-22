import React, { useMemo } from 'react';
import { AbsoluteFill } from 'remotion';
import { clamp01, smoothstep } from '../math';
import { ACTS, PALETTE } from '../timeline';

export interface CinematicOverlayProps {
  frame: number;
  fps: number;
  t: number;
  audio: { rms: number; sub: number; hi: number };
}

export const CinematicOverlay: React.FC<CinematicOverlayProps> = ({
  frame,
  fps,
  t,
  audio,
}) => {
  // Determine current act
  const { currentAct, localT, progress } = useMemo(() => {
    let act = 0;
    let local = t;
    let actStart = 0;

    for (let i = 0; i < ACTS.length; i++) {
      const actEnd = actStart + ACTS[i].duration;
      if (t >= actStart && t < actEnd) {
        act = i;
        local = t - actStart;
        break;
      }
      actStart = actEnd;
    }

    const prog = local / ACTS[act].duration;
    return { currentAct: act, localT: local, progress: prog };
  }, [t]);

  const actInfo = ACTS[currentAct];

  // Format timecode
  const formatTimecode = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const frames = Math.floor((seconds % 1) * fps);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}:${frames.toString().padStart(2, '0')}`;
  };

  // Title appearance timing
  const titleStartT = 1.5;
  const titleEndT = 6.0;
  const titleAlpha = smoothstep(titleStartT, titleStartT + 0.8, localT) * smoothstep(titleEndT, titleEndT - 0.8, localT);

  // Data plaques
  const renderDataPlaque = () => {
    if (currentAct === 1 && localT >= 7.0 && localT <= 12.7) {
      const alpha = smoothstep(7.0, 7.5, localT) * smoothstep(12.7, 12.2, localT);
      return (
        <div
          style={{
            position: 'absolute',
            right: 80,
            bottom: 120,
            background: 'rgba(7,9,14,0.72)',
            border: '1px solid rgba(255,255,255,0.12)',
            padding: '6px 12px',
            fontFamily: "'Roboto Mono', 'Consolas', monospace",
            fontSize: 14,
            color: PALETTE.skyBlue,
            opacity: alpha,
            letterSpacing: '0.5px',
          }}
        >
          TENSOR [1012 × 34] · CONV1D RESNET · MASK [46] → -1e4
        </div>
      );
    }

    if (currentAct === 2 && localT >= 1.0 && localT <= 11.8) {
      const alpha = smoothstep(1.0, 1.5, localT) * smoothstep(11.8, 11.3, localT);
      return (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 165, whiteSpace:'nowrap',
            transform: 'translateX(-50%)',
            fontFamily: "'Roboto Mono', 'Consolas', monospace",
            fontSize: 19,
            opacity: alpha,
            letterSpacing: '0.8px',
            background: 'rgba(7,9,14,0.72)',
            border: '1px solid rgba(255,255,255,0.12)',
            padding: '8px 16px',
            display: 'flex',
            gap: 20,
          }}
        >
          <span style={{ color: PALETTE.emeraldGreen }}>80% (+10)</span>
          <span style={{ color: '#888' }}>/</span>
          <span style={{ color: PALETTE.riskRed }}>20% (-100)</span>
          <span style={{ color: PALETTE.skyWarmGold, marginLeft: 20 }}>⇒ E[Q(5m)] = -12</span>
          <span style={{ color: '#888' }}>&lt;</span>
          <span style={{ color: PALETTE.skyWarmGold }}>Q(東) = 0</span>
        </div>
      );
    }

    if (currentAct === 3 && localT >= 1.0 && localT <= 14.0) {
      const alpha = smoothstep(1.0, 1.5, localT) * smoothstep(14.0, 13.5, localT);
      return (
        <div
          style={{
            position: 'absolute',
            right: 80,
            bottom: 120, background:'linear-gradient(90deg,rgba(7,9,14,0.72),#07090e)', border:'1px solid rgba(255,255,255,0.12)', padding:'8px 16px',
            fontFamily: "'Roboto Mono', 'Consolas', monospace",
            fontSize: 13,
            color: PALETTE.skyBlue,
            opacity: alpha,
            letterSpacing: '0.5px',
            lineHeight: 1.6,
          }}
        >
          <div>AKASHA v3 BeliefNet</div>
          <div>51×34 · 6.8 MB</div>
          <div>shanten / waits / furiten</div>
        </div>
      );
    }

    if (currentAct === 4 && localT >= 2.5 && localT <= 10.3) {
      const alpha = smoothstep(2.5, 3.0, localT) * smoothstep(10.3, 9.8, localT);
      const eloValue = Math.floor(1850 + (1917 - 1850) * clamp01((localT - 2.5) / 2.0));
      
      return (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 125,
            transform: 'translateX(-50%)',
            textAlign: 'center',
            opacity: alpha,
            background: 'rgba(7,9,14,0.72)',
            border: '1px solid rgba(255,255,255,0.12)',
            padding: '8px 16px',
          }}
        >
          <div
            style={{
              fontFamily: "'Roboto Mono', 'Consolas', monospace",
              fontSize: 48,
              fontWeight: 700,
              color: PALETTE.goldBright,
              fontVariantNumeric: 'tabular-nums',
              marginBottom: 12,
            }}
          >
            {eloValue} Elo
          </div>
          <div
            style={{
              fontFamily: "'Roboto Mono', 'Consolas', monospace",
              fontSize: 14,
              color: PALETTE.skyBlue,
              letterSpacing: '0.6px',
            }}
          >
            3-Seed King · FP16 Top-1 100.0% · Δ 9.07e-5
          </div>
        </div>
      );
    }

    if (currentAct === 5 && progress >= .45) {
      const alpha = smoothstep(.49,.62,progress);
      
      return (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '73%', whiteSpace: 'nowrap',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
            opacity: alpha,
          }}
        >
          <div
            style={{
              fontFamily: "'Noto Sans SC', 'Microsoft YaHei', sans-serif",
              fontSize: 56,
              fontWeight: 900,
              color: '#F8FAFC',
              textShadow: '0 3px 14px rgba(0,0,0,0.85)',
              marginBottom: 20,
              letterSpacing: '2px',
            }}
          >
            MahjongCopilot-NG
          </div>
          <div
            style={{
              fontFamily: "'Roboto', sans-serif",
              fontSize: 18,
              color: 'rgba(248,250,252,0.82)',
              marginBottom: 8,
              letterSpacing: '1px',
            }}
          >
            Rust Native Core · Win DirectML / macOS ARM64 / Android
          </div>
          <div
            style={{
              fontFamily: "'Roboto Mono', 'Consolas', monospace",
              fontSize: 13,
              color: 'rgba(248,250,252,0.72)',
              letterSpacing: '0.5px',
            }}
          >
            v1.0 M2 · AGPL-3.0
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {currentAct===5 && <>
        <div style={{position:'absolute',inset:'55% 0 0',background:'linear-gradient(transparent,#07090e 18%)',opacity:smoothstep(.42,.58,progress)}}/>
        {[0,1,2,3].map(i=><div key={i} style={{position:'absolute',top:'24%',height:'30%',left:(50+(i-1.5)*13.19-6.32)+'%',width:'12.64%',border:'1px solid #59D7FF88',boxShadow:'0 0 14px #38bdf820',opacity:smoothstep(.45,.63,progress)}}/>)}
      </>}
      {/* Letterbox bars */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 56,
          background: '#000',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 56,
          background: '#000',
          borderTop: '1px solid rgba(255,255,255,0.08)',
        }}
      />

      {/* Corner reticles */}
      {[
        { top: 56, left: 0 },
        { top: 56, right: 0 },
        { bottom: 56, left: 0 },
        { bottom: 56, right: 0 },
      ].map((pos, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            ...pos,
            width: 12,
            height: 12,
            borderTop: pos.top !== undefined ? '1px solid rgba(255,255,255,0.3)' : undefined,
            borderBottom: pos.bottom !== undefined ? '1px solid rgba(255,255,255,0.3)' : undefined,
            borderLeft: pos.left !== undefined ? '1px solid rgba(255,255,255,0.3)' : undefined,
            borderRight: pos.right !== undefined ? '1px solid rgba(255,255,255,0.3)' : undefined,
          }}
        />
      ))}

      {/* Timecode and act badge */}
      <div
        style={{
          position: 'absolute',
          top: 20,
          left: 24,
          fontFamily: "'Roboto Mono', 'Consolas', monospace",
          fontSize: 13,
          color: 'rgba(255,255,255,0.7)',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <span>{formatTimecode(t)}</span>
        <div
          style={{
            width: 4,
            height: 20,
            background: actInfo.color,
          }}
        />
        <span style={{ color: actInfo.color, fontSize: 12, letterSpacing: '1px' }}>
          ACT {String(currentAct + 1).padStart(2, '0')} // {actInfo.title.toUpperCase()}
        </span>
      </div>

      {/* Main title (early in each act) */}
      {titleAlpha > 0.01 && (currentAct !== 4 || localT < 2.5) && (currentAct !== 5 || progress < .42) && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 85, background:'linear-gradient(90deg,rgba(7,9,14,0.72),#07090e)', border:'1px solid rgba(255,255,255,0.12)', padding:'8px 16px', whiteSpace:'nowrap',
            transform: `translate(-50%, ${(1 - titleAlpha) * 20}px)`,
            fontFamily: "'Noto Sans SC', 'Microsoft YaHei', sans-serif",
            fontSize: 28,
            fontWeight: 900,
            color: '#FFF',
            textAlign: 'center',
            opacity: titleAlpha,
            letterSpacing: '1px',
          }}
        >
          {actInfo.subtitle || actInfo.title}
        </div>
      )}

      {/* Data plaques */}
      {renderDataPlaque()}
    </AbsoluteFill>
  );
};
