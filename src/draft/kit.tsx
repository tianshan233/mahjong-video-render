// 草稿 v1 · 共用视觉规范与元件（分镜 v5.1 第〇节；扁平线描风格，全部由帧确定性驱动）
import React from 'react';
import {Img, staticFile} from 'remotion';
import TL from '../../scripts/draft_timeline_v6.json';
import CASE from '../../REAL_M00_CASE_v4.json';

export const FPS = 30;
export const W = 1920, H = 1080;
export const C = {
  bg: '#07080B', ivory: '#EDE6D6', grey: '#3A3F47', red: '#C8443C', teal: '#3FC1B0',
  gold: '#D8A84A', violet: '#A89BE0', line: 'rgba(237,230,214,.55)', dim: 'rgba(237,230,214,.32)', hud: 'rgba(200,205,212,.55)',
  glass: 'rgba(210,218,228,.10)', glassEdge: 'rgba(220,226,234,.42)',
};
export const SANS = "'Source Han Sans CN','Noto Sans SC','Microsoft YaHei',sans-serif";
export const MONO = "'JetBrains Mono','Consolas','Roboto Mono',monospace";

export type Unit = {t: number; dur: number; span: number; text: string; wav: string; src0: number; src_full: number};
export type Line = {k: number; t: number; a_dur: number; span: number; display_text: string; wav: string; units: Unit[]};
/** v4：把“第 k 句原始整条音频的比例 f”（v3 组件里的 tLine + d * f）映射到切开加气口后的新时刻（相对本镜，秒）。
 *  落在被切掉的静音/气口里时，吸附到下一个单元开头。 */
export const at = (id: string, k: number, f: number, dt = 0) => {
  const s = shot(id); const l = s.lines[k]; const us = l.units; const src = f * us[0].src_full;
  for (let j = 0; j < us.length; j++) {
    const u = us[j]; const end = u.src0 + u.dur;
    if (src < u.src0) return u.t - s.t0 + dt;
    if (src <= end || j === us.length - 1) return u.t - s.t0 + Math.min(src - u.src0, u.dur + 1) + dt;
  }
  return l.t - s.t0 + dt;
};
/** v5 起统一用“台词锚点”驱动动画：在本镜所有台词里找短语 phrase，返回它开始被念出的时刻（相对本镜，秒）。
 *  音频怎么换（TTS / 真人录音）、句子怎么切，动画都会自动跟着走。找不到短语直接报错，防止静默错位。
 *  phrase 可写成 "短语@2" 表示第 2 次出现。 */
export const ph = (id: string, phrase: string, dt = 0) => {
  const s = shot(id); const [p, nth] = phrase.split('@'); let need = Number(nth || 1);
  for (let k = 0; k < s.lines.length; k++) {
    let from = 0; const txt = s.lines[k].display_text;
    for (;;) {
      const i = txt.indexOf(p, from); if (i < 0) break;
      if (--need === 0) return subCueU(id, k, txt.slice(i), dt);
      from = i + 1;
    }
  }
  throw new Error(`ph(): 镜头 ${id} 的台词里找不到「${phrase}」`);
};
/** 短语 phrase 念完的时刻（相对本镜，秒） */
export const phEnd = (id: string, phrase: string, dt = 0) => {
  const s = shot(id); const p = phrase.split('@')[0];
  const t0 = ph(id, phrase); const k = s.lines.findIndex((l) => l.display_text.includes(p));
  const l = s.lines[k]; const u = l.units.find((u) => u.text.includes(p)) ?? l.units[0];
  const n = Math.max(1, u.text.replace(/\s/g, '').length); return t0 + p.replace(/\s/g, '').length * (u.dur / n) + dt;
};
/** 第 k 句里子串 sub 开始念的时刻（相对本镜，秒）：定位到所在单元，按单元内字数比例估算 */
export const subCueU = (id: string, k: number, sub: string, dt = 0) => {
  const s = shot(id); const l = s.lines[k]; let i = Math.max(0, l.display_text.indexOf(sub));
  for (const u of l.units) {
    if (i < u.text.length) { const n = Math.max(1, u.text.replace(/\s/g, '').length); const before = u.text.slice(0, i).replace(/\s/g, '').length; return u.t - s.t0 + before * (u.dur / n) + dt; }
    i -= u.text.length;
  }
  return l.t - s.t0 + l.a_dur + dt;
};
export type Shot = {id: string; title: string; t0: number; t1: number; f0: number; f1: number; lines: Line[]};
export const TIMELINE = TL as unknown as {fps: number; total_sec: number; total_frames: number; shots: Shot[]};
export const shot = (id: string) => TIMELINE.shots.find((s) => s.id === id)!;
/** 镜内第 k 句旁白的开始时刻（相对本镜起点，秒） */
export const cue = (id: string, k: number, dt = 0) => {
  const s = shot(id); const l = s.lines[k]; return (l ? l.t : s.t0) - s.t0 + dt;
};
export const shotDur = (id: string) => { const s = shot(id); return s.t1 - s.t0; };

