// S22 装进你的屏幕（分镜 v5.1 §十 #15：旁白“权重精度减半”）
// 第一拍：玻璃板压薄 FP32 → FP16，两排柱完全重合 → Top-1 一致 100%、最大误差 ~2.9e-4
// 第二拍：网络收进白描 Rust 齿轮，分两线到电脑屏、手机屏；屏上半透明四区 HUD
import React from 'react';
import {C, ph, Txt, Corner, REAL, ramp, shotDur, clamp01, lerp, W, H, MONO, SANS} from '../kit';
import {subCue} from './_g4';

const L: string[] = REAL.action_labels_46;
const MASK: boolean[] = REAL.mask_46;
const QM: number[] = REAL.q_m00_46;
const LEGAL = L.map((_, i) => i).filter((i) => MASK[i]);
const I_E = 27;
const hOf = (q: number) => lerp(30, 220, clamp01((q + 2.2) / 1.98));

/** 手绘感 Rust 齿轮：齿 + 内圈 + 轴孔（白描） */
const Gear: React.FC<{cx: number; cy: number; r: number; rot: number; o: number; draw: number}> = ({cx, cy, r, rot, o, draw}) => {
  const n = 12; const pts: string[] = [];
  for (let i = 0; i < n * 4; i++) {
    const a = (i / (n * 4)) * Math.PI * 2; const tooth = (i % 4 === 1 || i % 4 === 2);
    const rr = tooth ? r : r * .84;
    pts.push(`${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)}`);
  }
  const per = 2 * Math.PI * r * 1.25;
  return (
    <g opacity={o} transform={`rotate(${rot} ${cx} ${cy})`} fill="none" stroke={C.ivory} strokeLinejoin="round">
      <polygon points={pts.join(' ')} strokeWidth={2} strokeDasharray={per} strokeDashoffset={per * (1 - draw)} />
      <circle cx={cx} cy={cy} r={r * .55} strokeWidth={1.4} strokeDasharray={per} strokeDashoffset={per * (1 - draw)} />
      <circle cx={cx} cy={cy} r={r * .16} strokeWidth={1.4} opacity={draw} />
      {[0, 1, 2, 3, 4].map((k) => { const a = k / 5 * Math.PI * 2; return (
        <circle key={k} cx={cx + r * .36 * Math.cos(a)} cy={cy + r * .36 * Math.sin(a)} r={r * .05} strokeWidth={1.2} opacity={draw} />); })}
    </g>
  );
};

/** 屏上四区半透明 HUD（示意布局：左上局况、顶部推荐、牌河读牌卡、手牌上方危险度角标） */
const ScreenHud: React.FC<{x: number; y: number; w: number; h: number; o: number; s: number; order: number[]}> = ({x, y, w, h, o, s, order}) => {
  const box = (bx: number, by: number, bw: number, bh: number, k: number, child?: React.ReactNode) => (
    <div style={{position: 'absolute', left: x + bx * w, top: y + by * h, width: bw * w, height: bh * h, opacity: order[k],
      background: 'rgba(210,218,228,.09)', border: `1px solid ${C.glassEdge}`, borderRadius: 4 * s, overflow: 'hidden'}}>{child}</div>
  );
  const f = 13 * s;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: o, fontFamily: SANS}}>
      {/* 牌桌底：近端手牌一排 */}
      {Array.from({length: 13}, (_, j) => (
        <div key={j} style={{position: 'absolute', left: x + w * (.2 + j * .046), top: y + h * .8, width: w * .04, height: h * .1,
          border: `1px solid ${C.dim}`, borderRadius: 2, background: 'rgba(237,230,214,.06)'}} />
      ))}
      <div style={{position: 'absolute', left: x + w * .32, top: y + h * .32, width: w * .36, height: h * .3, border: `1px dashed ${C.dim}`, opacity: .7}} />
      {box(.03, .05, .2, .14, 0, <div style={{padding: 4 * s, fontSize: f, color: C.hud, fontFamily: 'inherit'}}>南三局</div>)}
      {box(.36, .04, .28, .1, 1, <div style={{padding: 3 * s, fontSize: f, color: C.teal, textAlign: 'center'}}>推荐 東</div>)}
      {box(.7, .36, .22, .2, 2, <div style={{padding: 4 * s, fontSize: f, color: C.hud}}>读牌</div>)}
      {box(.2, .66, .05, .1, 3)}
      {box(.66, .66, .05, .1, 3)}
    </div>
  );
};

