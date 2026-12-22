// OpusMax · 极简电影排版层（HTML，帧确定性）
import React from 'react';
import {DROP1_SEC, BREAK_SEC, DROP2_SEC, ACT6_SEC} from './opusAudio';
import {ACT3_SEC} from './director';
import {clamp01, sstep, easeOut} from './engine';
import type {Audio3} from './OpusMaxCinema';

const SERIF = "'Source Han Serif SC Heavy','Noto Serif SC','Songti SC',serif";
const SANS = "'Noto Sans SC','Source Han Sans CN','Microsoft YaHei',sans-serif";
const MONO = "'JetBrains Mono','Consolas','Roboto Mono',monospace";

type Cue = {t0: number; t1: number; render: (k: number, lt: number) => React.ReactNode};

const vis = (t: number, t0: number, t1: number, fin = 0.5, fout = 0.45) => clamp01((t - t0) / fin) * clamp01((t1 - t) / fout);

const Kicker: React.FC<{num: string; label: string; color: string; o: number}> = ({num, label, color, o}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 18, opacity: o, fontFamily: MONO, fontSize: 15, letterSpacing: '0.42em', color: 'rgba(235,228,214,.78)'}}>
    <span style={{color, fontWeight: 600}}>{num}</span>
    <span style={{width: 56, height: 1, background: `linear-gradient(90deg, ${color}, transparent)`}} />
    <span>{label}</span>
  </div>
);

const Title: React.FC<{zh: string; o: number; lt: number; size?: number; color?: string}> = ({zh, o, lt, size = 96, color = '#F3EBDA'}) => {
  const track = 0.32 - 0.12 * easeOut(clamp01(lt / 2.2));
  return (
    <div style={{fontFamily: SERIF, fontSize: size, color, letterSpacing: `${track}em`, opacity: o, filter: `blur(${(1 - o) * 8}px)`,
      textShadow: '0 0 40px rgba(255,214,160,.18), 0 2px 0 rgba(0,0,0,.4)', lineHeight: 1.05}}>{zh}</div>
  );
};

const Data: React.FC<{children: React.ReactNode; o: number; color?: string; size?: number}> = ({children, o, color = 'rgba(235,228,214,.82)', size = 22}) => (
  <div style={{fontFamily: MONO, fontSize: size, color, opacity: o, letterSpacing: '0.08em', fontVariantNumeric: 'tabular-nums', transform: `translateY(${(1 - o) * 10}px)`}}>{children}</div>
);

