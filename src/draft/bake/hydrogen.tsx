// S05 一种牌，一个格子（34 种牌横轴 + 对应空格子 + HAND14 飞落 + 程序化扩散点亮，東两倍亮度）
import React from 'react';
import {C, Txt, Hud, FlatTile, ALL34, HAND14, ramp, win, spread, cue, shotDur, clamp01, ease, lerp} from '../kit';

const X0 = 135, X1 = 1785;
const SLOTS = 37; // 9m + gap + 9p + gap + 9s + gap + 7字
const SLOT = (X1 - X0) / SLOTS;
const TILE_W = 38, TILE_H = TILE_W * 1.34;
const HAND_W = 46, HAND_GAP = 56;
const HAND_Y = 235, AXIS_Y = 440, CELL_Y = 535;

// 组间留一格空：1m..9m | 1p..9p | 1s..9s | 東南西北白發中
const slotOf = (i: number) => i + (i >= 9 ? 1 : 0) + (i >= 18 ? 1 : 0) + (i >= 27 ? 1 : 0);
const xOf = (i: number) => X0 + (slotOf(i) + 0.5) * SLOT;
const handX = (k: number) => 960 + (k - (HAND14.length - 1) / 2) * HAND_GAP;

// 统计手牌中每种牌的张数（東 = 2，其余有牌格 = 1，无牌格 = 0）
const HAND_COUNTS: Record<string, number> = {};
for (const c of HAND14) HAND_COUNTS[c] = (HAND_COUNTS[c] ?? 0) + 1;

// 记录每张手牌是同种牌的第几张（用于两张東错开落入叠影）
const HAND_DUP_INDEX = HAND14.map((c, k) => HAND14.slice(0, k).filter((x) => x === c).length);

export const S05_hydrogen: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S05');
  const t0 = cue('S05', 0); // 镜内旁白起点（~0.6s）

  // 对齐旁白节拍："第一步，让机器看懂牌。| 麻将一共三十四种牌，| 那就排成三十四个格子。| 手里有哪张，| 哪个格子就亮。"
  const tHand = 0.25;
  const tAxis = t0 + 2.0;
  const tCells = t0 + 4.1;
  const tFly = t0 + 5.9;
  const tLight = t0 + 7.5;

  const waveSpeed = 28;
  const waveDur = 0.36;

  return (
    <>
      <Hud stage={1} step={0} o={win(t, 0, D + 1, 0.3, 0.4)} />

      {/* 34 种牌线描横轴 + 下方对应格子 */}
      {ALL34.map((code, i) => {
        const slot = slotOf(i);
        const x = xOf(i);
        const count = HAND_COUNTS[code] ?? 0;
        const isDouble = count >= 2;

        // 程序化扩散：横轴图标与空格子依次铺开
        const axisIn = spread(t, tAxis, slot, 26, 0.32);
        const cellIn = spread(t, tCells, slot, 26, 0.35);

        // 程序化扩散点亮（局部时间 = clamp(t - tLight - dist / speed)）
        const localT = clamp01((t - tLight - slot / waveSpeed) / waveDur);
        const lit = count > 0 ? spread(t, tLight, slot, waveSpeed, waveDur) : 0;
        const scanPulse = clamp01(1 - Math.abs((t - tLight - slot / waveSpeed) / 0.14)) * (t >= tLight ? 1 : 0);

        // 亮格填充亮度：東（2张）为普通亮格（1张）的两倍
        const fillOpacity = count > 0 ? (isDouble ? 0.48 : 0.24) * lit : 0;
        const frameDim = count === 0 && lit === 0 ? lerp(1, 0.72, localT) : 1;

        return (
          <React.Fragment key={code}>
            {/* 横轴线描牌图标 */}
            <FlatTile
              code={code}
              x={x}
              y={AXIS_Y + (1 - axisIn) * 14}
              w={TILE_W}
              o={axisIn}
              edge={lit > 0.2 ? C.ivory : C.line}
            />

            {/* 牌下方的空格子 */}
            <div
              style={{
                position: 'absolute',
                left: x - TILE_W / 2,
                top: CELL_Y - TILE_H / 2 + (1 - cellIn) * 12,
                width: TILE_W,
                height: TILE_H,
                opacity: cellIn * frameDim,
                borderRadius: TILE_W * 0.12,
                border: `${isDouble && lit > 0.1 ? 2 : 1.3}px solid ${lit > 0.05 ? C.ivory : scanPulse > 0.1 ? C.ivory : C.glassEdge}`,
                background: C.glass,
                boxShadow: isDouble && lit > 0.05 ? `0 0 ${20 * lit}px ${C.line}` : undefined,
                overflow: 'hidden',
              }}
            >
              {/* 点亮填充层：只用 C.ivory，通过 opacity 精确拉开 1x / 2x 亮度 */}
              {fillOpacity > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: C.ivory,
                    opacity: fillOpacity,
                  }}
                />
              )}
              {/* 扩散波扫过时的微弱边缘提示 */}
              {scanPulse > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: C.ivory,
                    opacity: scanPulse * 0.14,
                  }}
                />
              )}
            </div>
          </React.Fragment>
        );
      })}

      {/* 我方手牌 HAND14：先出现在上方，随后一张张飞下来落进对应格子 */}
      {HAND14.map((code, k) => {
        const idx = ALL34.indexOf(code);
        const dup = HAND_DUP_INDEX[k];
        const appear = ramp(t, tHand + k * 0.07, 0.35);

        const tf = tFly + k * 0.11;
        const fly = ease(clamp01((t - tf) / 0.42));
        const settleFade = ramp(t, tf + 0.42, 0.25);

        const sx = handX(k);
        const sy = HAND_Y + (1 - appear) * 14;
        const tx = xOf(idx) + dup * 2;
        const ty = CELL_Y - dup * 2;

        // 抛物线弧度微抬 + 平滑插值落位
        const arc = Math.sin(fly * Math.PI) * -28;
        const x = lerp(sx, tx, fly);
        const y = lerp(sy, ty, fly) + arc;
        const w = lerp(HAND_W, TILE_W - 4, fly);
        const opacity = appear * lerp(1, 0.42, settleFade);

        return (
          <FlatTile
            key={`hand-${k}`}
            code={code}
            x={x}
            y={y}
            w={w}
            o={opacity}
            edge={C.ivory}
          />
        );
      })}

      {/* 横轴下方字卡 34 */}
      <Txt x={960} y={675} size={64} mono color={C.ivory} o={ramp(t, tAxis + 0.5, 0.5)}>
        34
      </Txt>
    </>
  );
};