export const REAL = CASE as any;

// ---------- 数学 ----------
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => { t = clamp01(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
/** t 在 [a, a+d] 内从 0 到 1 */
export const ramp = (t: number, a: number, d = .5) => ease((t - a) / d);
/** 淡入淡出窗口 */
export const win = (t: number, a: number, b: number, fi = .4, fo = .4) => clamp01((t - a) / fi) * clamp01((b - t) / fo);
/** 程序化扩散（学 v22 Houdini T 参数）：格子 i 到起点距离 dist，波速 speed，单格亮起时长 dur */
export const spread = (t: number, t0: number, dist: number, speed = 12, dur = .4) => easeOut((t - t0 - dist / speed) / dur);

// ---------- 牌 ----------
const SVG_NAME: Record<string, string> = {E: 'Ton', S: 'Nan', W: 'Shaa', N: 'Pei', P: 'Haku', F: 'Hatsu', C: 'Chun'};
export const tileSvg = (code: string) => {
  if (SVG_NAME[code]) return staticFile(`tiles/${SVG_NAME[code]}.svg`);
  const n = code[0], s = code[1];
  return staticFile(`tiles/${{m: 'Man', p: 'Pin', s: 'Sou'}[s as 'm' | 'p' | 's']}${n}.svg`);
};
export const ALL34 = [..."123456789".split('').map((n) => n + 'm'), ..."123456789".split('').map((n) => n + 'p'),
  ..."123456789".split('').map((n) => n + 's'), 'E', 'S', 'W', 'N', 'P', 'F', 'C'];
export const HAND14: string[] = REAL.scenario.hero_hand_14;
export const tileLabel = (c: string) => ({E: '東', S: '南', W: '西', N: '北', P: '白', F: '發', C: '中', reach: '立直'} as Record<string, string>)[c] ?? c;

/** 手牌用暖白牌身和青色底边，牌种索引用较暗的瓷面。 */
export const IvoryTile: React.FC<{code: string; x: number; y: number; w: number; o: number; indexTile?: boolean}> =
  ({code, x, y, w, o, indexTile = false}) => {
    if (o <= 0) return null;
    const h = w * 1.34, depth = w * (indexTile ? .055 : .095);
    return <div style={{position:'absolute', left:x-w/2, top:y-h/2, width:w, height:h, opacity:o,
      borderRadius:w*.115, background:indexTile ? 'linear-gradient(150deg,#e4e5df,#b2b6b1)' : 'linear-gradient(140deg,#fffef7 5%,#f6f1e4 65%,#e3dccb)',
      boxShadow:`inset 0 ${w*.025}px 0 #ffffffc9, inset 0 -${w*.024}px ${w*.035}px #705b3a40, 0 ${depth*.55}px 0 #a59f8f, 0 ${depth}px 0 #24675e, 0 ${depth*1.6}px ${w*.16}px #000a`}}>
      <Img src={tileSvg(code)} style={{position:'absolute', inset:'4%', width:'92%', height:'92%'}}/>
    </div>;
  };

/** 扁平线描牌：白描边圆角卡 + 牌面 SVG（降饱和） */
export const FlatTile: React.FC<{code: string | null; x: number; y: number; w?: number; o?: number; edge?: string; glow?: number; back?: boolean}> =
  ({code, x, y, w = 48, o = 1, edge = C.line, glow = 0, back = false}) => {
    const h = w * 1.34;
    return (
      <div style={{position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, opacity: o,
        borderRadius: w * .12, border: `${Math.max(1.2, w / 34)}px solid ${edge}`, background: back ? C.grey : 'rgba(237,230,214,.06)',
        boxShadow: glow ? `0 0 ${18 * glow}px ${edge}` : undefined, overflow: 'hidden'}}>
        {code && !back && <Img src={tileSvg(code)} style={{width: '100%', height: '100%', filter: 'grayscale(.55) brightness(1.05) contrast(.9)', opacity: .92}} />}
      </div>
    );
  };

// ---------- 文字 ----------
export const Txt: React.FC<{x: number; y: number; size?: number; color?: string; o?: number; mono?: boolean; align?: 'left' | 'center' | 'right'; weight?: number; children: React.ReactNode; ls?: string}> =
  ({x, y, size = 28, color = C.ivory, o = 1, mono = false, align = 'center', weight = 500, children, ls}) => (
    <div style={{position: 'absolute', left: align === 'center' ? x - 800 : align === 'right' ? x - 1600 : x, top: y - size * .62, width: 1600,
      textAlign: align, fontFamily: mono ? MONO : SANS, fontSize: size, color, opacity: o, fontWeight: weight,
      fontVariantNumeric: 'tabular-nums', letterSpacing: ls ?? (mono ? '.02em' : '.04em'), lineHeight: 1.25, whiteSpace: 'pre'}}>{children}</div>
  );

/** 语义色胶囊（立约定 / 分组标签） */
export const Pill: React.FC<{x: number; y: number; color: string; o?: number; size?: number; children: React.ReactNode}> = ({x, y, color, o = 1, size = 22, children}) => (
  <div style={{position: 'absolute', left: x, top: y, transform: 'translate(-50%,-50%)', opacity: o, padding: `${size * .28}px ${size * .7}px`,
    borderRadius: 999, background: `${color}26`, border: `1.5px solid ${color}`, color, fontFamily: SANS, fontSize: size, whiteSpace: 'nowrap', fontWeight: 500}}>{children}</div>
);

/** 来源与示例标注放在顶部，底部 216px 留给字幕。 */
export const Corner: React.FC<{text: string; o?: number}> = ({text, o = 1}) => (
  <div style={{position: 'absolute', left: 96, top: 32, fontFamily: SANS, fontSize: 22, color: 'rgba(200,205,212,.72)', opacity: o, letterSpacing: '.04em'}}>{text}</div>
);

// ---------- 底 ----------
export const Ground: React.FC<{frame: number}> = ({frame}) => (
  <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 50% 45%, #0d0f14 0%, ${C.bg} 70%)`}}>
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: .035, mixBlendMode: 'screen'}}>
      <filter id={`n${frame % 4}`}><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed={frame % 4} /></filter>
      <rect width={W} height={H} filter={`url(#n${frame % 4})`} />
    </svg>
  </div>
);

