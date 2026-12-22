// S05 一种牌，一个格子（分镜 v5.1：34 格横轴 + 手牌逐张落格 + 程序化扩散点亮 + 東 双倍亮度）
import React from 'react';
import {
  C, Txt, Pill, Hud, FlatTile, ALL34, HAND14,
  ramp, win, spread, easeOut, cue, shotDur, clamp01, lerp,
} from '../kit';

// 横轴布局：34 种牌 + 3 个组间空 = 37 个槽位，左右对称居中
const SLOT = 45;
const X0 = (1920 - 37 * SLOT) / 2;
const TILE_W = 40;
const CELL_W = 40;
const CELL_H = 56;
const AXIS_Y = 516;
const CELL_Y = 594;
const GROUP_LABEL_Y = 468;
const COUNT_Y = 650;
const CARD34_Y = 738;

// 上方我方手牌停放排（14 张）
const HAND_W = 50;
const HAND_STEP = 66;
const HAND_Y = 248;
const HAND_X0 = 960 - ((HAND14.length - 1) * HAND_STEP) / 2;

const slotOf = (i: number) => i + (i >= 9 ? 1 : 0) + (i >= 18 ? 1 : 0) + (i >= 27 ? 1 : 0);
const xOf = (i: number) => X0 + (slotOf(i) + 0.5) * SLOT;
const handX = (k: number) => HAND_X0 + k * HAND_STEP;

const GROUPS: Array<{label: string; a: number; b: number}> = [
  {label: '万', a: 0, b: 8},
  {label: '筒', a: 9, b: 17},
  {label: '索', a: 18, b: 26},
  {label: '字', a: 27, b: 33},
];

// 预先计算 HAND14 每张牌对应的横轴索引、落入次序（第 1 张 / 第 2 张）及各格总张数
const TOTAL_COUNT = new Array(34).fill(0);
const HAND_META = HAND14.map((code, k) => {
  const idx = ALL34.indexOf(code);
  const hitOrder = TOTAL_COUNT[idx] + 1;
  TOTAL_COUNT[idx] = hitOrder;
  return {code, k, idx, hitOrder};
});

// 各格对应的手牌下标列表（用于逐张触发局部扩散点亮）
const HITS_BY_CELL: number[][] = Array.from({length: 34}, () => []);
HAND_META.forEach((m) => HITS_BY_CELL[m.idx].push(m.k));

const EAST_IDX = ALL34.indexOf('E');

