// S18 三核合流（分镜 v5.1 §十 #2：拆两拍）
// 第一拍：S1/S2/S3 三排半透明柱（只画 14 个合法位）下沉合并成一排 M00 → 東 第一（只标 3 个 Q 值）
// 第二拍：柱子退成线稿缩到上方；斜俯视扁平牌桌，读牌薄片竖在对家盖着的牌后面，5m 列暗红；我方手牌角标
import React from 'react';
import {ph, C, Txt, Corner, Hud, FlatTile, REAL, HAND14, ramp, cue, shotDur, clamp01, lerp, tileLabel, MONO, W, H} from '../kit';
import {subCue} from './_g4';

const L: string[] = REAL.action_labels_46;
const MASK: boolean[] = REAL.mask_46;
const LEGAL = L.map((_, i) => i).filter((i) => MASK[i]); // 14 个合法位
const QS: number[][] = [REAL.q_s1_46, REAL.q_s2_46, REAL.q_s3_46];
const QM: number[] = REAL.q_m00_46;
const WAIT: number[] = REAL.toimen_waits_34;
const I_E = 27, I_5M = 4, I_RE = 37;
const VAL: Record<number, string> = {[I_E]: '−0.2707', [I_5M]: '−0.4319', [I_RE]: '−0.7139'};

const X0 = 430, X1 = 1490;
const xOf = (k: number) => X0 + (k + .5) * (X1 - X0) / LEGAL.length;
// 合法 Q ∈ [-2.10, -0.24]：越接近 0 越高
const hOf = (q: number) => lerp(40, 300, clamp01((q + 2.2) / 1.98));

