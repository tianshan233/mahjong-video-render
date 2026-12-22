// S17 那双读牌的眼睛去哪了（两条平行管线 + 半透明透视玻璃隔离墙 + 暗房显影热力图 + 玩家 HUD 小屏）
import React from 'react';
import {ph, 
  C,
  Corner,
  Hud,
  MONO,
  REAL,
  SANS,
  Txt,
  clamp01,
  cue,
  easeOut,
  lerp,
  ramp,
  shotDur,
  spread,
  win,
  at,
} from '../kit';

// ---------- 真实推理数据（零编造，取自 REAL_M00_CASE_v4.json） ----------
const MASK_46: boolean[] = REAL.mask_46;
const Q_M00_46: number[] = REAL.q_m00_46;
const TOIMEN_WAITS_34: number[] = REAL.toimen_waits_34;
const JOINT_RISK_34: number[] = REAL.joint_risk_34;

const WAIT_5M_PCT = `${(REAL.belief_net_exact_output.toimen_wait_prob_5m * 100).toFixed(2)}%`; // 16.04%
const RISK_5M_PCT = `${(REAL.belief_net_exact_output.hero_joint_risk_5m * 100).toFixed(2)}%`; // 16.06%
const RISK_E_PCT = `${(REAL.belief_net_exact_output.hero_joint_risk_E * 100).toFixed(2)}%`; // 0.01%

const IDX_5M = 4;
const IDX_E = 27;

// 热力图：中行为对家真实待牌概率 toimen_waits_34；上下两家本局未立直，无真实逐家数据 → 只画空格
const OTHER_RESIDUAL_34: number[] = JOINT_RISK_34.map((r, i) =>
  Math.max(0, r - (TOIMEN_WAITS_34[i] ?? 0)),
);
const MAX_OTHER = Math.max(1e-6, ...OTHER_RESIDUAL_34);

const HEAT_ROWS: ReadonlyArray<{
  label: string;
  isToimen: boolean;
  values: number[];
}> = [
  {
    label: '下家 · 未立直',
    isToimen: false,
    values: OTHER_RESIDUAL_34.map(() => 0), // 本局只有对家立直：真实数据只有对家一行，其余两家不画数值
  },
  {
    label: '对家',
    isToimen: true,
    values: TOIMEN_WAITS_34.map((v) => clamp01(v / 0.165)),
  },
  {
    label: '上家 · 未立直',
    isToimen: false,
    values: OTHER_RESIDUAL_34.map(() => 0),
  },
];

// ---------- 空间几何常量（1920×1080，主内容严格 y <= 840） ----------
// 左侧：同一份牌桌观测张量（垂直居中于隔离墙轴线 y=472）
const IN_X = 78;
const IN_Y = 368;
const IN_W = 276;
const IN_H = 208;
const IN_CX = IN_X + IN_W / 2; // 216
const IN_RX = IN_X + IN_W; // 354

// 中央：半透明透视玻璃墙（从输入分流后 x=398 贯通到最右端 x=1836，无门无孔）
const WALL_X0 = 398;
const WALL_X1 = 1836;
const WALL_BACK_X0 = 434;
const WALL_BACK_X1 = 1800;
const WALL_Y_BACK = 446;
const WALL_Y_FRONT = 492;
const WALL_THICK = 6;
const WALL_COLS = 24;

// 上路：M00 模型与 46 根输出柱（y: 162..416，中轴 y=289）
const UP_MID_Y = 289;
const MODEL_X = 440;
const MODEL_W = 290;
const MODEL_RX = MODEL_X + MODEL_W; // 730
const UP_MODEL_Y = 207;
const UP_MODEL_H = 164;

const UP_OUT_X = 810;
const UP_OUT_Y = 162;
const UP_OUT_W = 1014;
const UP_OUT_H = 254;
const BAR_X0 = 844;
const BAR_X1 = 1790;
const BAR_BASE_Y = 378;
const BAR_GAP = 20;
const BAR_SLOT = (BAR_X1 - BAR_X0 - 2 * BAR_GAP) / 46;
const barX = (i: number) =>
  BAR_X0 + i * BAR_SLOT + (i >= 34 ? BAR_GAP : 0) + (i >= 37 ? BAR_GAP : 0) + BAR_SLOT / 2;
const barH = (q: number) => lerp(28, 126, clamp01((q + 2.2) / 2.0));

// 下路：BeliefNet -> 三家读牌热力图 -> 玩家 HUD 小屏（y: 556..826，中轴 y=691）
const DN_MID_Y = 691;
const DN_MODEL_Y = 609;
const DN_MODEL_H = 164;

const HEAT_X = 810;
const HEAT_Y = 556;
const HEAT_W = 666;
const HEAT_H = 270;
const HEAT_RX = HEAT_X + HEAT_W; // 1476

const HEAT_GRID_X0 = 918;
const HEAT_GRID_X1 = 1456;
const HEAT_GAP = 8;
const HEAT_SLOT = (HEAT_GRID_X1 - HEAT_GRID_X0 - 3 * HEAT_GAP) / 34;
const HEAT_CELL_W = 12.6;
const HEAT_CELL_H = 38;
const heatColX = (i: number) =>
  HEAT_GRID_X0 +
  i * HEAT_SLOT +
  (i >= 9 ? HEAT_GAP : 0) +
  (i >= 18 ? HEAT_GAP : 0) +
  (i >= 27 ? HEAT_GAP : 0) +
  HEAT_SLOT / 2;
const HEAT_ROW_Y = [638, 690, 742] as const;