export const S05_helium: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S05');
  // 旁白起点 t≈0.6s，总长 9.333s：
  // "第一步，让机器看懂牌。"          0.00–0.24
  // "麻将一共三十四种牌，"            0.24–0.46
  // "那就排成三十四个格子。"          0.46–0.71
  // "手里有哪张，哪个格子就亮。"      0.71–1.00
  const t0 = cue('S05', 0);
  const span = 9.333;
  const beat = (ratio: number) => t0 + span * ratio;

  const tHandIn = Math.max(0.15, t0 + 0.05);
  const tAxis = beat(0.22);       // 34 种牌图标从左到右扩散出现
  const tCells = beat(0.45);      // 34 个空格子从左到右扩散生成
  const tCard34 = beat(0.58);     // 横轴下方字卡 34
  const tFlyStart = beat(0.66);   // 手牌开始一张张飞入对应格子
  const flyGap = 0.135;           // 相邻两张起飞间隔
  const flyDur = 0.42;            // 单张飞行耗时
  const landTime = (k: number) => tFlyStart + k * flyGap + flyDur;

  // 扫描激活波（从左到右扫过 34 格，表达程序化扩散）
  const waveSpeed = 20;
  const tWave = tFlyStart + 0.18;
  const wavePos = (t - tWave) * waveSpeed;
  const scanActive = win(t, tWave, tWave + 34 / waveSpeed + 0.25, 0.15, 0.3);
  const scanX = X0 + clamp01(wavePos / 33) * (xOf(33) - X0);

  // 所有手牌落定时刻
  const tAllLanded = landTime(HAND14.length - 1);

  return (
    <>
      <Hud stage={1} step={0} o={win(t, 0, D + 1)} />

      {/* 组别细标与括线（万 / 筒 / 索 / 字） */}
      {GROUPS.map((g, gi) => {
        const ga = xOf(g.a) - TILE_W / 2;
        const gb = xOf(g.b) + TILE_W / 2;
        const go = spread(t, tAxis + 0.15, gi * 5, 22, 0.4);
        return (
          <React.Fragment key={g.label}>
            <div
              style={{
                position: 'absolute',
                left: ga,
                top: GROUP_LABEL_Y + 14,
                width: gb - ga,
                height: 1,
                background: C.dim,
                opacity: go,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: ga,
                top: GROUP_LABEL_Y + 14,
                width: 1,
                height: 7,
                background: C.dim,
                opacity: go,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: gb - 1,
                top: GROUP_LABEL_Y + 14,
                width: 1,
                height: 7,
                background: C.dim,
                opacity: go,
              }}
            />
            <Txt
              x={(ga + gb) / 2}
              y={GROUP_LABEL_Y}
              size={18}
              color={C.dim}
              o={go}
            >
              {g.label}
            </Txt>
          </React.Fragment>
        );
      })}

      {/* 34 种牌横轴图标 + 对应空格子 */}
      {ALL34.map((code, i) => {
        const x = xOf(i);
        // 程序化扩散：每格局部时间 = clamp(t - 距离/速度)
        const iconLocal = easeOut(clamp01((t - tAxis - i / 28) / 0.28));
        const cellLocal = easeOut(clamp01((t - tCells - i / 24) / 0.3));

        // 统计当前时刻已经落进该格的牌数 & 每次落入的程序化点亮进度
        const hitKeys = HITS_BY_CELL[i];
        let litLevel = 0; // 0 = 未亮，1 = 单张，2 = 双张（東）
        let landedCount = 0;
        let pulse = 0;
        hitKeys.forEach((k) => {
          const tl = landTime(k);
          const p = easeOut(clamp01((t - tl) / 0.22));
          litLevel += p;
          if (t >= tl) landedCount += 1;
          const rp = clamp01((t - tl) / 0.38);
          if (rp > 0 && rp < 1) pulse = Math.max(pulse, 1 - rp);
        });

        // 邻格传播涟漪（距离 / 速度），不整体淡入
        let ripple = 0;
        HAND_META.forEach((m) => {
          const dist = Math.abs(i - m.idx);
          if (dist > 0 && dist <= 3) {
            const localR = clamp01((t - landTime(m.k) - dist / 16) / 0.24);
            if (localR > 0 && localR < 1) {
              ripple = Math.max(ripple, (1 - localR) * (1 - dist / 4) * 0.45);
            }
          }
        });

        // 激活扫描波经过该格时的局部点亮
        const waveLocal = clamp01((t - tWave - i / waveSpeed) / 0.35);
        const waveHead = waveLocal > 0 && waveLocal < 1 ? Math.sin(waveLocal * Math.PI) : 0;

        const isEast = i === EAST_IDX;
        // 亮度严格按张数：1 张为 0.34，2 张（東）为 0.68（整整两倍）
        const fillOpacity = clamp01(litLevel * 0.34);
        const borderOpacity = Math.max(cellLocal * 0.55, litLevel > 0 ? clamp01(0.7 + litLevel * 0.15) : 0, ripple, waveHead * 0.5);
        const isLit = litLevel > 0.02;
        const iconEdge = isLit ? C.ivory : C.line;

        return (
          <React.Fragment key={code}>
            {/* 横轴牌面图标（扁平线描） */}
            <FlatTile
              code={code}
              x={x}
              y={AXIS_Y + (1 - iconLocal) * 14}
              w={TILE_W}
              o={iconLocal * (litLevel > 0 ? 1 : 0.72)}
              edge={iconEdge}
            />

            {/* 牌与格子之间的短刻度连线 */}
            <div
              style={{
                position: 'absolute',
                left: x - 0.5,
                top: AXIS_Y + (TILE_W * 1.34) / 2 + 4,
                width: 1,
                height: CELL_Y - CELL_H / 2 - (AXIS_Y + (TILE_W * 1.34) / 2) - 8,
                background: isLit ? C.ivory : C.dim,
                opacity: cellLocal * (isLit ? 0.75 : 0.45),
              }}
            />

            {/* 空格子主体（底座 + 实心亮度层 + 双层描边） */}
            <div
              style={{
                position: 'absolute',
                left: x - CELL_W / 2,
                top: CELL_Y - CELL_H / 2 + (1 - cellLocal) * 18,
                width: CELL_W,
                height: CELL_H,
                borderRadius: 4,
                background: C.glass,
                border: `${isEast && litLevel > 1.2 ? 2 : 1.5}px solid ${isLit ? C.ivory : C.glassEdge}`,
                opacity: borderOpacity,
                overflow: 'hidden',
              }}
            >
              {/* 亮度填充层：纯 C.ivory，1 张 = 0.34，東（2 张）= 0.68 */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: C.ivory,
                  opacity: fillOpacity,
                }}
              />
              {/* 扫描波经过格内的轻微亮带 */}
              {waveHead > 0.01 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: C.ivory,
                    opacity: waveHead * 0.16,
                  }}
                />
              )}
              {/* 東 落满两张时内部叠一层细框，强化双倍结构 */}
              {isEast && litLevel > 1.1 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 4,
                    borderRadius: 2,
                    border: `1px solid ${C.ivory}`,
                    opacity: clamp01(litLevel - 1) * 0.85,
                  }}
                />
              )}
            </div>

            {/* 落格瞬间外扩脉冲细框 */}
            {pulse > 0.01 && (
              <div
                style={{
                  position: 'absolute',
                  left: x - CELL_W / 2,
                  top: CELL_Y - CELL_H / 2,
                  width: CELL_W,
                  height: CELL_H,
                  borderRadius: 4,
                  border: `1.5px solid ${C.ivory}`,
                  transform: `scale(${lerp(1, 1.38, 1 - pulse)})`,
                  opacity: pulse * (isEast && landedCount === 2 ? 0.85 : 0.55),
                }}
              />
            )}

            {/* 格底等宽计数：未亮 0 / 单张 1 / 東 2 */}
            <Txt
              x={x}
              y={COUNT_Y}
              size={18}
              mono
              weight={landedCount >= 2 ? 700 : 500}
              color={landedCount > 0 ? C.ivory : C.dim}
              o={waveLocal > 0 ? clamp01(cellLocal * (landedCount > 0 ? 1 : 0.45 + 0.35 * waveLocal)) : cellLocal * 0.35}
            >
              {String(landedCount)}
            </Txt>
          </React.Fragment>
        );
      })}

      {/* 极克制的从左到右程序化扫描细线 */}
      {scanActive > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: scanX,
            top: AXIS_Y - 40,
            width: 1.5,
            height: CELL_Y - AXIS_Y + 78,
            background: C.ivory,
            opacity: scanActive * 0.32,
          }}
        />
      )}

      {/* 上方我方手牌停放槽（起飞后留极淡虚线框，交代来源去向） */}
      {HAND_META.map((m) => {
        const startX = handX(m.k);
        const slotO = spread(t, tHandIn, m.k, 30, 0.32);
        const tLeave = tFlyStart + m.k * flyGap;
        const left = clamp01((t - tLeave) / 0.12);
        return (
          <div
            key={`slot-${m.k}`}
            style={{
              position: 'absolute',
              left: startX - HAND_W / 2,
              top: HAND_Y - (HAND_W * 1.34) / 2,
              width: HAND_W,
              height: HAND_W * 1.34,
              borderRadius: HAND_W * 0.12,
              border: `1px dashed ${C.dim}`,
              opacity: slotO * lerp(0, 0.5, left),
            }}
          />
        );
      })}

      {/* 我方手牌（HAND14）停放 → 逐张弧线飞落对应格子 */}
      {HAND_META.map((m) => {
        const inO = spread(t, tHandIn, m.k, 28, 0.32);
        const startX = handX(m.k);
        const endX = xOf(m.idx);
        const tStart = tFlyStart + m.k * flyGap;
        const rawP = (t - tStart) / flyDur;
        const p = clamp01(rawP);

        // 起飞前先微抬起，随后柔和抛物线飞入目标格子
        const lift = win(t, tStart - 0.12, tStart + 0.08, 0.08, 0.08);
        const ep = easeOut(p);
        const x = lerp(startX, endX, ep);
        const arc = Math.sin(p * Math.PI) * -28;
        const y = lerp(HAND_Y - lift * 8, CELL_Y, p * p) + arc;
        const w = lerp(HAND_W, CELL_W, ep);
        const fadeOut = rawP >= 0.88 ? clamp01(1 - (rawP - 0.88) / 0.18) : 1;

        if (fadeOut <= 0.01) return null;
        return (
          <FlatTile
            key={`hand-${m.k}`}
            code={m.code}
            x={x}
            y={y}
            w={w}
            o={inO * fadeOut}
            edge={p > 0 ? C.ivory : C.line}
          />
        );
      })}

      {/* 東 ×2 简短提示胶囊（落定两张后出现） */}
      <Pill
        x={xOf(EAST_IDX)}
        y={698}
        color={C.ivory}
        size={18}
        o={ramp(t, tAllLanded + 0.1, 0.38)}
      >
        {'東 ×2'}
      </Pill>

      {/* 横轴下方主字卡：34 */}
      <Txt
        x={960}
        y={CARD34_Y}
        size={64}
        mono
        color={C.ivory}
        o={ramp(t, tCard34, 0.45)}
      >
        {'34'}
      </Txt>
    </>
  );
};