// ---------- 常驻 HUD（S04–S18） ----------
const STEPS1 = ['格子', '数字表', '小窗', '四十层', '四十六个分数', '算期望'];
const STEPS2 = ['开天眼', '三条路', '为什么输', 'M00', '读牌'];
export const Hud: React.FC<{stage: 1 | 2; step: number; cand?: string; o?: number; clock?: string}> = ({stage, step, cand, o = 1, clock = '0.5s'}) => {
  const steps = stage === 1 ? STEPS1 : STEPS2;
  return (
    <div style={{position: 'absolute', right: 96, top: 58, textAlign: 'right', opacity: o, fontFamily: SANS, color: C.hud}}>
      <div style={{fontFamily: MONO, fontSize: 28}}>{clock}</div>
      <div style={{marginTop: 8, fontSize: 26, display: 'flex', gap: 14, justifyContent: 'flex-end', alignItems: 'baseline'}}>
        {/* v5（瑄 #6）：步骤条在手机上太小 → 只显示“第 k/n 步 · 当前步名”，字号放大 */}
        <span style={{fontFamily: MONO, fontSize: 24, color: 'rgba(200,205,212,.62)'}}>{`${step + 1} / ${steps.length}`}</span>
        <span style={{fontSize: 30, color: C.ivory, borderBottom: `1.5px solid ${C.ivory}`, paddingBottom: 2}}>{steps[Math.min(step, steps.length - 1)]}</span>
      </div>
      {cand && <div style={{marginTop: 8, fontFamily: MONO, fontSize: 24}}>{cand}</div>}
    </div>
  );
};