export const S22: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S22');
  const tHalf = ph('S22', '最后');
  const tSame = ph('S22', '选出来的牌');
  const tRust = ph('S22', '同一套程序核心');
  const tPC = ph('S22', '在你的电脑上');
  const tPh = ph('S22', '也跑在你的手');

  // ---------- 第一拍 ----------
  const plateIn = ramp(t, .3, .6);
  const press = ramp(t, tHalf, 1.4);              // 压薄
  const merge = ramp(t, tSame - .2, 1.0);          // 两排柱重合
  const beat1 = 1 - ramp(t, tRust - .4, .7);
  const PX = 960, PY = 250, PW = 760;
  const plateH = lerp(54, 27, press);
  const BX0 = 560, BX1 = 1360, BASE = 680;
  const xOf = (k: number) => BX0 + (k + .5) * (BX1 - BX0) / LEGAL.length;
  const rowOff = lerp(0, 0, merge); // 同一基线
  const offX = lerp(9, 0, merge);   // FP16 柱先错开一点，再完全重合

  // ---------- 第二拍 ----------
  const gIn = ramp(t, tRust - .2, .8);
  const GX = 960, GY = 330, GR = 92;
  const rot = t * 14;
  const lineL = ramp(t, tPC - .3, .8), lineR = ramp(t, tPh - .3, .8);
  const pc = {x: 300, y: 440, w: 640, h: 340};
  const mb = {x: 1290, y: 410, w: 220, h: 400};
  const pcIn = ramp(t, tPC, .6), mbIn = ramp(t, tPh, .6);
  const hudOrd = (t0: number) => [0, 1, 2, 3].map((k) => ramp(t, t0 + .3 + k * .25, .4));
  const lp = (a: {x: number; y: number}, b: {x: number; y: number}, p: number) => `M${a.x},${a.y} L${lerp(a.x, b.x, p)},${lerp(a.y, b.y, p)}`;

  return (
    <>
      {beat1 > 0 && (
        <div style={{position: 'absolute', inset: 0, opacity: beat1}}>
          {/* 权重玻璃板：侧视厚度被压到一半 */}
          <div style={{position: 'absolute', left: PX - PW / 2, top: PY - plateH / 2, width: PW, height: plateH, opacity: plateIn,
            background: 'linear-gradient(180deg, rgba(210,218,228,.16), rgba(210,218,228,.05))', border: `1.4px solid ${C.glassEdge}`, borderRadius: 4}} />
          {/* 压板 */}
          <div style={{position: 'absolute', left: PX - PW / 2 - 20, top: PY - plateH / 2 - 10 - lerp(60, 0, ramp(t, tHalf - .4, .5)), width: PW + 40, height: 2, background: C.ivory,
            opacity: ramp(t, tHalf - .6, .4) * (1 - ramp(t, tHalf + 1.6, .4))}} />
          <Txt x={PX - PW / 2 - 30} y={PY} size={26} mono align="right" color={C.ivory} o={plateIn}>
            {press < .5 ? 'FP32' : 'FP16'}
          </Txt>
          <Txt x={PX + PW / 2 + 30} y={PY} size={20} mono align="left" color={C.hud} o={ramp(t, tHalf + .8, .5)}>{'FP32 → FP16'}</Txt>
          {/* 两排柱：FP32 实玻璃，FP16 白描线框，最后完全重合 */}
          <div style={{position: 'absolute', left: BX0 - 20, top: BASE, width: BX1 - BX0 + 40, height: 1.2, background: C.line, opacity: ramp(t, .5, .5)}} />
          {LEGAL.map((i, k) => {
            const h = hOf(QM[i]) * ramp(t, .5 + k * .03, .5); const isE = i === I_E;
            const fp16o = ramp(t, tHalf + .9, .5);
            return (
              <React.Fragment key={i}>
                <div style={{position: 'absolute', left: xOf(k) - 14, top: BASE - h + rowOff, width: 28, height: h, borderRadius: 3,
                  background: 'rgba(210,218,228,.10)', border: `1.2px solid ${C.glassEdge}`}} />
                <div style={{position: 'absolute', left: xOf(k) - 14 + offX, top: BASE - h, width: 28, height: h, borderRadius: 3, opacity: fp16o,
                  border: `1.5px solid ${isE && merge > .9 ? C.teal : C.ivory}`, background: 'transparent'}} />
                <Txt x={xOf(k)} y={BASE + 30} size={21} color={isE && merge > .9 ? C.teal : C.dim} o={ramp(t, .8, .5)}>{({E: '東', reach: '立直'} as Record<string, string>)[L[i]] ?? L[i]}</Txt>
              </React.Fragment>
            );
          })}
          <div style={{position: 'absolute', left: BX1 + 40, top: BASE - 150, opacity: ramp(t, .8, .5), fontSize: 21, color: C.hud, lineHeight: 1.9, fontFamily: MONO}}>
            <div><span style={{display: 'inline-block', width: 14, height: 10, background: 'rgba(210,218,228,.18)', border: `1px solid ${C.glassEdge}`, marginRight: 8}} />FP32</div>
            <div><span style={{display: 'inline-block', width: 14, height: 10, border: `1.3px solid ${C.ivory}`, marginRight: 8}} />FP16</div>
          </div>
          {/* 字卡 */}
          <Txt x={960} y={355} size={44} color={C.ivory} o={ramp(t, tSame + .9, .5)}>
            {'Top-1 一致 '}<span style={{fontFamily: "'JetBrains Mono',Consolas,monospace", color: C.teal}}>100%</span>
          </Txt>
          <Txt x={960} y={405} size={20} mono color={C.hud} o={ramp(t, tSame + 1.4, .5)}>{'最大误差 ~2.9e-4'}</Txt>
        </div>
      )}

      {/* ---------- 第二拍 ---------- */}
      {gIn > 0 && (
        <>
          {/* 网络收进齿轮：玻璃板缩成一点落进轴心 */}
          <div style={{position: 'absolute', left: GX - lerp(380, 8, gIn), top: GY - lerp(14, 4, gIn), width: lerp(760, 16, gIn), height: lerp(28, 8, gIn),
            border: `1.2px solid ${C.glassEdge}`, background: 'rgba(210,218,228,.10)', borderRadius: 3, opacity: 1 - ramp(t, tRust + .6, .3)}} />
          <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
            <Gear cx={GX} cy={GY} r={GR} rot={rot} o={gIn} draw={ramp(t, tRust, 1.0)} />
            <path d={lp({x: GX - GR * .7, y: GY + GR * .7}, {x: pc.x + pc.w / 2, y: pc.y - 8}, lineL)} stroke={C.line} strokeWidth={1.5} fill="none" />
            <path d={lp({x: GX + GR * .7, y: GY + GR * .7}, {x: mb.x + mb.w / 2, y: mb.y - 8}, lineR)} stroke={C.line} strokeWidth={1.5} fill="none" />
          </svg>
          <Txt x={GX} y={GY - GR - 30} size={22} mono color={C.ivory} o={ramp(t, tRust + .4, .5)}>Rust core</Txt>

          {/* 电脑屏 */}
          <div style={{position: 'absolute', left: pc.x, top: pc.y, width: pc.w, height: pc.h, opacity: pcIn,
            border: `1.6px solid ${C.ivory}`, borderRadius: 10, background: 'rgba(210,218,228,.03)'}} />
          <div style={{position: 'absolute', left: pc.x + pc.w / 2 - 60, top: pc.y + pc.h, width: 120, height: 30, opacity: pcIn,
            borderLeft: `1.4px solid ${C.line}`, borderRight: `1.4px solid ${C.line}`}} />
          <div style={{position: 'absolute', left: pc.x + pc.w / 2 - 120, top: pc.y + pc.h + 30, width: 240, height: 1.6, background: C.line, opacity: pcIn}} />
          <ScreenHud x={pc.x + 14} y={pc.y + 14} w={pc.w - 28} h={pc.h - 28} o={pcIn} s={1.25} order={hudOrd(tPC)} />

          {/* 手机屏 */}
          <div style={{position: 'absolute', left: mb.x, top: mb.y, width: mb.w, height: mb.h, opacity: mbIn,
            border: `1.6px solid ${C.ivory}`, borderRadius: 26, background: 'rgba(210,218,228,.03)'}} />
          <div style={{position: 'absolute', left: mb.x + mb.w / 2 - 22, top: mb.y + 12, width: 44, height: 5, borderRadius: 5, background: C.dim, opacity: mbIn}} />
          <ScreenHud x={mb.x + 12} y={mb.y + 30} w={mb.w - 24} h={mb.h - 50} o={mbIn} s={.8} order={hudOrd(tPh)} />
          <Txt x={pc.x - 20} y={pc.y + 16} align="right" size={21} color={C.hud} o={pcIn}>电脑</Txt>
          <Txt x={mb.x + mb.w + 20} y={mb.y + 16} align="left" size={21} color={C.hud} o={mbIn}>手机</Txt>
        </>
      )}
      <Corner text={t < tRust ? '柱高：本局 M00 Q 值 · 一致率与误差：NG README' : '示意：屏幕界面为布局示意'} o={ramp(t, .8, .5) * (1 - ramp(t, D - .6, .5))} />
    </>
  );
};
