// S12 造一双天眼（S06 同斜角 1012×34 矩阵 + 底部金色 +51 薄片与 4× 放大框 + 三家翻牌扩散流入 + 牌山锁扣 + 金色天眼立约定）
import React from 'react';
import {ph, 
  C,
  Corner,
  H,
  Hud,
  Pill,
  Txt,
  W,
  clamp01,
  cue,
  ease,
  easeOut,
  lerp,
  ramp,
  shot,
  shotDur,
  spread,
  win,
  at,
} from '../kit';

// ---------- S06 同斜角 3D 平行投影几何（1012 × 34 主矩阵 + 底部 51 行金色切片） ----------
const OX = 642;
const OY = 242;
const UX = 374; // 34 列前缘横向向量
const UY = 36;
const VX = 84; // 玻璃厚度景深向量
const VY = -54;

const H_MAIN = 392; // 1012 行视觉高度
const H_GOLD = 22; // 51 行真实比例薄度（51 / 1012 ≈ 5.04%）
const SEAM_GAP = 2;

const proj = (u: number, v: number, z: number): [number, number] => [
  OX + u * UX + v * VX,
  OY + u * UY + v * VY + z,
];

const poly = (pts: ReadonlyArray<readonly [number, number]>) =>
  pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

// S06 四组玻璃分层（v5.1 #6：顶组手牌暖白，其余三组三档灰白玻璃明度）
const MATRIX_GROUPS: ReadonlyArray<{
  z0: number;
  z1: number;
  fill: string;
  topOp: number;
  frontOp: number;
  sideOp: number;
  edge: string;
}> = [
  {z0: 0, z1: 72, fill: C.ivory, topOp: 0.16, frontOp: 0.13, sideOp: 0.08, edge: C.ivory},
  {z0: 72, z1: 196, fill: C.ivory, topOp: 0.1, frontOp: 0.085, sideOp: 0.055, edge: C.glassEdge},
  {z0: 196, z1: 294, fill: C.ivory, topOp: 0.07, frontOp: 0.058, sideOp: 0.038, edge: C.glassEdge},
  {z0: 294, z1: H_MAIN, fill: C.ivory, topOp: 0.05, frontOp: 0.036, sideOp: 0.024, edge: C.dim},
];

// 三家各 13 张暗牌的示意分布（本局真实暗牌未公开；画面已标“牌面为示意”）
const SEATS: ReadonlyArray<{
  name: string;
  yLeft: number;
  yZoom: number;
  slots: ReadonlyArray<number>;
}> = [
  {
    name: '上家',
    yLeft: 248,
    yZoom: 524,
    slots: [0, 1, 2, 10, 11, 12, 18, 19, 20, 28, 28, 31, 31],
  },
  {
    name: '对家',
    yLeft: 344,
    yZoom: 612,
    slots: [2, 3, 5, 6, 12, 13, 14, 21, 22, 23, 29, 29, 32],
  },
  {
    name: '下家',
    yLeft: 440,
    yZoom: 700,
    slots: [1, 2, 3, 9, 10, 11, 15, 16, 17, 24, 25, 26, 33],
  },
];

// 预计算每家 34 格计数（0 / 1 / 2），严格纯静态数据、无 hook
const SEAT_COUNTS: ReadonlyArray<ReadonlyArray<number>> = SEATS.map((seat) => {
  const arr = new Array<number>(34).fill(0);
  for (const s of seat.slots) arr[s] += 1;
  return arr;
});

const MERGED_COUNTS: ReadonlyArray<number> = new Array<number>(34)
  .fill(0)
  .map((_, c) => SEAT_COUNTS[0][c] + SEAT_COUNTS[1][c] + SEAT_COUNTS[2][c]);

// 左区几何：三家暗牌 + 下方牌山
const LEFT_LABEL_X = 104;
const TILE_START_X = 196;
const TILE_STEP = 24;
const TILE_W = 20;
const TILE_H = 34;
const HAND_END_X = TILE_START_X + 12 * TILE_STEP + TILE_W / 2; // 494

const WALL_X0 = 194;
const WALL_Y = 648;
const WALL_COLS = 11;
const WALL_STEP = 26;
const WALL_W = 22;
const WALL_H = 34;
const WALL_CX = WALL_X0 + ((WALL_COLS - 1) * WALL_STEP) / 2; // 324
const BARRIER_X = 536;

// 右区几何：手绘线描天眼 + 4× 放大检视框
const EYE_CX = 1528;
const EYE_CY = 250;
const ZOOM_X = 1246;
const ZOOM_Y = 472;
const ZOOM_W = 574;
const ZOOM_H = 280;
const GRID_X0 = 1344;

const zoomCellX = (col: number) => {
  const groupGap = (col >= 9 ? 8 : 0) + (col >= 18 ? 8 : 0) + (col >= 27 ? 8 : 0);
  return GRID_X0 + col * 12.6 + groupGap;
};

// 二次贝塞尔求点（用于流动金色格子）
const bezier2 = (
  p0: readonly [number, number],
  p1: readonly [number, number],
  p2: readonly [number, number],
  u: number,
): [number, number] => {
  const m = 1 - u;
  return [
    m * m * p0[0] + 2 * m * u * p1[0] + u * u * p2[0],
    m * m * p0[1] + 2 * m * u * p1[1] + u * u * p2[1],
  ];
};