/** 玻璃柱（S09/S18） */
export const Bar: React.FC<{x: number; base: number; h: number; w?: number; color?: string; o?: number; glow?: number}> = ({x, base, h, w = 22, color = C.glassEdge, o = 1, glow = 0}) => (
  <div style={{position: 'absolute', left: x - w / 2, top: base - Math.max(0, h), width: w, height: Math.abs(h), opacity: o,
    background: `linear-gradient(180deg, ${color}55, ${color}18)`, border: `1.5px solid ${color}`, borderRadius: 3,
    boxShadow: glow ? `0 0 ${24 * glow}px ${color}` : undefined}} />
);

/** 横向标尺（S13/S15/S21）：值 v 映射到像素 */
/** 标尺（v5：截断轴规范）。broken=true 时左端画断轴记号 ⫽ 并标“轴不从 0 开始”；base 给出参照线（如 2.5 = 四人随便打） */
export const Ruler: React.FC<{x0: number; x1: number; y: number; lo: number; hi: number; ticks: number[]; o?: number; fmt?: (v: number) => string; broken?: boolean; note?: string}> =
  ({x0, x1, y, lo, hi, ticks, o = 1, fmt = (v) => v.toFixed(1), broken = true, note}) => (
    <div style={{position: 'absolute', inset: 0, opacity: o}}>
      <div style={{position: 'absolute', left: x0, top: y, width: x1 - x0, height: 2, background: C.line}} />
      {broken && (
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
          {/* 断轴记号：两道斜线 + 左端短虚线，表示左边截掉了 */}
          <line x1={x0 - 46} y1={y + 1} x2={x0 - 22} y2={y + 1} stroke={C.line} strokeWidth={2} strokeDasharray="4 5" />
          <rect x={x0 - 21} y={y - 10} width={14} height={22} fill={C.bg} />
          <line x1={x0 - 22} y1={y + 10} x2={x0 - 14} y2={y - 9} stroke={C.ivory} strokeWidth={2} />
          <line x1={x0 - 14} y1={y + 10} x2={x0 - 6} y2={y - 9} stroke={C.ivory} strokeWidth={2} />
        </svg>
      )}
      {broken && <Txt x={x0 - 30} y={y + 64} size={20} color={C.dim}>{note ?? '轴已截断'}</Txt>}
      {ticks.map((v) => { const x = x0 + (v - lo) / (hi - lo) * (x1 - x0); return (
        <React.Fragment key={v}>
          <div style={{position: 'absolute', left: x - 1, top: y - 8, width: 2, height: 18, background: C.line}} />
          <Txt x={x} y={y + 34} size={21} color={C.dim} mono>{fmt(v)}</Txt>
        </React.Fragment>); })}
    </div>
  );
export const rx = (v: number, x0: number, x1: number, lo: number, hi: number) => x0 + (v - lo) / (hi - lo) * (x1 - x0);