const SUIT_GROUPS: ReadonlyArray<readonly [string, number, number]> = [
  ['萬', 0, 8],
  ['筒', 9, 17],
  ['索', 18, 26],
  ['字', 27, 33],
];

// 右下角：玩家 HUD 小屏图标（与上路右端 1824 严格对齐，底边 826 <= 840）
const SCR_X = 1554;
const SCR_Y = 556;
const SCR_W = 270;
const SCR_H = 270;
const SCR_CX = SCR_X + SCR_W / 2; // 1689

// 分流导轨 X 折点（严格位于玻璃墙左边界 WALL_X0 之外，确保没有任何线条跨越玻璃墙）
const SPLIT_X = 380;

// 沿折线计算数据脉冲位置（纯函数）
const pointOnSplitPath = (u: number, isUpper: boolean): [number, number] => {
  const yStart = isUpper ? 432 : 512;
  const yEnd = isUpper ? UP_MID_Y : DN_MID_Y;
  const seg1 = SPLIT_X - IN_RX; // 26
  const seg2 = Math.abs(yEnd - yStart); // 143 / 179
  const seg3 = MODEL_X - SPLIT_X; // 60
  const total = seg1 + seg2 + seg3;
  const d = clamp01(u) * total;
  if (d <= seg1) return [IN_RX + d, yStart];
  if (d <= seg1 + seg2) {
    const f = (d - seg1) / seg2;
    return [SPLIT_X, lerp(yStart, yEnd, f)];
  }
  return [SPLIT_X + (d - seg1 - seg2), yEnd];
};

