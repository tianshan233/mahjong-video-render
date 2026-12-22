// A：临时旁白 + 字幕；B：提示音 + 字幕。两版共用画面。
import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {TIMELINE, FPS, C, SANS, Ground, Shot, clamp01} from './kit';
import {SHOT_COMPONENTS} from './shots/index';

export type DraftProps = {version: 'A' | 'B'};

/** 双版字幕：按单元时长分配，整段显示，末尾短淡出；一屏一行 */
const Caption: React.FC<{s: Shot; t: number}> = ({s, t}) => {
  const tt = t + s.f0 / FPS;
  for (const u of s.lines.flatMap((l) => l.units)) {
    const parts = splitLine(u.text);
    let t0 = u.t;
    const per = u.dur / Math.max(1, u.text.replace(/\s/g, '').length);
    for (const p of parts) {
      const n = p.replace(/\s/g, '').length; const d = n * per;
      if (tt >= t0 && tt < t0 + d) {
        const o = p === parts[parts.length - 1] ? clamp01((t0 + d - tt) / .12) : 1;
        return (
          <div style={{position: 'absolute', left: 0, right: 0, top: 884, height: 96, display: 'grid', placeItems: 'center', textAlign: 'center', opacity: o}}>
            <span style={{whiteSpace: 'nowrap', lineHeight: 1.32, fontFamily: SANS, fontSize: 50, fontWeight: 500, color: C.ivory, padding: '10px 30px', borderRadius: 10, background: 'rgba(7,8,11,.74)', boxShadow: '0 0 0 1px rgba(237,230,214,.08)', textShadow: '0 0 2px #000, 0 1px 3px #000', letterSpacing: '.04em'}}>
              {p}
            </span>
          </div>);
      }
      t0 += d;
    }
  }
  return null;
};
export function splitLine(s: string): string[] {
  if (s.length <= 22) return [s];
  const out: string[] = []; let cur = '';
  for (const seg of s.split(/(?<=[，。？！：；])/)) {
    if ((cur + seg).length > 22 && cur) { out.push(cur); cur = seg; } else cur += seg;
  }
  if (cur) out.push(cur);
  return out;
}

export const Draft: React.FC<DraftProps> = ({version}) => {
  return (
    <AbsoluteFill style={{background: C.bg}}>
      {TIMELINE.shots.map((s) => {
        const Comp = SHOT_COMPONENTS[s.id];
        return (
          <Sequence key={s.id} from={s.f0} durationInFrames={s.f1 - s.f0} name={`${s.id} ${s.title}`}>
            <ShotFrame s={s} Comp={Comp} />
          </Sequence>
        );
      })}
      {/* 预混已包含旁白或提示音，不再重复叠加语音和持续低音。 */}
      <Audio src={staticFile(`draft_audio/clean_${version}_02.wav`)} />
    </AbsoluteFill>
  );
};

const ShotFrame: React.FC<{s: Shot; Comp?: React.FC<{t: number; frame: number}>}> = ({s, Comp}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  return (
    <AbsoluteFill>
      <Ground frame={f} />
      {Comp ? <Comp t={t} frame={f} /> : <Img src={staticFile(`draft_frames/${s.id}.png`)} style={{width: '100%', height: '100%'}} />}
      <Caption s={s} t={t} />
    </AbsoluteFill>
  );
};