const CountUp = (from: number, to: number, k: number, dec = 0) => (from + (to - from) * easeOut(k)).toFixed(dec).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export const Typography: React.FC<{t: number; audio: Audio3; width: number; height: number}> = ({t, width, height}) => {
  const s = height / 1080; // 4K 等比
  const cues: Cue[] = [
    // ---------- ACT 1 ----------
    {t0: 1.6, t1: 6.6, render: (k, lt) => (
      <Block left={150} bottom={170}>
        <Kicker num="01" label="THE FOG OF WAR" color="#E5C16C" o={k} />
        <div style={{height: 22}} />
        <Title zh="信息迷雾" o={k} lt={lt} />
      </Block>)},
    {t0: 7.2, t1: 14.9, render: (k, lt) => (
      <Block left={150} bottom={170}>
        <div style={{display: 'flex', gap: 70}}>
          <Stat big={CountUp(0, 136, clamp01(lt / 1.6))} label="张牌" o={k} />
          <Stat big={CountUp(0, 102, clamp01((lt - 0.5) / 1.6))} label="张未知" o={clamp01((lt - 0.5) / 0.5) * k} accent="#F2A55A" />
          <Stat big={CountUp(0, 34408, clamp01((lt - 1.0) / 2.0))} label="维离散宇宙" o={clamp01((lt - 1.0) / 0.5) * k} />
        </div>
      </Block>)},
    // ---------- ACT 2 ----------
    {t0: DROP1_SEC + 0.35, t1: 21.6, render: (k, lt) => (
      <Block left={150} top={150}>
        <Kicker num="02" label="TENSOR STORM" color="#7FD8FF" o={k} />
        <div style={{height: 18}} />
        <Title zh="张量风暴" o={k} lt={lt} size={88} />
        <div style={{height: 22}} />
        <Data o={clamp01((lt - 0.6) / 0.5) * k}>1012 × 34 特征场 · Conv1d 残差主干</Data>
      </Block>)},
    {t0: 24.2, t1: 29.6, render: (k, lt) => (
      <Block right={150} top={150} align="right">
        <Data o={k} size={18} color="rgba(127,216,255,.85)">ACTION MASK · ILLEGAL → COLLAPSE</Data>
        <div style={{height: 12}} />
        <div style={{fontFamily: MONO, fontSize: 54, color: '#F3EBDA', opacity: k, letterSpacing: '0.02em'}}>
          mask[46] <span style={{color: '#7FD8FF'}}>→</span> <span style={{color: '#FF5A6E', textShadow: '0 0 24px rgba(255,90,110,.45)'}}>{lt > 0.6 ? '-10000.0' : CountUp(0, -10000, lt / 0.6, 1)}</span>
        </div>
      </Block>)},
    // ---------- ACT 3 ----------
    {t0: ACT3_SEC + 0.5, t1: 36.4, render: (k, lt) => (
      <Block left={150} bottom={150}>
        <Kicker num="03" label="THE BLINDFOLDED ORACLE" color="#6EE7B7" o={k} />
        <div style={{height: 18}} />
        <Title zh="天眼老师" o={k} lt={lt} size={88} />
        <div style={{height: 22}} />
        <Data o={clamp01((lt - 0.8) / 0.5) * k}>Oracle-L2 · 开放三家暗牌 <span style={{color: '#FFD28A'}}>+51 行</span> · 封锁 <span style={{color: '#FF5A6E'}}>L3 未来牌山</span></Data>
      </Block>)},
    {t0: 37.2, t1: 45.2, render: (k, lt) => (
      <Block left={0} right={0} bottom={110} align="center">
        <Data o={k} size={17} color="rgba(255,210,138,.8)">UNBIASED Q-VALUE DISTILLATION</Data>
        <div style={{height: 16}} />
        <div style={{fontFamily: MONO, fontSize: 34, color: '#F3EBDA', opacity: k, letterSpacing: '0.03em', fontVariantNumeric: 'tabular-nums'}}>
          <span style={{color: '#FFD28A'}}>80%</span>(+10) / <span style={{color: '#FF5A6E'}}>20%</span>(−100)
          <span style={{opacity: clamp01((lt - 1.2) / 0.5), marginLeft: 28}}>⇒ E[Q(5m)] = <span style={{color: '#FF5A6E'}}>−12</span></span>
          <span style={{opacity: clamp01((lt - 2.4) / 0.5), marginLeft: 28}}>&lt; Q(東) = <span style={{color: '#6EE7B7'}}>0</span></span>
        </div>
        <div style={{height: 18}} />
        <Data o={clamp01((lt - 5.2) / 0.6) * k} size={20} color="rgba(235,228,214,.7)">天眼坍缩为盲眼直觉</Data>
      </Block>)},
    // ---------- ACT 4 ----------
    {t0: BREAK_SEC + 1.2, t1: 55.0, render: (k, lt) => (
      <Block left={150} top={150}>
        <Kicker num="04" label="BELIEF AWAKENING" color="#FF7A8A" o={k} />
        <div style={{height: 18}} />
        <Title zh="读牌觉醒" o={k} lt={lt} size={88} />
        <div style={{height: 22}} />
        <Data o={clamp01((lt - 0.8) / 0.5) * k}>AKASHA v3 BeliefNet · 51 × 34 · 6.8 MB</Data>
      </Block>)},
    {t0: 55.6, t1: 63.6, render: k => (
      <Block right={150} bottom={150} align="right">
        <Data o={k} size={17} color="rgba(143,227,255,.8)">REAL-TIME OPPONENT INFERENCE</Data>
        <div style={{height: 14}} />
        <div style={{display: 'flex', gap: 46, justifyContent: 'flex-end', fontFamily: SANS, fontSize: 30, color: '#F3EBDA', opacity: k, letterSpacing: '0.16em'}}>
          <span>向听</span><span style={{color: '#FFD28A'}}>听牌</span><span style={{color: '#FF5A6E'}}>振听</span>
        </div>
        <div style={{height: 10}} />
        <Data o={k} size={18} color="rgba(235,228,214,.6)">三家实时预判</Data>
      </Block>)},
    // ---------- ACT 5 ----------
    {t0: DROP2_SEC + 0.4, t1: 69.9, render: (k, lt) => (
      <Block left={150} bottom={150}>
        <Kicker num="05" label="TRI-CORE CORONATION" color="#FDE68A" o={k} />
        <div style={{height: 18}} />
        <Title zh="三核加冕" o={k} lt={lt} size={88} color="#FFF3DA" />
        <div style={{height: 22}} />
        <Data o={clamp01((lt - 0.6) / 0.5) * k}>ZC211 M00 3-Seed King · S1 / S2 / S3 融合</Data>
        <div style={{height: 8}} />
        <Data o={clamp01((lt - 1.2) / 0.5) * k} size={19} color="rgba(235,228,214,.66)">82 组 FP16 量化张量 · Top-1 100.0% 对齐 · Δ 9.07e-5</Data>
      </Block>)},
    {t0: 70.4, t1: 75.2, render: (k, lt) => (
      <Block left={0} right={0} bottom={130} align="center">
        <Data o={k} size={18} color="rgba(253,230,138,.85)">RIICHI.DEV RANKED LADDER</Data>
        <div style={{height: 10}} />
        <div style={{fontFamily: SERIF, fontSize: 150, color: '#FFF3DA', opacity: k, letterSpacing: '0.04em', fontVariantNumeric: 'tabular-nums', textShadow: '0 0 60px rgba(255,210,138,.35)'}}>
          {CountUp(1500, 1917, clamp01(lt / 1.4))}
          <span style={{fontFamily: MONO, fontSize: 40, marginLeft: 18, color: '#FDE68A', letterSpacing: '0.2em'}}>ELO</span>
        </div>
      </Block>)},
    // ---------- ACT 6 ----------
    {t0: ACT6_SEC + 1.6, t1: 85.6, render: (k, lt) => (
      <Block left={0} right={0} bottom={120} align="center">
        <div style={{fontFamily: "'Segoe UI','Noto Sans SC',sans-serif", fontWeight: 300, fontSize: 78, color: '#F7F1E4', opacity: k, letterSpacing: `${0.26 - 0.1 * easeOut(clamp01(lt / 3))}em`, filter: `blur(${(1 - k) * 6}px)`}}>
          MahjongCopilot<span style={{color: '#E5C16C', fontWeight: 600}}>-NG</span>
        </div>
        <div style={{height: 22}} />
        <Data o={clamp01((lt - 0.8) / 0.6) * k} size={20}>Rust 原生单核 · Windows DirectML / macOS ARM64 / Android</Data>
        <div style={{height: 10}} />
        <Data o={clamp01((lt - 1.4) / 0.6) * k} size={16} color="rgba(235,228,214,.55)">四区透明 HUD 落子决胜 · v1.0 M2 · AGPL-3.0</Data>
      </Block>)},
  ];
  const k = height / 1080;
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${width / 1920})`, transformOrigin: '0 0'}}>
        {/* 2.39:1 遮幅 */}
        <Letterbox t={t} />
        {cues.map((c, i) => {
          const o = vis(t, c.t0, c.t1);
          if (o <= 0.001) return null;
          return <React.Fragment key={i}>{c.render(o, t - c.t0)}</React.Fragment>;
        })}
        <Timecode t={t} />
      </div>
      <span style={{display: 'none'}}>{s + k}</span>
    </div>
  );
};

const Stat: React.FC<{big: string; label: string; o: number; accent?: string}> = ({big, label, o, accent = '#F3EBDA'}) => (
  <div style={{opacity: o, transform: `translateY(${(1 - o) * 14}px)`}}>
    <div style={{fontFamily: SERIF, fontSize: 82, color: accent, letterSpacing: '0.02em', fontVariantNumeric: 'tabular-nums', lineHeight: 1}}>{big}</div>
    <div style={{height: 10}} />
    <div style={{fontFamily: SANS, fontSize: 20, color: 'rgba(235,228,214,.66)', letterSpacing: '0.3em'}}>{label}</div>
  </div>
);

const Block: React.FC<{children: React.ReactNode; left?: number; right?: number; top?: number; bottom?: number; align?: 'left' | 'right' | 'center'; center?: boolean}> = ({children, left, right, top, bottom, align = 'left', center}) => (
  <div style={{position: 'absolute', left, right, top, bottom, textAlign: align, display: 'flex', flexDirection: 'column', alignItems: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start', justifyContent: center ? 'center' : undefined}}>
    <div style={{position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'inherit'}}>
      {/* 柔和压暗衬底，保证文字与画面分层 */}
      <div style={{position: 'absolute', inset: '-70px -120px', background: 'radial-gradient(ellipse at center, rgba(1,2,4,.62) 0%, rgba(1,2,4,.35) 45%, rgba(1,2,4,0) 72%)', zIndex: -1}} />
      {children}
    </div>
  </div>
);

const BAR = 100;
const Letterbox: React.FC<{t: number}> = ({t}) => {
  // Drop 瞬间遮幅短暂张开，制造“画幅冲击”
  const open = Math.max(sstep(DROP1_SEC, DROP1_SEC + 0.05, t) * (1 - sstep(DROP1_SEC + 0.3, DROP1_SEC + 1.2, t)), sstep(DROP2_SEC, DROP2_SEC + 0.05, t) * (1 - sstep(DROP2_SEC + 0.3, DROP2_SEC + 1.3, t)));
  const h = BAR * (1 - 0.55 * open);
  return (
    <>
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: h, background: '#000'}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: h, background: '#000'}} />
    </>
  );
};

const Timecode: React.FC<{t: number}> = ({t}) => {
  const o = 0.42 * clamp01((t - 1.2) / 1) * clamp01((84.5 - t) / 1);
  const mm = Math.floor(t / 60), ss = Math.floor(t % 60), ff = Math.floor((t % 1) * 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <div style={{position: 'absolute', left: 150, top: BAR + 26, fontFamily: MONO, fontSize: 12, letterSpacing: '0.3em', color: 'rgba(235,228,214,.9)', opacity: o}}>
      {pad(mm)}:{pad(ss)}:{pad(ff)} &nbsp;·&nbsp; MAHJONGCOPILOT-NG
    </div>
  );
};