export const S17: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  void frame;

  const D = shotDur('S17');

  // 旁白节拍（全由 cue('S17', k) 驱动）
  const tL0 = ph('S17', '那个'); // 0.60s：那个猜手牌的网络，后来去哪了？
  const tL1 = ph('S17', '它留了下来'); // 3.98s：它留了下来，但换了个位置。它和 M00 看同样的牌桌，同时工作，可它的输出从来不进 M00 的计算。
  const tL2 = ph('S17', '它画出的这张'); // 13.61s：它画出这张热力图，不是给 AI 看的。AI 不需要它。
  const tL3 = ph('S17', '这张图，是给你看'); // 18.47s：是给你看的。让你看懂，AI 为什么要退这一步。

  // 关键状态进度
  const intro = ramp(t, 0.05, 0.55); // 第一拍整体入场
  const upperBarsP = ramp(t, tL0 + 0.1, 0.9); // 第一拍上路 46 根柱子升起
  const toBeat2 = ramp(t, tL1 + 0.1, 0.85); // 第二拍：上路退成线稿，下路填成淡紫
  const sharedFeed = ramp(t, ph('S17', '看着同一张牌桌'), 0.75); // “它和 M00 看同样的牌桌，同时工作”
  const wallFocus = ramp(t, ph('S17', '可它猜出来'), 0.75); // “可它的输出从来不进 M00 的计算”
  const wallSweep1 = clamp01((t - (ph('S17', '可它猜出来'))) / 1.8);
  const wallSweep2 = clamp01((t - (ph('S17', 'AI 不需要它'))) / 1.5); // “不是给 AI 看的”二次强化隔离墙
  const heatWire = ramp(t, tL2 - 0.35, 0.5); // 下路热力图底片就绪
  const heatDevT0 = tL2 - 0.1; // 暗房显影起始时刻
  const heatSweep = clamp01((t - heatDevT0) / 2.6); // 暗房定影扫光
  const col5mRed = ramp(t, ph('S17', '不是给 AI'), 0.85); // 5m 列暗红定影
  const hudLink = ramp(t, tL3 - 0.05, 0.55); // “是给你看的”导出线伸向右下角小屏
  const hudScreenOn = ramp(t, tL3 + 0.45, 0.65); // HUD 小屏点亮
  const hudCompareOn = ramp(t, ph('S17', '让你看懂'), 0.6); // 東 0.01% 对照浮现

  // 上下两路视觉权重（一拍亮上路，二拍退上路、亮下路）
  const upFillOp = intro * (1 - 0.82 * toBeat2); // 填充退成线稿
  const upTextOp = intro * lerp(1, 0.38, toBeat2);
  const upWireOp = intro * lerp(0.9, 0.42, toBeat2);

  const dnLit = toBeat2;
  const dnWireOp = intro * lerp(0.36, 0.96, dnLit);

  // 共享输入卡亮度：首拍就绪，说“看同样的牌桌”时高亮强化
  const inputBoost = sharedFeed * (1 - 0.45 * ramp(t, tL2, 0.6));

  // 同时工作的循环脉冲参数（纯时间确定性函数）
  const pulseUp = (t * 0.65) % 1;
  const pulseDn = (t * 0.65) % 1;
  const pulseMidUp = (t * 0.85 + 0.3) % 1;
  const pulseMidDn = (t * 0.85 + 0.3) % 1;
  const pulseHudOut = (t * 0.9) % 1;

  const [pUpX, pUpY] = pointOnSplitPath(pulseUp, true);
  const [pDnX, pDnY] = pointOnSplitPath(pulseDn, false);

  // 玻璃墙扫光 X 坐标
  const sweep1X = lerp(WALL_X0 - 80, WALL_X1 + 80, easeOut(wallSweep1));
  const sweep1Op = wallSweep1 > 0 && wallSweep1 < 1 ? Math.sin(wallSweep1 * Math.PI) * 0.55 : 0;
  const sweep2X = lerp(WALL_X0 - 80, WALL_X1 + 80, easeOut(wallSweep2));
  const sweep2Op = wallSweep2 > 0 && wallSweep2 < 1 ? Math.sin(wallSweep2 * Math.PI) * 0.45 : 0;

  return (
    <>
      {/* 常驻 HUD：第二段流程条，读牌（step=4）亮起 */}
      <Hud stage={2} step={4} o={win(t, 0, D + 1, 0.4, 0.4)} />

      {/* ================= 底层 SVG：导轨、脉冲、透视玻璃隔离墙 ================= */}
      <svg
        width={1920}
        height={1080}
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
      >
        <defs>
          <clipPath id="s17-wall-clip">
            <polygon
              points={`${WALL_BACK_X0},${WALL_Y_BACK} ${WALL_BACK_X1},${WALL_Y_BACK} ${WALL_X1},${WALL_Y_FRONT} ${WALL_X0},${WALL_Y_FRONT}`}
            />
          </clipPath>
          <linearGradient id="s17-wall-sweep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={C.ivory} stopOpacity={0} />
            <stop offset="50%" stopColor={C.ivory} stopOpacity={1} />
            <stop offset="100%" stopColor={C.ivory} stopOpacity={0} />
          </linearGradient>
        </defs>

        {/* ---------- 1. 左侧同源分流导轨（在玻璃墙左侧分叉，永不跨墙） ---------- */}
        {/* 上路输入支线：1012×34 -> M00 */}
        <path
          d={`M ${IN_RX} 432 L ${SPLIT_X} 432 L ${SPLIT_X} ${UP_MID_Y} L ${MODEL_X} ${UP_MID_Y}`}
          fill="none"
          stroke={C.ivory}
          strokeWidth={lerp(2.4, 1.5, toBeat2)}
          strokeOpacity={intro * lerp(0.8, 0.42, toBeat2)}
        />
        <polygon
          points={`${MODEL_X},${UP_MID_Y} ${MODEL_X - 10},${UP_MID_Y - 5} ${MODEL_X - 10},${UP_MID_Y + 5}`}
          fill={C.ivory}
          fillOpacity={intro * lerp(0.85, 0.42, toBeat2)}
        />

        {/* 下路输入支线：同一份 1012×34 -> BeliefNet */}
        <path
          d={`M ${IN_RX} 512 L ${SPLIT_X} 512 L ${SPLIT_X} ${DN_MID_Y} L ${MODEL_X} ${DN_MID_Y}`}
          fill="none"
          stroke={dnLit > 0.1 ? C.violet : C.dim}
          strokeWidth={lerp(1.4, 2.6, Math.max(dnLit, sharedFeed))}
          strokeDasharray={dnLit < 0.85 ? '6 6' : undefined}
          strokeOpacity={intro * lerp(0.35, 0.92, Math.max(dnLit * 0.7, sharedFeed))}
        />
        <polygon
          points={`${MODEL_X},${DN_MID_Y} ${MODEL_X - 10},${DN_MID_Y - 5} ${MODEL_X - 10},${DN_MID_Y + 5}`}
          fill={dnLit > 0.1 ? C.violet : C.dim}
          fillOpacity={intro * lerp(0.35, 0.92, Math.max(dnLit * 0.7, sharedFeed))}
        />

        {/* 同步工作的数据脉冲点（上路常驻运转；第二拍后上下同步并行） */}
        {intro > 0.3 && (
          <circle
            cx={pUpX}
            cy={pUpY}
            r={lerp(4.2, 3.2, toBeat2)}
            fill={C.ivory}
            fillOpacity={intro * lerp(0.9, 0.48, toBeat2)}
          />
        )}
        {sharedFeed > 0.05 && (
          <circle
            cx={pDnX}
            cy={pDnY}
            r={4.5}
            fill={C.violet}
            fillOpacity={sharedFeed * 0.95}
          />
        )}

        {/* ---------- 2. 上路中间导轨：M00 -> 46 根柱子 ---------- */}
        <line
          x1={MODEL_RX}
          y1={UP_MID_Y}
          x2={UP_OUT_X}
          y2={UP_MID_Y}
          stroke={C.ivory}
          strokeWidth={lerp(2.4, 1.4, toBeat2)}
          strokeDasharray={toBeat2 > 0.5 ? '5 5' : undefined}
          strokeOpacity={upWireOp}
        />
        <polygon
          points={`${UP_OUT_X},${UP_MID_Y} ${UP_OUT_X - 10},${UP_MID_Y - 5} ${UP_OUT_X - 10},${UP_MID_Y + 5}`}
          fill={C.ivory}
          fillOpacity={upWireOp}
        />
        {intro > 0.4 && (
          <circle
            cx={lerp(MODEL_RX + 6, UP_OUT_X - 12, pulseMidUp)}
            cy={UP_MID_Y}
            r={lerp(4, 2.8, toBeat2)}
            fill={C.ivory}
            fillOpacity={intro * lerp(0.85, 0.35, toBeat2)}
          />
        )}

        {/* ---------- 3. 下路中间导轨：BeliefNet -> 三家热力图 ---------- */}
        <line
          x1={MODEL_RX}
          y1={DN_MID_Y}
          x2={HEAT_X}
          y2={DN_MID_Y}
          stroke={dnLit > 0.1 ? C.violet : C.dim}
          strokeWidth={lerp(1.4, 2.6, Math.max(dnLit * 0.5, heatWire))}
          strokeDasharray={heatWire < 0.8 ? '6 6' : undefined}
          strokeOpacity={intro * lerp(0.32, 0.95, Math.max(dnLit * 0.5, heatWire))}
        />
        <polygon
          points={`${HEAT_X},${DN_MID_Y} ${HEAT_X - 10},${DN_MID_Y - 5} ${HEAT_X - 10},${DN_MID_Y + 5}`}
          fill={dnLit > 0.1 ? C.violet : C.dim}
          fillOpacity={intro * lerp(0.32, 0.95, Math.max(dnLit * 0.5, heatWire))}
        />
        {heatWire > 0.15 && (
          <circle
            cx={lerp(MODEL_RX + 6, HEAT_X - 12, pulseMidDn)}
            cy={DN_MID_Y}
            r={4.2}
            fill={C.violet}
            fillOpacity={heatWire * 0.95}
          />
        )}

        {/* ---------- 4. 下路唯一输出导轨：三家热力图 -> 右下角玩家 HUD 小屏 ---------- */}
        {/* 底稿虚线 */}
        <line
          x1={HEAT_RX}
          y1={DN_MID_Y}
          x2={SCR_X}
          y2={DN_MID_Y}
          stroke={C.dim}
          strokeWidth={1.4}
          strokeDasharray="6 6"
          strokeOpacity={intro * 0.32 * (1 - hudLink)}
        />
        {/* “是给你看的”点亮实线（严格只向右流进 HUD 小屏，不向上、不进 M00） */}
        {hudLink > 0.01 && (
          <>
            <line
              x1={HEAT_RX}
              y1={DN_MID_Y}
              x2={lerp(HEAT_RX, SCR_X, hudLink)}
              y2={DN_MID_Y}
              stroke={C.violet}
              strokeWidth={3}
              strokeOpacity={0.95}
            />
            {hudLink > 0.75 && (
              <polygon
                points={`${SCR_X},${DN_MID_Y} ${SCR_X - 11},${DN_MID_Y - 6} ${SCR_X - 11},${DN_MID_Y + 6}`}
                fill={C.violet}
                fillOpacity={clamp01((hudLink - 0.75) / 0.25)}
              />
            )}
            {hudLink > 0.85 && (
              <circle
                cx={lerp(HEAT_RX + 6, SCR_X - 12, pulseHudOut)}
                cy={DN_MID_Y}
                r={4.4}
                fill={C.violet}
                fillOpacity={0.95}
              />
            )}
          </>
        )}

        {/* ---------- 5. 中央半透明透视玻璃隔离墙（透视网格纹，无门无缺口） ---------- */}
        <g opacity={intro * lerp(0.62, 1, wallFocus)}>
          {/* 玻璃主体半透明平面 */}
          <polygon
            points={`${WALL_BACK_X0},${WALL_Y_BACK} ${WALL_BACK_X1},${WALL_Y_BACK} ${WALL_X1},${WALL_Y_FRONT} ${WALL_X0},${WALL_Y_FRONT}`}
            fill={C.ivory}
            fillOpacity={lerp(0.055, 0.11, wallFocus)}
          />

          {/* 透视网格纹：横向深度线（近大远小） */}
          {[0.24, 0.52, 0.78].map((f, idx) => {
            const y = lerp(WALL_Y_BACK, WALL_Y_FRONT, f);
            const lx = lerp(WALL_BACK_X0, WALL_X0, f);
            const rx = lerp(WALL_BACK_X1, WALL_X1, f);
            return (
              <line
                key={`wh-${idx}`}
                x1={lx}
                y1={y}
                x2={rx}
                y2={y}
                stroke={C.ivory}
                strokeWidth={1}
                strokeOpacity={lerp(0.14, 0.28, wallFocus)}
              />
            );
          })}

          {/* 透视网格纹：纵向透视线（24 格均匀向远端收束） */}
          {Array.from({length: WALL_COLS + 1}, (_, i) => {
            const f = i / WALL_COLS;
            const bx = lerp(WALL_BACK_X0, WALL_BACK_X1, f);
            const fx = lerp(WALL_X0, WALL_X1, f);
            return (
              <line
                key={`wv-${i}`}
                x1={bx}
                y1={WALL_Y_BACK}
                x2={fx}
                y2={WALL_Y_FRONT}
                stroke={C.ivory}
                strokeWidth={i === 0 || i === WALL_COLS ? 1.5 : 1}
                strokeOpacity={lerp(0.15, 0.34, wallFocus)}
              />
            );
          })}

          {/* 玻璃墙远端顶线 */}
          <line
            x1={WALL_BACK_X0}
            y1={WALL_Y_BACK}
            x2={WALL_BACK_X1}
            y2={WALL_Y_BACK}
            stroke={C.ivory}
            strokeWidth={1.2}
            strokeOpacity={lerp(0.28, 0.55, wallFocus)}
          />

          {/* 玻璃墙近端切口厚度面（物理玻璃板厚感） */}
          <rect
            x={WALL_X0}
            y={WALL_Y_FRONT}
            width={WALL_X1 - WALL_X0}
            height={WALL_THICK}
            fill={C.ivory}
            fillOpacity={lerp(0.16, 0.3, wallFocus)}
          />
          {/* 近端上下高光棱线 */}
          <line
            x1={WALL_X0}
            y1={WALL_Y_FRONT}
            x2={WALL_X1}
            y2={WALL_Y_FRONT}
            stroke={C.ivory}
            strokeWidth={2}
            strokeOpacity={lerp(0.45, 0.85, wallFocus)}
          />
          <line
            x1={WALL_X0}
            y1={WALL_Y_FRONT + WALL_THICK}
            x2={WALL_X1}
            y2={WALL_Y_FRONT + WALL_THICK}
            stroke={C.ivory}
            strokeWidth={1}
            strokeOpacity={lerp(0.25, 0.5, wallFocus)}
          />

          {/* 玻璃平面扫光（仅在墙面内部裁切，克制强调密不透风的隔离面） */}
          {sweep1Op > 0.01 && (
            <rect
              x={sweep1X - 90}
              y={WALL_Y_BACK}
              width={180}
              height={WALL_Y_FRONT - WALL_Y_BACK}
              fill="url(#s17-wall-sweep)"
              opacity={sweep1Op}
              clipPath="url(#s17-wall-clip)"
            />
          )}
          {sweep2Op > 0.01 && (
            <rect
              x={sweep2X - 90}
              y={WALL_Y_BACK}
              width={180}
              height={WALL_Y_FRONT - WALL_Y_BACK}
              fill="url(#s17-wall-sweep)"
              opacity={sweep2Op}
              clipPath="url(#s17-wall-clip)"
            />
          )}
        </g>
      </svg>

      {/* 玻璃墙中央结构说明（随“输出从来不进 M00 计算”浮现） */}
      {wallFocus > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: 1117,
            top: 470,
            transform: 'translate(-50%, -50%)',
            padding: '5px 22px',
            borderRadius: 999,
            background: C.bg,
            border: `1.5px solid ${C.ivory}`,
            opacity: wallFocus * 0.94,
            fontFamily: SANS,
            fontSize: 24,
            color: C.ivory,
            letterSpacing: '.06em',
            whiteSpace: 'nowrap',
          }}
        >
          隔离墙 · 零连线
        </div>
      )}

      {/* ================= 左侧：共享输入张量（1012 × 34） ================= */}
      <div
        style={{
          position: 'absolute',
          left: IN_X,
          top: IN_Y,
          width: IN_W,
          height: IN_H,
          borderRadius: 10,
          background: C.glass,
          border: `${lerp(1.8, 2.4, inputBoost)}px solid ${inputBoost > 0.2 ? C.ivory : C.glassEdge}`,
          opacity: intro,
          overflow: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        {/* 内部极淡矩阵纹，呼应 1012×34 特征张量 */}
        <svg width={IN_W} height={IN_H} style={{position: 'absolute', inset: 0, opacity: 0.09}}>
          {Array.from({length: 9}, (_, i) => (
            <line
              key={`iv-${i}`}
              x1={(i + 1) * (IN_W / 10)}
              y1={0}
              x2={(i + 1) * (IN_W / 10)}
              y2={IN_H}
              stroke={C.ivory}
              strokeWidth={1}
            />
          ))}
          {Array.from({length: 5}, (_, i) => (
            <line
              key={`ih-${i}`}
              x1={0}
              y1={(i + 1) * (IN_H / 6)}
              x2={IN_W}
              y2={(i + 1) * (IN_H / 6)}
              stroke={C.ivory}
              strokeWidth={1}
            />
          ))}
        </svg>
      </div>
      <Txt x={IN_CX} y={IN_Y + 42} size={24} color={C.ivory} o={intro * 0.88}>
        {sharedFeed > 0.2 ? '同一份牌桌观测' : '牌桌观测'}
      </Txt>
      <Txt x={IN_CX} y={IN_Y + 104} size={40} mono weight={700} color={C.ivory} o={intro}>
        1012 × 34
      </Txt>
      <Txt x={IN_CX} y={IN_Y + 166} size={24} mono color={C.dim} o={intro * 0.9}>
        34,408 特征
      </Txt>

      {/* ================= 上路：AI 决策管线（M00 -> 46 根柱子） ================= */}
      <Txt x={MODEL_X} y={136} size={24} align="left" color={C.ivory} o={upTextOp * 0.85}>
        上路 · AI 决策管线
      </Txt>

      {/* 上路 M00 模型块（第一拍灰色玻璃亮起，第二拍退成线稿） */}
      <div
        style={{
          position: 'absolute',
          left: MODEL_X,
          top: UP_MODEL_Y,
          width: MODEL_W,
          height: UP_MODEL_H,
          borderRadius: 10,
          background: C.glass,
          opacity: upFillOp,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: MODEL_X,
          top: UP_MODEL_Y,
          width: MODEL_W,
          height: UP_MODEL_H,
          borderRadius: 10,
          border: `${lerp(2, 1.4, toBeat2)}px ${toBeat2 > 0.5 ? 'dashed' : 'solid'} ${
            toBeat2 > 0.5 ? C.dim : C.glassEdge
          }`,
          opacity: upWireOp,
          overflow: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        {/* 内部微缩 40 层残差栈竖纹 */}
        <svg width={MODEL_W} height={UP_MODEL_H} style={{position: 'absolute', inset: 0, opacity: 0.16}}>
          {Array.from({length: 12}, (_, i) => (
            <line
              key={`m00-l-${i}`}
              x1={22 + i * 22}
              y1={16}
              x2={22 + i * 22}
              y2={UP_MODEL_H - 16}
              stroke={C.ivory}
              strokeWidth={1}
            />
          ))}
        </svg>
      </div>
      <Txt x={MODEL_X + MODEL_W / 2} y={UP_MODEL_Y + 66} size={46} mono weight={700} color={C.ivory} o={upTextOp}>
        M00
      </Txt>
      <Txt x={MODEL_X + MODEL_W / 2} y={UP_MODEL_Y + 124} size={24} color={C.ivory} o={upTextOp * 0.78}>
        40 层主决策网络
      </Txt>

      {/* 上路输出：46 根动作柱容器 */}
      <div
        style={{
          position: 'absolute',
          left: UP_OUT_X,
          top: UP_OUT_Y,
          width: UP_OUT_W,
          height: UP_OUT_H,
          borderRadius: 10,
          background: C.glass,
          opacity: upFillOp * 0.75,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: UP_OUT_X,
          top: UP_OUT_Y,
          width: UP_OUT_W,
          height: UP_OUT_H,
          borderRadius: 10,
          border: `${lerp(1.8, 1.3, toBeat2)}px ${toBeat2 > 0.5 ? 'dashed' : 'solid'} ${
            toBeat2 > 0.5 ? C.dim : C.glassEdge
          }`,
          opacity: upWireOp,
          boxSizing: 'border-box',
        }}
      />
      <Txt x={UP_OUT_X + 26} y={UP_OUT_Y + 30} size={24} align="left" color={C.ivory} o={upTextOp * 0.9}>
        46 个动作 Q 值输出
      </Txt>
      <Txt x={UP_OUT_X + UP_OUT_W - 26} y={UP_OUT_Y + 30} size={24} align="right" mono color={C.ivory} o={upTextOp * 0.72 * upperBarsP}>
        14 合法 · 东风最优
      </Txt>

      {/* 地面线 */}
      <div
        style={{
          position: 'absolute',
          left: BAR_X0 - 8,
          top: BAR_BASE_Y,
          width: BAR_X1 - BAR_X0 + 16,
          height: 1.5,
          background: C.line,
          opacity: upWireOp * 0.85,
        }}
      />

      {/* 真实 46 根柱子（合法 14 根按真实 Q 值高度，非法 32 根仅留基座短横） */}
      {Q_M00_46.map((q, i) => {
        const cx = barX(i);
        const rise = spread(t, tL0 + 0.05, i, 52, 0.45);
        if (rise <= 0.005) return null;
        const legal = MASK_46[i];
        const isEast = i === IDX_E;
        const is5m = i === IDX_5M;

        if (!legal) {
          return (
            <div
              key={`b-${i}`}
              style={{
                position: 'absolute',
                left: cx - 6,
                top: BAR_BASE_Y - 3,
                width: 12,
                height: 3,
                background: C.dim,
                opacity: rise * upWireOp * 0.55,
              }}
            />
          );
        }

        const h = barH(q) * rise;
        const borderCol = isEast ? C.ivory : C.glassEdge;
        return (
          <div
            key={`b-${i}`}
            style={{
              position: 'absolute',
              left: cx - 6.5,
              top: BAR_BASE_Y - h,
              width: 13,
              height: h,
              borderRadius: '2px 2px 0 0',
              background: isEast ? `${C.ivory}44` : `${C.ivory}1A`,
              border: `${isEast ? 1.8 : 1.2}px solid ${borderCol}`,
              opacity: lerp(1, 0.35, toBeat2) * rise,
              boxSizing: 'border-box',
            }}
          />
        );
      })}

      {/* 最高两根合法柱标注（東 / 5m） */}
      <Txt
        x={barX(IDX_E)}
        y={BAR_BASE_Y - barH(Q_M00_46[IDX_E]) - 22}
        size={24}
        weight={700}
        color={C.ivory}
        o={upTextOp * ramp(t, tL0 + 0.85, 0.45)}
      >
        东风
      </Txt>
      <Txt
        x={barX(IDX_5M)}
        y={BAR_BASE_Y - barH(Q_M00_46[IDX_5M]) - 22}
        size={24}
        mono
        color={C.ivory}
        o={upTextOp * 0.78 * ramp(t, tL0 + 0.95, 0.45)}
      >
        五万
      </Txt>

      {/* ================= 下路：独立读牌管线（BeliefNet -> 热力图 -> HUD 小屏） ================= */}
      <Txt
        x={MODEL_X}
        y={534}
        size={24}
        align="left"
        color={dnLit > 0.15 ? C.violet : C.dim}
        o={intro * lerp(0.45, 0.96, dnLit)}
      >
        下路 · 独立读牌管线
      </Txt>

      {/* 下路 BeliefNet 模块（第一拍线稿，第二拍填成淡紫玻璃） */}
      <div
        style={{
          position: 'absolute',
          left: MODEL_X,
          top: DN_MODEL_Y,
          width: MODEL_W,
          height: DN_MODEL_H,
          borderRadius: 10,
          background: `${C.violet}24`,
          opacity: dnLit,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: MODEL_X,
          top: DN_MODEL_Y,
          width: MODEL_W,
          height: DN_MODEL_H,
          borderRadius: 10,
          border: `${lerp(1.4, 2.2, dnLit)}px ${dnLit < 0.7 ? 'dashed' : 'solid'} ${
            dnLit > 0.15 ? C.violet : C.dim
          }`,
          opacity: dnWireOp,
          overflow: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        {/* 内部极淡扫描纹理，呼应读牌概率估计 */}
        <svg
          width={MODEL_W}
          height={DN_MODEL_H}
          style={{position: 'absolute', inset: 0, opacity: 0.16 * dnLit}}
        >
          {Array.from({length: 5}, (_, i) => (
            <line
              key={`bn-h-${i}`}
              x1={16}
              y1={28 + i * 27}
              x2={MODEL_W - 16}
              y2={28 + i * 27}
              stroke={C.violet}
              strokeWidth={1}
            />
          ))}
        </svg>
      </div>
      <Txt
        x={MODEL_X + MODEL_W / 2}
        y={DN_MODEL_Y + 66}
        size={40}
        mono
        weight={700}
        color={dnLit > 0.2 ? C.ivory : C.dim}
        o={intro * lerp(0.42, 1, dnLit)}
      >
        BeliefNet
      </Txt>
      <Txt
        x={MODEL_X + MODEL_W / 2}
        y={DN_MODEL_Y + 124}
        size={24}
        color={dnLit > 0.2 ? C.violet : C.dim}
        o={intro * lerp(0.38, 0.95, dnLit)}
      >
        猜手牌网络
      </Txt>

      {/* 下路输出 1：三家读牌热力图（像暗房相纸一样慢慢显影，5m 列暗红） */}
      <div
        style={{
          position: 'absolute',
          left: HEAT_X,
          top: HEAT_Y,
          width: HEAT_W,
          height: HEAT_H,
          borderRadius: 10,
          background: `${C.violet}12`,
          opacity: heatWire,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: HEAT_X,
          top: HEAT_Y,
          width: HEAT_W,
          height: HEAT_H,
          borderRadius: 10,
          border: `${lerp(1.4, 2, heatWire)}px ${heatWire < 0.7 ? 'dashed' : 'solid'} ${
            heatWire > 0.15 ? C.violet : C.dim
          }`,
          opacity: intro * lerp(0.34, 0.95, Math.max(dnLit * 0.45, heatWire)),
          overflow: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        {/* 暗房显影扫描光带（极克制的低透明淡紫光条，无霓虹外发光） */}
        {heatSweep > 0 && heatSweep < 1 && (
          <div
            style={{
              position: 'absolute',
              left: lerp(80, HEAT_W, easeOut(heatSweep)) - 42,
              top: 52,
              width: 84,
              height: HEAT_H - 94,
              background: `linear-gradient(90deg, ${C.violet}00, ${C.violet}33, ${C.violet}00)`,
              opacity: Math.sin(heatSweep * Math.PI),
            }}
          />
        )}
      </div>

      {/* 热力图顶栏标题与 5m 实测待牌概率 */}
      <Txt
        x={HEAT_X + 22}
        y={HEAT_Y + 30}
        size={24}
        align="left"
        color={heatWire > 0.2 ? C.ivory : C.dim}
        o={intro * lerp(0.38, 0.95, Math.max(dnLit * 0.4, heatWire))}
      >
        三家读牌热力图
      </Txt>
      <Txt
        x={HEAT_RX - 20}
        y={HEAT_Y + 30}
        size={24}
        align="right"
        mono
        weight={700}
        color={C.red}
        o={col5mRed}
      >
        {`对家在等五万 ${WAIT_5M_PCT}`}
      </Txt>

      {/* 三家行标 */}
      {HEAT_ROWS.map((row, rIdx) => (
        <Txt
          key={row.label}
          x={HEAT_X + 22}
          y={HEAT_ROW_Y[rIdx]}
          size={24}
          align="left"
          color={row.isToimen && heatWire > 0.2 ? C.ivory : C.dim}
          o={intro * lerp(0.32, row.isToimen ? 0.96 : 0.65, Math.max(dnLit * 0.35, heatWire))}
        >
          {row.label}
        </Txt>
      ))}

      {/* 3 × 34 暗房相纸热力格 */}
      {HEAT_ROWS.map((row, rIdx) =>
        row.values.map((val, cIdx) => {
          const cx = heatColX(cIdx);
          const cy = HEAT_ROW_Y[rIdx];
          const is5m = cIdx === IDX_5M;

          // 暗房显影节拍：高密度区域先渗出轮廓，低密度区域随后浸润定影
          const devDelay =
            (cIdx / 34) * 1.15 + (1 - val) * 0.55 + (row.isToimen ? 0 : 0.28);
          const dev = easeOut((t - heatDevT0 - devDelay) / 0.95);

          // 基础底格线稿（暗房相纸格）
          const baseGridOp = intro * lerp(0.12, 0.24, heatWire);
          // 显影填充强度
          const density = row.isToimen
            ? 0.08 + 0.84 * Math.pow(val, 0.68)
            : 0.05 + 0.22 * val;
          const fillOp = dev * density;
          const redMix = is5m ? col5mRed : 0;

          return (
            <div
              key={`h-${rIdx}-${cIdx}`}
              style={{
                position: 'absolute',
                left: cx - HEAT_CELL_W / 2,
                top: cy - HEAT_CELL_H / 2,
                width: HEAT_CELL_W,
                height: HEAT_CELL_H,
                borderRadius: 2,
                border: `1px solid ${is5m && redMix > 0.3 ? C.red : C.violet}`,
                borderColor:
                  is5m && redMix > 0.3 ? C.red : heatWire > 0.15 ? C.violet : C.dim,
                opacity: Math.max(baseGridOp, dev * (row.isToimen ? 0.95 : 0.55)),
                overflow: 'hidden',
                boxSizing: 'border-box',
              }}
            >
              {/* 淡紫显影层 */}
              {fillOp > 0.005 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: C.violet,
                    opacity: fillOp * (1 - redMix * 0.9),
                  }}
                />
              )}
              {/* 5m 列暗红定影层 */}
              {is5m && redMix > 0.005 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: C.red,
                    opacity: redMix * (row.isToimen ? 0.95 : 0.42),
                  }}
                />
              )}
            </div>
          );
        }),
      )}

      {/* 5m 整列暗红高亮框 */}
      {col5mRed > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: heatColX(IDX_5M) - HEAT_CELL_W / 2 - 3,
            top: HEAT_ROW_Y[0] - HEAT_CELL_H / 2 - 4,
            width: HEAT_CELL_W + 6,
            height: HEAT_ROW_Y[2] - HEAT_ROW_Y[0] + HEAT_CELL_H + 8,
            borderRadius: 3,
            border: `2px solid ${C.red}`,
            opacity: col5mRed * 0.95,
            boxSizing: 'border-box',
          }}
        />
      )}

      {/* 热力图底部分组基线与花色标（5m 定影后，萬 组中点清晰切为暗红 5m） */}
      {SUIT_GROUPS.map(([name, a, b]) => {
        const xl = heatColX(a) - HEAT_CELL_W / 2;
        const xr = heatColX(b) + HEAT_CELL_W / 2;
        const xm = (xl + xr) / 2;
        const isMan = a === 0;
        const groupOp = intro * lerp(0.3, 0.72, Math.max(dnLit * 0.4, heatWire));
        return (
          <React.Fragment key={name}>
            <div
              style={{
                position: 'absolute',
                left: xl,
                top: 774,
                width: xr - xl,
                height: 1.5,
                background: C.line,
                opacity: groupOp * 0.7,
              }}
            />
            <Txt
              x={xm}
              y={800}
              size={24}
              color={C.dim}
              o={groupOp * (isMan ? 1 - col5mRed : 1)}
            >
              {name}
            </Txt>
          </React.Fragment>
        );
      })}
      <Txt x={heatColX(IDX_5M)} y={800} size={24} mono weight={700} color={C.red} o={col5mRed}>
        五万
      </Txt>

      {/* ================= 下路输出 2：右下角玩家 HUD 小屏图标 ================= */}
      {/* 小屏底座支架线（严守 y <= 838） */}
      <div
        style={{
          position: 'absolute',
          left: SCR_CX - 48,
          top: SCR_Y + SCR_H + 8,
          width: 96,
          height: 3,
          borderRadius: 2,
          background: hudScreenOn > 0.15 ? C.violet : C.dim,
          opacity: intro * lerp(0.32, 0.85, hudScreenOn),
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: SCR_CX - 1.5,
          top: SCR_Y + SCR_H,
          width: 3,
          height: 9,
          background: hudScreenOn > 0.15 ? C.violet : C.dim,
          opacity: intro * lerp(0.32, 0.85, hudScreenOn),
        }}
      />

      {/* 小屏主外壳 */}
      <div
        style={{
          position: 'absolute',
          left: SCR_X,
          top: SCR_Y,
          width: SCR_W,
          height: SCR_H,
          borderRadius: 12,
          background: `${C.violet}18`,
          opacity: hudScreenOn,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: SCR_X,
          top: SCR_Y,
          width: SCR_W,
          height: SCR_H,
          borderRadius: 12,
          border: `${lerp(1.5, 2.4, hudScreenOn)}px ${hudScreenOn < 0.65 ? 'dashed' : 'solid'} ${
            hudScreenOn > 0.15 ? C.violet : C.dim
          }`,
          opacity: intro * lerp(0.35, 1, hudScreenOn),
          overflow: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        {/* 顶栏分隔线 */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 46,
            width: '100%',
            height: 1.5,
            background: hudScreenOn > 0.15 ? C.violet : C.dim,
            opacity: 0.45,
          }}
        />
        {/* 顶栏右侧两个极简窗格点 */}
        <div
          style={{
            position: 'absolute',
            right: 16,
            top: 19,
            display: 'flex',
            gap: 8,
          }}
        >
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: 99,
              background: hudScreenOn > 0.2 ? C.violet : C.dim,
              opacity: 0.75,
            }}
          />
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: 99,
              background: hudScreenOn > 0.2 ? C.ivory : C.dim,
              opacity: 0.55,
            }}
          />
        </div>

        {/* 屏内分隔细线 */}
        <div
          style={{
            position: 'absolute',
            left: 26,
            top: 166,
            width: SCR_W - 52,
            height: 1.2,
            background: C.line,
            opacity: hudCompareOn * 0.5,
          }}
        />
      </div>

      {/* 小屏文字内容 */}
      <Txt
        x={SCR_X + 18}
        y={SCR_Y + 24}
        size={24}
        align="left"
        color={hudScreenOn > 0.2 ? C.violet : C.dim}
        o={intro * lerp(0.4, 0.98, hudScreenOn)}
      >
        玩家 HUD
      </Txt>
      <Txt x={SCR_CX} y={SCR_Y + 76} size={24} color={C.ivory} o={hudScreenOn * 0.9}>
        五万 危险度
      </Txt>
      <Txt x={SCR_CX} y={SCR_Y + 130} size={42} mono weight={700} color={C.red} o={hudScreenOn}>
        {RISK_5M_PCT}
      </Txt>
      <Txt x={SCR_CX} y={SCR_Y + 194} size={26} mono color={C.ivory} o={hudCompareOn * 0.9}>
        {`東  ${RISK_E_PCT}`}
      </Txt>
      <Txt x={SCR_CX} y={SCR_Y + 238} size={24} color={C.violet} o={hudScreenOn * 0.92}>
        仅给玩家看
      </Txt>

      {/* 右下角出处标注（本镜全为真实推理数据，写出处不标示意） */}
      <Corner text="真实推理输出 · M00 & BeliefNet FP16 ONNX" o={ramp(t, 0.8, 0.5)} />
    </>
  );
};
