// S05 一种牌，一个格子：34 种线描牌排成横轴 → 下方 34 个空格子 → 手牌飞落 → 扩散波扫过点亮（東 = 2 张，亮度两倍）
import React from 'react';
import {C, Txt, Hud, FlatTile, ALL34, HAND14, ramp, win, spread, easeOut, cue, shotDur, lerp, clamp01, MONO} from '../kit';

// —— 旁白节拍：按字数比例估算 b_parts 起点（镜内秒）——
const PARTS = ['第一步，', '让机器看懂牌。', '麻将一共三十四种牌，', '那就排成三十四个格子。', '手里有哪张，', '哪个格子就亮。'];
const T0 = cue('S05', 0), SPAN = 9.333;
const N_CH = PARTS.reduce((s, p) => s + p.length, 0);
const P = PARTS.map((_, k) => T0 + SPAN * PARTS.slice(0, k).reduce((s, p) => s + p.length, 0) / N_CH);
// P ≈ [0.60, 1.43, 2.88, 4.95, 7.23, 8.47]

// —— 横轴布局：34 格 + 3 个组间空格 = 37 槽 ——
const X0 = 150, X1 = 1770, SLOT = (X1 - X0) / 37;
const slotOf = (i: number) => i + (i >= 9 ? 1 : 0) + (i >= 18 ? 1 : 0) + (i >= 27 ? 1 : 0);
const xOf = (i: number) => X0 + slotOf(i) * SLOT + SLOT / 2;
const AXIS_Y = 470, CELL_Y = 566, CELL = 36, HAND_Y = 250, HAND_W = 52, HAND_GAP = 62;
const COUNT = ALL34.map((c) => HAND14.filter((h) => h === c).length);
const idxOf = (c: string) => ALL34.indexOf(c);

// 飞行：第 k 张手牌
const tFly = (k: number) => P[4] - .2 + k * .07;
const FLY = .55;
// 点亮波：从左往右扫（距离 = 槽位）
const tWave = P[5] - .15, WAVE_V = 30;

export const S05_claude: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S05');
  const handX0 = 960 - (HAND14.length - 1) * HAND_GAP / 2;
  const seen: Record<string, number> = {};
  return (
    <>
      <Hud stage={1} step={0} o={ramp(t, .3, .6) * win(t, 0, D + 1)} />

      {/* 1. 我方手牌（“让机器看懂牌”） */}
      {HAND14.map((c, k) => {
        const dup = seen[c] ?? 0; seen[c] = dup + 1;
        const appear = easeOut((t - P[1] - k * .035) / .45);
        const f = clamp01((t - tFly(k)) / FLY);
        const fx = easeOut(f), fy = f * f * (3 - 2 * f);
        const i = idxOf(c);
        const x = lerp(handX0 + k * HAND_GAP, xOf(i) + dup * 6, fx);
        const y = lerp(HAND_Y + (1 - appear) * -24, CELL_Y - 2 - dup * 6, fy);
        const w = lerp(HAND_W, 26, fx);
        // 落进格子后等扫描波经过再被“吸收”
        const absorbed = spread(t, tWave, slotOf(i), WAVE_V, .3);
        const o = appear * (f >= 1 ? lerp(.55, 0, absorbed) : 1);
        return o > 0.002 ? <FlatTile key={k} code={c} x={x} y={y} w={w} o={o} edge={C.ivory} /> : null;
      })}

      {/* 2. 34 种牌的横轴（“三十四种牌”）：从左到右程序化扩散出现 */}
      {ALL34.map((c, i) => {
        const a = spread(t, P[2], slotOf(i), 26, .35);
        const lit = COUNT[i] > 0 ? spread(t, tWave, slotOf(i), WAVE_V, .35) : 0;
        return a > 0.002 ? <FlatTile key={c} code={c} x={xOf(i)} y={AXIS_Y + (1 - a) * 14} w={34} o={a * lerp(.55, 1, lit)} edge={lit > 0 ? C.ivory : C.line} /> : null;
      })}

      {/* 3. 每种牌下面一个格子（“三十四个格子”）+ 扫描波点亮（“哪个格子就亮”） */}
      {ALL34.map((c, i) => {
        const a = spread(t, P[3] + .1, slotOf(i), 26, .35);
        if (a <= 0.002) return null;
        const wave = spread(t, tWave, slotOf(i), WAVE_V, .35);
        const n = COUNT[i];
        const fill = n * .42 * wave;                 // 1 张 .42，2 张（東）.84：亮度两倍
        const pass = Math.max(0, 1 - Math.abs(t - tWave - slotOf(i) / WAVE_V - .12) / .18); // 波前经过时描边轻跳一下
        return (
          <React.Fragment key={c}>
            <div style={{position: 'absolute', left: xOf(i) - CELL / 2, top: CELL_Y - CELL / 2, width: CELL, height: CELL, opacity: a,
              borderRadius: 4, border: `1.5px solid ${n && wave > 0 ? C.ivory : C.line}`,
              background: `rgba(237,230,214,${(fill + pass * .06).toFixed(3)})`, transform: `scale(${lerp(.6, 1, a)})`}} />
            <Txt x={xOf(i)} y={CELL_Y + 1} size={18} mono weight={600} o={wave * (n ? 1 : .55)} color={n ? C.bg : C.dim}>{String(n)}</Txt>
          </React.Fragment>
        );
      })}

      {/* 4. 横轴下方字卡 34 */}
      {(() => {
        const b = ramp(t, P[3] + .9, .7);
        return (
          <>
            <div style={{position: 'absolute', left: X0 + SLOT / 2 - CELL / 2, top: 624, width: (X1 - X0 - SLOT) * b + CELL, height: 1.5, background: C.line, opacity: b ? 1 : 0}} />
            {[X0 + SLOT / 2 - CELL / 2, X1 - SLOT / 2 + CELL / 2].map((x, k) => (
              <div key={k} style={{position: 'absolute', left: x - .75, top: 616, width: 1.5, height: 16, background: C.line, opacity: k ? clamp01(b * 3 - 2) : b}} />
            ))}
            <div style={{position: 'absolute', left: 960 - 200, top: 668, width: 400, textAlign: 'center', fontFamily: MONO, fontSize: 64, color: C.ivory,
              opacity: ramp(t, P[3] + 1.3, .5), fontVariantNumeric: 'tabular-nums'}}>34</div>
          </>
        );
      })()}
    </>
  );
};