export const S18: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S18');
  const c1 = ph('S18', '打东风'), c2 = ph('S18', '旁边那张读牌');
  const tMerge = ph('S18', '三个网络各自'); // “三个网络各自打分，分数取平均”
  const merge = ramp(t, tMerge, 1.3); // 三排下沉叠到一起
  const avg = ramp(t, tMerge + 1.3, .9); // 叠合 → 一排平均
  const p2 = ramp(t, c2 - .2, 1.1);   // 第二拍：柱子退线稿上移
  const rowBase = [300, 470, 640];
  const BASE1 = 700;
  // 第二拍柱子区：base 330，高度缩到 0.42
  const base = lerp(BASE1, 262, p2), hs = lerp(1, .40, p2);
  const glowE = ramp(t, c1, .6) * (1 - p2 * .75);

  const bars: React.ReactNode[] = [];
  LEGAL.forEach((i, k) => {
    const x = xOf(k);
    // 三排种子柱
    QS.forEach((q, r) => {
      const rise = ramp(t, .3 + r * .35 + k * .03, .5);
      const b = lerp(rowBase[r], BASE1, merge);
      const h = hOf(q[i]) * lerp(.42, 1, merge) * rise;
      const o = rise * (1 - avg) * .9;
      if (o <= .01) return;
      bars.push(<div key={`s${r}_${k}`} style={{position: 'absolute', left: x - 14 + (r - 1) * 3 * (1 - merge), top: b - h, width: 28, height: h, opacity: o,
        background: 'rgba(210,218,228,.10)', border: `1.2px solid ${C.glassEdge}`, borderRadius: 3}} />);
    });
    // 平均后的 M00 一排
    if (avg > 0) {
      const isE = i === I_E;
      const col = isE ? C.teal : C.glassEdge;
      const h = hOf(QM[i]) * hs;
      const fill = 1 - p2; // 第二拍退成线稿
      bars.push(<div key={`m${k}`} style={{position: 'absolute', left: x - 15, top: base - h, width: 30, height: h, opacity: avg * lerp(1, isE ? .8 : .45, p2),
        background: isE ? `linear-gradient(180deg, ${C.teal}${Math.round(0x55 * fill).toString(16).padStart(2, '0')}, ${C.teal}10)` : `rgba(210,218,228,${.10 * fill})`,
        border: `1.5px solid ${col}`, borderRadius: 3, boxShadow: isE && glowE > 0 ? `0 0 ${26 * glowE}px ${C.teal}` : undefined}} />);
    }
  });

  // 柱顶读数：東（c1）→ 5m（“五万，第二”）→ 立直
  const tVal: Record<number, number> = {[I_E]: c1 + .1, [I_5M]: ph('S18', '打五万'), [I_RE]: ph('S18', '第二') + .5};
  const vals = [I_E, I_5M, I_RE].map((i) => {
    const k = LEGAL.indexOf(i); const h = hOf(QM[i]);
    return <Txt key={i} x={xOf(k)} y={BASE1 - h - 32} size={i === I_E ? 26 : 22} mono color={i === I_E ? C.teal : C.ivory}
      o={ramp(t, tVal[i], .4) * (1 - ramp(t, c2 - .4, .3))}>{VAL[i]}</Txt>;
  });

  // ---------- 第二拍：斜俯视牌桌 ----------
  const tb = ramp(t, c2 + .1, .9);
  const TY0 = 520, TY1 = 820, TX0a = 700, TX1a = 1220, TX0b = 470, TX1b = 1450;
  const SL = {x0: 700, x1: 1220, y0: 382, y1: 500};
  const colW = (SL.x1 - SL.x0) / 34;
  const sliceUp = ramp(t, c2 + .5, .9);
  const red5 = ramp(t, ph('S18', '对家最可能在'), .5); // “对家最可能在等的”
  const lead = ramp(t, ph('S18', '能在等的'), .5);
  const badges = ramp(t, ph('S18', '等的'), .5); // “正是五万”
  const maxW = Math.max(...WAIT);
  const handW = 54, handGap = 4;
  const handX = (j: number) => 960 - (14 * (handW + handGap)) / 2 + (handW + handGap) * (j + .5);
  const x5 = SL.x0 + colW * (I_5M + .5);

  return (
    <>
      <Hud stage={2} step={t < c2 ? 3 : t < D - 3 ? 4 : 5} o={1 - ramp(t, D - 1.8, 1.2)} />
      {/* 第一拍：种子标签 */}
      {['S1', 'S2', 'S3'].map((s, r) => (
        <Txt key={s} x={X0 - 60} y={lerp(rowBase[r], BASE1, merge) - 30} size={22} mono color={C.hud} o={ramp(t, .3 + r * .35, .4) * (1 - avg)}>{s}</Txt>
      ))}
      <Txt x={X0 - 60} y={lerp(BASE1 - 30, 236, p2)} size={22} mono color={C.ivory} o={avg * lerp(1, .5, p2)}>M00</Txt>
      <Txt x={X0 - 60} y={BASE1 + 2} size={21} mono color={C.hud} o={avg * (1 - ramp(t, c2 - .4, .3))}>raw_weighted_mean</Txt>
      {/* 基线 */}
      {[0, 1, 2].map((r) => (
        <div key={r} style={{position: 'absolute', left: X0 - 10, top: lerp(rowBase[r], BASE1, merge), width: X1 - X0 + 20, height: 1.2, background: C.line,
          opacity: ramp(t, .3 + r * .35, .4) * (r === 2 ? 1 : 1 - merge) * (1 - ramp(t, c2 - .4, .3))}} />
      ))}
      <div style={{position: 'absolute', left: X0 - 10, top: base, width: X1 - X0 + 20, height: 1.2, background: C.line, opacity: p2 * .5}} />
      {bars}
      {vals}
      {/* 动作名 */}
      {LEGAL.map((i, k) => (
        <Txt key={i} x={xOf(k)} y={lerp(BASE1 + 34, 284, p2)} size={lerp(20, 15, p2)} color={i === I_E && avg > .5 ? C.teal : C.dim} o={ramp(t, .6, .5) * lerp(1, .7, p2)}>{tileLabel(L[i])}</Txt>
      ))}

      {/* 牌桌（斜俯视扁平线描） */}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: tb}}>
        <polygon points={`${TX0a},${TY0} ${TX1a},${TY0} ${TX1b},${TY1} ${TX0b},${TY1}`} fill="rgba(210,218,228,.035)" stroke={C.line} strokeWidth={1.4} />
        <polygon points={`${lerp(TX0a, TX0b, .32)},${lerp(TY0, TY1, .32)} ${lerp(TX1a, TX1b, .32)},${lerp(TY0, TY1, .32)} ${lerp(TX1a, TX1b, .62)},${lerp(TY0, TY1, .62)} ${lerp(TX0a, TX0b, .62)},${lerp(TY0, TY1, .62)}`}
          fill="none" stroke={C.dim} strokeWidth={1} strokeDasharray="4 6" />
      </svg>
      {/* 对家盖着的 13 张（远端，压扁） */}
      {Array.from({length: 13}, (_, j) => (
        <div key={j} style={{position: 'absolute', left: 760 + j * 31, top: 508, width: 28, height: 26, opacity: tb,
          background: C.grey, border: `1.2px solid ${C.dim}`, borderRadius: 3}} />
      ))}
      {/* 读牌薄片：竖在对家牌后面 */}
      <div style={{position: 'absolute', left: SL.x0, top: SL.y1 - (SL.y1 - SL.y0) * sliceUp, width: SL.x1 - SL.x0, height: (SL.y1 - SL.y0) * sliceUp,
        opacity: sliceUp, border: `1.2px solid ${C.glassEdge}`, background: 'rgba(210,218,228,.05)', overflow: 'hidden'}}>
        {WAIT.map((p, j) => {
          const isR = j === I_5M;
          const a = .08 + .62 * Math.sqrt(p / maxW);
          return <div key={j} style={{position: 'absolute', left: j * colW + 1, bottom: 0, width: colW - 2, height: '100%',
            background: isR && red5 > 0 ? `rgba(200,68,60,${lerp(a * .7, .9, red5)})` : `rgba(230,232,236,${a * .55})`}} />;
        })}
      </div>
      {/* 薄片底部花色分组小字 */}
      {[['m', 0, 8], ['p', 9, 17], ['s', 18, 26], ['字', 27, 33]].map(([s, a, b]) => (
        <Txt key={s as string} x={SL.x0 + colW * (((a as number) + (b as number)) / 2 + .5)} y={SL.y1 - 14} size={21} mono={s !== '字'} color={C.hud} o={sliceUp * .8}>{s}</Txt>
      ))}
      <Txt x={SL.x0 - 14} y={SL.y0 + 50} size={21} color={C.hud} align="right" o={sliceUp}>{'对家读牌'}</Txt>
      {/* 引线：5m 列 → 标注 */}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: lead}}>
        <polyline points={`${x5},${SL.y0 + 4} ${x5},${SL.y0 - 34} ${lerp(x5, 1330, lead)},${SL.y0 - 34}`} fill="none" stroke={C.red} strokeWidth={1.5} />
        <circle cx={x5} cy={SL.y0 + 4} r={3} fill={C.red} />
      </svg>
      <Txt x={1345} y={SL.y0 - 34} size={26} align="left" color={C.ivory} o={lead}>
        {'对家最可能在等：'}<span style={{fontFamily: MONO, color: C.red}}>五万 16.04%</span>
      </Txt>

      {/* 我方手牌（近端） */}
      {HAND14.map((c, j) => (
        <FlatTile key={j} code={c} x={handX(j)} y={770} w={handW} o={tb * (badges > 0 && c !== '5m' && !(c === 'E' && j === 12) ? lerp(1, .55, badges) : 1)}
          edge={c === '5m' && badges > 0 ? C.red : C.line} />
      ))}
      {/* 角标：5m 16.06%（暗红）、東 0.01% */}
      <div style={{position: 'absolute', left: handX(0) - 44, top: 700, width: 88, textAlign: 'center', opacity: badges,
        fontFamily: MONO, fontSize: 20, color: C.ivory, background: `${C.red}cc`, borderRadius: 4, padding: '2px 0'}}>16.06%</div>
      <div style={{position: 'absolute', left: handX(12) - 40, top: 700, width: 80, textAlign: 'center', opacity: badges,
        fontFamily: MONO, fontSize: 20, color: C.ivory, border: `1.2px solid ${C.dim}`, borderRadius: 4, padding: '1px 0'}}>0.01%</div>
      <Txt x={handX(13) + 50} y={720} size={21} color={C.hud} align="left" o={badges}>{'危险度'}</Txt>

      <Corner text="真实推理输出 · M00 / BeliefNet FP16 ONNX" o={ramp(t, .6, .5)} />
    </>
  );
};