// 三家手牌 → 金色 +51 切片左缘的流线定义
const FLOW_PATHS: ReadonlyArray<{
  p0: readonly [number, number];
  p1: readonly [number, number];
  p2: readonly [number, number];
}> = SEATS.map((seat, idx) => ({
  p0: [HAND_END_X + 14, seat.yLeft],
  p1: [576, lerp(seat.yLeft, OY + H_MAIN + SEAM_GAP + 6 + idx * 6, 0.55)],
  p2: [OX - 4, OY + H_MAIN + SEAM_GAP + 4 + idx * 6],
}));

const GROUP_DIVS = [9, 18, 27];

export const S12: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  void frame;

  const s = shot('S12');
  const D = shotDur('S12');

  // 旁白节拍映射（严格用 cue('S12', k) 对齐两条旁白）
  const t0 = ph('S12', '先做个实验'); // 约 0.60s
  const d0 = s.lines[0]?.a_dur ?? 5.6;
  const t1 = ph('S12', '我们在那张'); // 约 6.50s
  const d1 = s.lines[1]?.a_dur ?? 11.067;

  // Line 0: "先做个实验。" | "如果我们作个弊，" | "把三家的手牌直接告诉 AI 呢？"
  const tMat = 0.15;
  const tEyeLine = ph('S12', '如果'); // 约 1.94s：白线描天眼浮现
  const tTease = ph('S12', '三家的手牌'); // 约 3.62s：三家手牌微抬蓄势 + 底部虚线槽预告

  // Line 1: "我们给它多接上五十一行，" | "写着三家此刻的真实手牌。" | "但牌山不给看。" | "我们想知道的是“看透对手”值多少，" | "而不是“预知运气”值多少。"
  const tAttach = t1; // 约 6.50s：金色 51 行切片接入底面
  const tZoom = ph('S12', '五十一行'); // 约 7.83s：4× 放大框展开 + "+51" 字卡
  const tFlip = ph('S12', '写着三家此刻'); // 约 8.82s：三家暗牌翻成金色 + 扩散流进矩阵与放大框
  const tEyeGold = ph('S12', '家此刻的真实'); // 约 9.60s：眼睛填成金色 + 立约定胶囊
  const tWallTry = ph('S12', '实手牌'); // 约 10.93s：牌山试探性微微翻起
  const tLock = ph('S12', '但桌上还没'); // 约 11.59s：“但牌山不给看”→ 线描锁扣咔地锁住
  const tSeeOpp = ph('S12', '因为我们想'); // 约 13.14s：“看透对手”标注
  const tNoLuck = ph('S12', '而不是'); // 约 15.57s：“预知运气”对照标注

  // 动画进度
  const matP = ramp(t, tMat, 0.85);
  const leftP = ramp(t, tMat + 0.35, 0.65);
  const teaseP = ramp(t, tTease, 0.55);
  const attachP = easeOut((t - tAttach) / 0.72);
  // v4 减负：讲“但牌山不给看”时，4× 放大框退到 20%
  const zoomP = ramp(t, tZoom, 0.6) * lerp(1, 0.2, ramp(t, tLock - 0.2, 0.6));
  const eyeDrawP = ramp(t, tEyeLine, 0.85);
  const eyeGoldP = ramp(t, tEyeGold, 0.65);
  const pillP = ramp(t, tEyeGold + 0.25, 0.45);

  // 牌山试探翻起与落锁
  const wallTryRise = ramp(t, tWallTry, 0.45);
  const lockDrop = clamp01((t - tLock) / 0.14);
  const lockImpact = lockDrop * lockDrop; // 砸下加速感
  const lockDt = Math.max(0, t - (tLock + 0.14));
  const lockShake =
    t >= tLock + 0.14 && lockDt < 0.25
      ? Math.sin(lockDt * 46) * Math.exp(-lockDt * 15) * 2.6
      : 0;
  const wallLocked = ramp(t, tLock, 0.18);
  const wallTilt = wallTryRise * (1 - wallLocked);
  const barrierP = easeOut((t - tLock) / 0.22);
  const sparkOp = t >= tLock + 0.1 && t < tLock + 0.38 ? 1 - (t - (tLock + 0.1)) / 0.28 : 0;

  const seeOppP = ramp(t, tSeeOpp, 0.45);
  const noLuckP = ramp(t, tNoLuck, 0.45);

  // 金色 +51 切片垂直滑动偏移
  const goldDy = lerp(64, 0, attachP);
  const zGoldTop = H_MAIN + SEAM_GAP + goldDy;
  const zGoldBot = zGoldTop + H_GOLD;

  // 接缝扫光位置（贴合瞬间一闪而过，无外发光）
  const seamSweepP = clamp01((t - (tAttach + 0.62)) / 0.48);
  const seamSweepOp = seamSweepP > 0 && seamSweepP < 1 ? Math.sin(seamSweepP * Math.PI) : 0;

  // 放大框引线锚点（金色薄片右侧面上下两端 → 放大框左侧上下两角）
  const [gTopBackX, gTopBackY] = proj(1, 1, zGoldTop);
  const [gBotBackX, gBotBackY] = proj(1, 1, zGoldBot);
  const [gTopFrontX, gTopFrontY] = proj(1, 0, zGoldTop);
  const [gBotFrontX, gBotFrontY] = proj(1, 0, zGoldBot);

  // 牌山试探虚线终点（被隔离墙切断）
  const wallProbeStart: [number, number] = [WALL_X0 + WALL_COLS * WALL_STEP + 6, WALL_Y + 6];
  const wallProbeEnd: [number, number] = [
    lerp(wallProbeStart[0], BARRIER_X - 8, wallTryRise),
    lerp(wallProbeStart[1], OY + H_MAIN + SEAM_GAP + 14, wallTryRise * 0.45),
  ];

  // 手绘线描天眼路径长度估计（用于 strokeDashoffset 描画）
  const EYE_PERIM = 360;
  const IRIS_PERIM = 2 * Math.PI * 30;

  return (
    <>
      {/* 常驻 HUD：切至第二段，step=0（天眼）亮起 */}
      <Hud stage={2} step={0} o={win(t, 0, D + 1, 0.45, 0.4)} />

      {/* 主矢量舞台（1920×1080 统一坐标系，纯扁平线描 + 灰白玻璃 + 金色天眼） */}
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
      >
        {/* ==================== 1. 左区：三家暗牌（翻起 → 金色编码格） ==================== */}
        {leftP > 0.005 && (
          <g opacity={leftP}>
            {SEATS.map((seat, sIdx) => {
              const seatFlipT = tFlip + sIdx * 0.42;
              return (
                <g key={seat.name}>
                  {seat.slots.map((_, k) => {
                    const cx = TILE_START_X + k * TILE_STEP;
                    const lift = teaseP * (1 - clamp01((t - seatFlipT) / 0.25)) * 5;
                    const flipP = spread(t, seatFlipT, k, 24, 0.36);
                    // 模拟原地水平翻牌：0→0.5 冷灰收窄至 0，0.5→1 金色展开至 1
                    const flipped = flipP >= 0.5;
                    const sx = Math.max(0.08, Math.abs(Math.cos(flipP * Math.PI)));
                    const cy = seat.yLeft - lift - Math.sin(flipP * Math.PI) * 7;
                    const wCur = TILE_W * sx;

                    return (
                      <g key={k} transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)})`}>
                        <rect
                          x={-wCur / 2}
                          y={-TILE_H / 2}
                          width={wCur}
                          height={TILE_H}
                          rx={2.5}
                          fill={flipped ? C.gold : C.grey}
                          fillOpacity={flipped ? 0.26 : 0.92}
                          stroke={flipped ? C.gold : C.line}
                          strokeWidth={1.4}
                        />
                        {flipped && sx > 0.35 && (
                          <>
                            {/* 翻开后的金色编码信号纹（不编造假牌面，保持抽象统一） */}
                            <line
                              x1={-wCur * 0.28}
                              y1={-6}
                              x2={wCur * 0.28}
                              y2={-6}
                              stroke={C.gold}
                              strokeWidth={1.6}
                              strokeOpacity={0.9}
                            />
                            <line
                              x1={-wCur * 0.28}
                              y1={0}
                              x2={wCur * 0.16}
                              y2={0}
                              stroke={C.gold}
                              strokeWidth={1.6}
                              strokeOpacity={0.75}
                            />
                            <rect
                              x={-wCur * 0.26}
                              y={5}
                              width={wCur * 0.52}
                              height={5}
                              rx={1}
                              fill={C.gold}
                              fillOpacity={0.85}
                            />
                          </>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {/* 左区上下分隔细线 */}
            <line
              x1={LEFT_LABEL_X}
              y1={508}
              x2={HAND_END_X}
              y2={508}
              stroke={C.dim}
              strokeWidth={1}
              strokeOpacity={0.55}
            />
          </g>
        )}

        {/* ==================== 2. 三家手牌 → 金色 +51 薄片扩散流线 ==================== */}
        {SEATS.map((seat, sIdx) => {
          const {p0, p1, p2} = FLOW_PATHS[sIdx];
          const pathD = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
          const seatFlowT = tFlip + sIdx * 0.42 + 0.18;
          const lineP = easeOut((t - seatFlowT) / 0.65);
          const teaseLineOp = teaseP * 0.24 * (1 - lineP);

          return (
            <g key={`flow-${seat.name}`}>
              {/* 预告虚线 */}
              {teaseLineOp > 0.01 && (
                <path
                  d={pathD}
                  fill="none"
                  stroke={C.dim}
                  strokeWidth={1.2}
                  strokeDasharray="5 6"
                  opacity={teaseLineOp}
                />
              )}
              {/* 金色流入主轨迹 */}
              {lineP > 0.005 && (
                <path
                  d={pathD}
                  fill="none"
                  stroke={C.gold}
                  strokeWidth={1.8}
                  strokeOpacity={0.62 * lineP}
                  pathLength={1}
                  strokeDasharray="1"
                  strokeDashoffset={1 - lineP}
                />
              )}
              {/* 沿曲线汇入的金色编码格子（程序化脉冲，纯几何无发光） */}
              {[0, 1, 2, 3, 4].map((m) => {
                const startT = seatFlowT + m * 0.16;
                const u = clamp01((t - startT) / 0.68);
                if (u <= 0.01 || u >= 0.99) return null;
                const [px, py] = bezier2(p0, p1, p2, ease(u));
                const fade = Math.sin(u * Math.PI);
                return (
                  <rect
                    key={m}
                    x={px - 5}
                    y={py - 5}
                    width={10}
                    height={10}
                    rx={1.5}
                    fill={C.gold}
                    fillOpacity={0.92 * fade}
                    stroke={C.ivory}
                    strokeWidth={0.8}
                    strokeOpacity={0.6 * fade}
                  />
                );
              })}
            </g>
          );
        })}

        {/* ==================== 3. 左下：牌山 + 试探翻起 + 线描锁扣“咔”锁住 ==================== */}
        {leftP > 0.005 && (
          <g opacity={leftP}>
            {/* 双层牌山墩（上墩微微错开，保持扁平线描语言） */}
            {Array.from({length: WALL_COLS}).map((_, i) => {
              const bx = WALL_X0 + i * WALL_STEP;
              // 试探翻起时右侧前 5 墩微微抬起倾动，落锁瞬间被压平
              const isProbe = i >= WALL_COLS - 5;
              const localTry = isProbe
                ? spread(t, tWallTry, WALL_COLS - 1 - i, 16, 0.28) * (1 - wallLocked)
                : 0;
              const liftY = localTry * 10;
              const sx = 1 - localTry * 0.26;
              const tileEdge = localTry > 0.15 ? C.ivory : C.line;

              return (
                <g key={`wall-${i}`}>
                  {/* 下层墩 */}
                  <rect
                    x={bx - WALL_W / 2 + 3}
                    y={WALL_Y - WALL_H / 2 + 8}
                    width={WALL_W}
                    height={WALL_H}
                    rx={2.5}
                    fill={C.grey}
                    fillOpacity={0.65}
                    stroke={C.dim}
                    strokeWidth={1.2}
                  />
                  {/* 上层墩 */}
                  <g transform={`translate(${bx}, ${WALL_Y - liftY})`}>
                    <rect
                      x={(-WALL_W * sx) / 2}
                      y={-WALL_H / 2}
                      width={WALL_W * sx}
                      height={WALL_H}
                      rx={2.5}
                      fill={C.grey}
                      fillOpacity={0.96}
                      stroke={tileEdge}
                      strokeWidth={1.5}
                    />
                  </g>
                </g>
              );
            })}

            {/* 牌山向矩阵试探延伸的虚线（被隔离墙一刀截断） */}
            {wallTryRise > 0.01 && (
              <line
                x1={wallProbeStart[0]}
                y1={wallProbeStart[1]}
                x2={wallProbeEnd[0]}
                y2={wallProbeEnd[1]}
                stroke={wallLocked > 0.1 ? C.red : C.dim}
                strokeWidth={1.6}
                strokeDasharray="6 6"
                strokeOpacity={wallLocked > 0.1 ? 0.55 : 0.7 * wallTilt}
              />
            )}

            {/* 隔离屏障墙（具象化“牌山不给看”的物理隔断） */}
            {barrierP > 0.005 && (
              <g>
                <line
                  x1={BARRIER_X}
                  y1={566}
                  x2={BARRIER_X}
                  y2={lerp(566, 738, barrierP)}
                  stroke={C.red}
                  strokeWidth={2.6}
                  strokeOpacity={0.85}
                />
                {/* 墙体斜向禁入刻度 */}
                {[0, 1, 2, 3, 4, 5].map((k) => {
                  const yk = 582 + k * 26;
                  const show = yk <= lerp(566, 738, barrierP);
                  if (!show) return null;
                  return (
                    <line
                      key={k}
                      x1={BARRIER_X - 8}
                      y1={yk + 8}
                      x2={BARRIER_X}
                      y2={yk}
                      stroke={C.red}
                      strokeWidth={1.5}
                      strokeOpacity={0.7}
                    />
                  );
                })}
              </g>
            )}

            {/* 手绘线描挂锁（与牌同线宽，落锁瞬间“咔”砸合 + 极短机械震动） */}
            {t >= tLock - 0.12 && (
              <g
                transform={`translate(${WALL_CX}, ${WALL_Y + 6 + lockShake})`}
                opacity={clamp01((t - (tLock - 0.12)) / 0.14)}
              >
                {/* 挂锁背后深底衬（确保在牌山线框之上清晰干脆） */}
                <rect
                  x={-34}
                  y={-40}
                  width={68}
                  height={74}
                  rx={10}
                  fill={C.bg}
                  fillOpacity={0.84}
                />
                {/* 锁梁（U 型环：从抬起 15px 砸下锁死） */}
                <path
                  d={`M -14 ${-6 - lerp(15, 0, lockImpact)} V ${-22 - lerp(15, 0, lockImpact)} A 14 14 0 0 1 14 ${-22 - lerp(15, 0, lockImpact)} V ${-6 - lerp(15, 0, lockImpact)}`}
                  fill="none"
                  stroke={C.ivory}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                />
                {/* 锁身 */}
                <rect
                  x={-24}
                  y={-6}
                  width={48}
                  height={38}
                  rx={6}
                  fill={C.bg}
                  stroke={C.ivory}
                  strokeWidth={2.2}
                />
                {/* 锁身底部暗红封锁条 + 锁孔 */}
                <line
                  x1={-15}
                  y1={24}
                  x2={15}
                  y2={24}
                  stroke={C.red}
                  strokeWidth={2.2}
                  strokeOpacity={wallLocked}
                />
                <circle
                  cx={0}
                  cy={9}
                  r={4}
                  fill={wallLocked > 0.5 ? C.red : C.ivory}
                />
                <line
                  x1={0}
                  y1={12}
                  x2={0}
                  y2={19}
                  stroke={wallLocked > 0.5 ? C.red : C.ivory}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />

                {/* 咔哒落锁瞬间两侧机械短刻度（一闪即逝，纯线描无发光） */}
                {sparkOp > 0.01 && (
                  <g stroke={C.ivory} strokeWidth={1.8} strokeOpacity={sparkOp}>
                    <line x1={-36} y1={-10} x2={-46} y2={-14} />
                    <line x1={-38} y1={2} x2={-48} y2={2} />
                    <line x1={36} y1={-10} x2={46} y2={-14} />
                    <line x1={38} y1={2} x2={48} y2={2} />
                  </g>
                )}
              </g>
            )}
          </g>
        )}

        {/* ==================== 4. 中区：S06 斜角 1012×34 灰白玻璃矩阵 ==================== */}
        {matP > 0.005 && (
          <g opacity={matP}>
            {/* 四组玻璃分层，自下而上绘制确保正确遮挡 */}
            {[...MATRIX_GROUPS].reverse().map((g, idx) => {
              const p00 = proj(0, 0, g.z0);
              const p10 = proj(1, 0, g.z0);
              const p11 = proj(1, 1, g.z0);
              const p01 = proj(0, 1, g.z0);
              const b00 = proj(0, 0, g.z1);
              const b10 = proj(1, 0, g.z1);
              const b11 = proj(1, 1, g.z1);

              return (
                <g key={idx}>
                  {/* 正面 */}
                  <polygon
                    points={poly([p00, p10, b10, b00])}
                    fill={g.fill}
                    fillOpacity={g.frontOp}
                    stroke={g.edge}
                    strokeWidth={1.1}
                    strokeOpacity={0.55}
                  />
                  {/* 右侧面 */}
                  <polygon
                    points={poly([p10, p11, b11, b10])}
                    fill={g.fill}
                    fillOpacity={g.sideOp}
                    stroke={g.edge}
                    strokeWidth={1.1}
                    strokeOpacity={0.45}
                  />
                  {/* 顶面（只在最顶层组画实顶面，其余画层间分隔面） */}
                  {idx === MATRIX_GROUPS.length - 1 && (
                    <polygon
                      points={poly([p00, p10, p11, p01])}
                      fill={g.fill}
                      fillOpacity={g.topOp}
                      stroke={C.ivory}
                      strokeWidth={1.4}
                      strokeOpacity={0.75}
                    />
                  )}
                </g>
              );
            })}

            {/* 矩阵正面 34 列细竖纹 + 4 组牌种分界线 */}
            {Array.from({length: 33}).map((_, i) => {
              const u = (i + 1) / 34;
              const isDiv = GROUP_DIVS.includes(i + 1);
              const topP = proj(u, 0, 0);
              const botP = proj(u, 0, H_MAIN);
              const backP = proj(u, 1, 0);
              return (
                <React.Fragment key={`col-${i}`}>
                  <line
                    x1={topP[0]}
                    y1={topP[1]}
                    x2={botP[0]}
                    y2={botP[1]}
                    stroke={C.ivory}
                    strokeWidth={isDiv ? 1.1 : 0.6}
                    strokeOpacity={isDiv ? 0.34 : 0.12}
                  />
                  {isDiv && (
                    <line
                      x1={topP[0]}
                      y1={topP[1]}
                      x2={backP[0]}
                      y2={backP[1]}
                      stroke={C.ivory}
                      strokeWidth={1}
                      strokeOpacity={0.34}
                    />
                  )}
                </React.Fragment>
              );
            })}

            {/* 矩阵正面细横层纹（强化 1012 行堆叠质感） */}
            {Array.from({length: 19}).map((_, r) => {
              const z = ((r + 1) / 20) * H_MAIN;
              const a = proj(0, 0, z);
              const b = proj(1, 0, z);
              const c = proj(1, 1, z);
              return (
                <React.Fragment key={`row-${r}`}>
                  <line
                    x1={a[0]}
                    y1={a[1]}
                    x2={b[0]}
                    y2={b[1]}
                    stroke={C.ivory}
                    strokeWidth={0.6}
                    strokeOpacity={0.11}
                  />
                  <line
                    x1={b[0]}
                    y1={b[1]}
                    x2={c[0]}
                    y2={c[1]}
                    stroke={C.ivory}
                    strokeWidth={0.6}
                    strokeOpacity={0.08}
                  />
                </React.Fragment>
              );
            })}

            {/* 矩阵主外轮廓细白描边 */}
            <polygon
              points={poly([
                proj(0, 0, 0),
                proj(1, 0, 0),
                proj(1, 0, H_MAIN),
                proj(0, 0, H_MAIN),
              ])}
              fill="none"
              stroke={C.ivory}
              strokeWidth={1.6}
              strokeOpacity={0.72}
            />
            <polygon
              points={poly([
                proj(1, 0, 0),
                proj(1, 1, 0),
                proj(1, 1, H_MAIN),
                proj(1, 0, H_MAIN),
              ])}
              fill="none"
              stroke={C.ivory}
              strokeWidth={1.4}
              strokeOpacity={0.55}
            />

            {/* 底部金色预留槽虚线轮廓（Line 0 后半段预告，金色切片接上后淡去） */}
            {teaseP > 0.01 && attachP < 0.98 && (
              <polygon
                points={poly([
                  proj(0, 0, H_MAIN + SEAM_GAP),
                  proj(1, 0, H_MAIN + SEAM_GAP),
                  proj(1, 0, H_MAIN + SEAM_GAP + H_GOLD),
                  proj(0, 0, H_MAIN + SEAM_GAP + H_GOLD),
                ])}
                fill="none"
                stroke={C.gold}
                strokeWidth={1.4}
                strokeDasharray="6 6"
                strokeOpacity={0.65 * teaseP * (1 - attachP)}
              />
            )}
          </g>
        )}

        {/* ==================== 5. 底部金色 +51 薄片（真实薄度，扩散点亮） ==================== */}
        {attachP > 0.005 && (
          <g opacity={clamp01(attachP * 1.4)}>
            {/* 顶面（贴合前露出，贴合后藏于底面下） */}
            <polygon
              points={poly([
                proj(0, 0, zGoldTop),
                proj(1, 0, zGoldTop),
                proj(1, 1, zGoldTop),
                proj(0, 1, zGoldTop),
              ])}
              fill={C.gold}
              fillOpacity={0.22 * (1 - attachP * 0.7)}
              stroke={C.gold}
              strokeWidth={1}
              strokeOpacity={0.45 * (1 - attachP * 0.7)}
            />
            {/* 正面底玻璃 */}
            <polygon
              points={poly([
                proj(0, 0, zGoldTop),
                proj(1, 0, zGoldTop),
                proj(1, 0, zGoldBot),
                proj(0, 0, zGoldBot),
              ])}
              fill={C.gold}
              fillOpacity={0.18}
              stroke={C.gold}
              strokeWidth={1.8}
            />
            {/* 右侧面 */}
            <polygon
              points={poly([
                proj(1, 0, zGoldTop),
                proj(1, 1, zGoldTop),
                proj(1, 1, zGoldBot),
                proj(1, 0, zGoldBot),
              ])}
              fill={C.gold}
              fillOpacity={0.28}
              stroke={C.gold}
              strokeWidth={1.6}
            />
            {/* 正面 34 列金色细格程序化扩散点亮 */}
            {MERGED_COUNTS.map((cnt, c) => {
              if (cnt <= 0) return null;
              const lit = spread(t, tFlip + 0.35, c, 24, 0.32);
              if (lit <= 0.01) return null;
              const u0 = (c + 0.14) / 34;
              const u1 = (c + 0.86) / 34;
              const intensity = Math.min(1, 0.38 + cnt * 0.24);
              return (
                <polygon
                  key={`gcol-${c}`}
                  points={poly([
                    proj(u0, 0, zGoldTop + 2),
                    proj(u1, 0, zGoldTop + 2),
                    proj(u1, 0, zGoldBot - 2),
                    proj(u0, 0, zGoldBot - 2),
                  ])}
                  fill={C.gold}
                  fillOpacity={intensity * lit}
                />
              );
            })}
            {/* 切片内部两道细横线标示 3 × 17 行分层 */}
            {[1 / 3, 2 / 3].map((f, idx) => {
              const z = lerp(zGoldTop, zGoldBot, f);
              const a = proj(0, 0, z);
              const b = proj(1, 0, z);
              return (
                <line
                  key={`gsplit-${idx}`}
                  x1={a[0]}
                  y1={a[1]}
                  x2={b[0]}
                  y2={b[1]}
                  stroke={C.bg}
                  strokeWidth={0.9}
                  strokeOpacity={0.55}
                />
              );
            })}
            {/* 贴合瞬间接缝扫光（无外发光） */}
            {seamSweepOp > 0.01 && (
              <line
                x1={proj(Math.max(0, seamSweepP - 0.28), 0, zGoldTop)[0]}
                y1={proj(Math.max(0, seamSweepP - 0.28), 0, zGoldTop)[1]}
                x2={proj(Math.min(1, seamSweepP + 0.08), 0, zGoldTop)[0]}
                y2={proj(Math.min(1, seamSweepP + 0.08), 0, zGoldTop)[1]}
                stroke={C.ivory}
                strokeWidth={2.4}
                strokeOpacity={0.9 * seamSweepOp}
              />
            )}
          </g>
        )}

        {/* ==================== 6. 梯形 4× 放大引线 + 右下 4× 放大检视框 ==================== */}
        {zoomP > 0.005 && (
          <g opacity={zoomP}>
            {/* 梯形透视连接面（极淡金色玻璃，视觉直指放大关系） */}
            <polygon
              points={poly([
                [gTopBackX, gTopBackY],
                [ZOOM_X, ZOOM_Y],
                [ZOOM_X, ZOOM_Y + ZOOM_H],
                [gBotBackX, gBotBackY],
              ])}
              fill={C.gold}
              fillOpacity={0.055 * zoomP}
            />
            {/* 上下两条精准放大引线 */}
            <line
              x1={gTopBackX}
              y1={gTopBackY}
              x2={lerp(gTopBackX, ZOOM_X, zoomP)}
              y2={lerp(gTopBackY, ZOOM_Y, zoomP)}
              stroke={C.gold}
              strokeWidth={1.6}
              strokeOpacity={0.78}
            />
            <line
              x1={gBotBackX}
              y1={gBotBackY}
              x2={lerp(gBotBackX, ZOOM_X, zoomP)}
              y2={lerp(gBotBackY, ZOOM_Y + ZOOM_H, zoomP)}
              stroke={C.gold}
              strokeWidth={1.6}
              strokeOpacity={0.78}
            />
            {/* 切片右端小框标记放大取样区 */}
            <polygon
              points={poly([
                [gTopFrontX, gTopFrontY],
                [gTopBackX, gTopBackY],
                [gBotBackX, gBotBackY],
                [gBotFrontX, gBotFrontY],
              ])}
              fill="none"
              stroke={C.ivory}
              strokeWidth={1.2}
              strokeOpacity={0.6}
            />

            {/* 4× 放大检视主框 */}
            <rect
              x={ZOOM_X}
              y={ZOOM_Y}
              width={ZOOM_W}
              height={ZOOM_H}
              rx={8}
              fill={C.glass}
              stroke={C.gold}
              strokeWidth={2}
            />

            {/* 三层行带（上家 / 对家 / 下家 × 17 行，34 列金色格扩散点亮） */}
            {SEATS.map((seat, sIdx) => {
              const bandTop = seat.yZoom - 32;
              const bandH = 64;
              const rowWaveT = tFlip + sIdx * 0.42 + 0.42;

              return (
                <g key={`zoom-${seat.name}`}>
                  {/* 行带细分隔线 */}
                  {sIdx > 0 && (
                    <line
                      x1={ZOOM_X + 16}
                      y1={bandTop - 12}
                      x2={ZOOM_X + ZOOM_W - 16}
                      y2={bandTop - 12}
                      stroke={C.gold}
                      strokeWidth={1}
                      strokeOpacity={0.28}
                    />
                  )}
                  {/* 34 列微格 */}
                  {SEAT_COUNTS[sIdx].map((cnt, col) => {
                    const cx = zoomCellX(col);
                    const cellLit = cnt > 0 ? spread(t, rowWaveT, col, 26, 0.3) : 0;
                    const fillOp = cnt >= 2 ? 0.92 * cellLit : 0.56 * cellLit;

                    return (
                      <g key={col}>
                        <rect
                          x={cx}
                          y={bandTop + 8}
                          width={9.4}
                          height={bandH - 16}
                          rx={1.5}
                          fill={C.gold}
                          fillOpacity={0.06 + fillOp}
                          stroke={C.gold}
                          strokeWidth={cellLit > 0.1 ? 1 : 0.7}
                          strokeOpacity={cellLit > 0.1 ? 0.85 : 0.24}
                        />
                        {/* 格内细横刻痕暗示 17 行堆叠 */}
                        {cellLit > 0.2 && (
                          <>
                            <line
                              x1={cx + 1.5}
                              y1={bandTop + 22}
                              x2={cx + 7.9}
                              y2={bandTop + 22}
                              stroke={C.bg}
                              strokeWidth={0.9}
                              strokeOpacity={0.45}
                            />
                            <line
                              x1={cx + 1.5}
                              y1={bandTop + 34}
                              x2={cx + 7.9}
                              y2={bandTop + 34}
                              stroke={C.bg}
                              strokeWidth={0.9}
                              strokeOpacity={0.45}
                            />
                          </>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </g>
        )}

        {/* ==================== 7. 手绘线描天眼 SVG（先白线描，再填成金色，无外发光） ==================== */}
        {eyeDrawP > 0.005 && (
          <g transform={`translate(${EYE_CX}, ${EYE_CY})`}>
            {/* 眼睛内部金色填充层 */}
            {eyeGoldP > 0.005 && (
              <path
                d="M -84 0 Q 0 -64 84 0 Q 0 64 -84 0 Z"
                fill={C.gold}
                fillOpacity={0.18 * eyeGoldP}
              />
            )}

            {/* 外眼睑上下双弧线描（与牌同线宽 2.2px） */}
            <path
              d="M -84 0 Q 0 -64 84 0 Q 0 64 -84 0 Z"
              fill="none"
              stroke={eyeGoldP > 0.35 ? C.gold : C.ivory}
              strokeWidth={2.2}
              strokeLinejoin="round"
              strokeDasharray={EYE_PERIM}
              strokeDashoffset={EYE_PERIM * (1 - eyeDrawP)}
            />

            {/* 虹膜圆环 */}
            <circle
              cx={0}
              cy={0}
              r={30}
              fill={C.gold}
              fillOpacity={0.34 * eyeGoldP}
              stroke={eyeGoldP > 0.2 ? C.gold : C.ivory}
              strokeWidth={2.2}
              strokeDasharray={IRIS_PERIM}
              strokeDashoffset={IRIS_PERIM * (1 - clamp01((eyeDrawP - 0.25) / 0.75))}
            />

            {/* 内圈细刻度环 */}
            <circle
              cx={0}
              cy={0}
              r={21}
              fill="none"
              stroke={eyeGoldP > 0.2 ? C.gold : C.line}
              strokeWidth={1.2}
              strokeDasharray="4 4"
              opacity={eyeDrawP}
            />

            {/* 瞳孔核心（填金时从细缝睁开） */}
            <ellipse
              cx={0}
              cy={0}
              rx={lerp(5, 11, eyeGoldP)}
              ry={lerp(11, 11, eyeGoldP)}
              fill={eyeGoldP > 0.2 ? C.gold : C.ivory}
              fillOpacity={lerp(0.55, 0.96, eyeGoldP) * eyeDrawP}
            />
            {/* 瞳孔中心高光小点（冷峻克制，非发光） */}
            <circle
              cx={-4}
              cy={-4}
              r={2.5}
              fill={C.bg}
              fillOpacity={0.75 * eyeGoldP}
            />

            {/* 左右水平精密切线 */}
            <line
              x1={-106}
              y1={0}
              x2={-90}
              y2={0}
              stroke={eyeGoldP > 0.3 ? C.gold : C.dim}
              strokeWidth={1.6}
              opacity={eyeDrawP}
            />
            <line
              x1={90}
              y1={0}
              x2={106}
              y2={0}
              stroke={eyeGoldP > 0.3 ? C.gold : C.dim}
              strokeWidth={1.6}
              opacity={eyeDrawP}
            />
          </g>
        )}
      </svg>

      {/* ==================== 文字与胶囊层（正文 ≥ 24px，字卡 ≥ 64px，y ≤ 840） ==================== */}
      {/* 中区矩阵标注 */}
      <Txt x={872} y={148} size={28} mono color={C.ivory} o={matP}>
        1012 × 34
      </Txt>
      <Txt x={830} y={736} size={24} mono color={C.dim} o={zoomP}>
        +51 行
      </Txt>

      {/* 左区：三家暗牌标注 */}
      <Txt
        x={LEFT_LABEL_X}
        y={178}
        size={24}
        align="left"
        color={t > tFlip ? C.gold : C.dim}
        o={leftP}
      >
        三家暗牌
      </Txt>
      {SEATS.map((seat, sIdx) => {
        const isGold = t > tFlip + sIdx * 0.42 + 0.15;
        return (
          <Txt
            key={`l-${seat.name}`}
            x={LEFT_LABEL_X}
            y={seat.yLeft}
            size={24}
            align="left"
            color={isGold ? C.gold : C.ivory}
            o={leftP}
          >
            {seat.name}
          </Txt>
        );
      })}

      {/* 左区：牌山标注 + 锁死状态 + 对照词 */}
      <Txt x={LEFT_LABEL_X} y={556} size={24} align="left" color={C.dim} o={leftP}>
        牌山
      </Txt>
      <Txt
        x={WALL_CX}
        y={748}
        size={24}
        color={C.red}
        o={ramp(t, tLock + 0.1, 0.35)}
      >
        牌山 · 不给看
      </Txt>
      <Txt x={WALL_CX} y={798} size={26} color={C.dim} o={noLuckP}>
        ≠ 预知运气
      </Txt>

      {/* 右区上半：金色立约定胶囊 */}
      <Pill x={EYE_CX} y={346} color={C.gold} size={24} o={pillP}>
        金 = 看得见暗牌
      </Pill>

      {/* 右区下半：主字卡 +51 与 4× 放大框标签 */}
      <Txt
        x={ZOOM_X}
        y={428}
        size={66}
        mono
        weight={700}
        align="left"
        color={C.gold}
        o={zoomP}
      >
        +51
      </Txt>
      <Txt
        x={ZOOM_X + ZOOM_W}
        y={438}
        size={24}
        align="right"
        color={C.ivory}
        o={zoomP}
      >
        4× 放大 · 3 × 17 行
      </Txt>
      {SEATS.map((seat) => (
        <Txt
          key={`z-${seat.name}`}
          x={ZOOM_X + 20}
          y={seat.yZoom}
          size={24}
          align="left"
          color={C.gold}
          o={zoomP}
        >
          {seat.name}
        </Txt>
      ))}
      <Txt x={ZOOM_X + ZOOM_W / 2} y={798} size={26} color={C.gold} o={seeOppP}>
        看透对手
      </Txt>
      <Txt x={ZOOM_X + ZOOM_W / 2} y={834} size={21} color={C.dim} o={seeOppP}>
        牌面为示意
      </Txt>

      {/* 右下角免责句 + 角落小字 Oracle-L2*（v5.1 #14） */}
      <Corner
        text="示意：矩阵分层与暗牌翻入为结构演示"
        o={ramp(t, 0.8, 0.5)}
      />
    </>
  );
};
