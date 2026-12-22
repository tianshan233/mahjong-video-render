// S15 为什么输（分镜 v5.1 §十 #7：淡紫概率云 + 灰白横条 + 金色只留小标签 + M00 2.47545 青绿唯一结论强调）
import React from 'react';
import {ph, 
  C,
  Corner,
  Hud,
  MONO,
  Pill,
  Ruler,
  SANS,
  Txt,
  clamp01,
  cue,
  easeOut,
  lerp,
  ramp,
  rx,
  shot,
  shotDur,
  spread,
  win,
  at,
} from '../kit';

// ---------- 20k 确认卷实测数据（同卷对照，一字不差） ----------
const FULU_M00 = 27.56;
const FULU_ARM_A = 33.10;
const FULU_SCALE = 40; // 0% 起算诚实比例尺

const DEAL_M00 = 12.40;
const DEAL_ARM_A = 13.96;
const DEAL_SCALE = 16; // 0% 起算诚实比例尺

const RANK_ARM_A = 2.50845;
const RANK_ARM_B = 2.48995;
const RANK_M00 = 2.47545;

// ---------- 左侧示意区（局部坐标 620×300，归位原点 x=116, y=182） ----------
const DIAG_X = 116;
const DIAG_Y = 182;
const DIAG_W = 620;
const DIAG_H = 300;

// 4×3 输入格（标准答案：确定的 1/0 离散布局）
const GRID_COLS = 4;
const GRID_ROWS = 3;
const GRID_TRUTH: readonly number[] = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0];
const GRID_PROB_ALPHA: readonly number[] = [
  0.22, 0.34, 0.28, 0.18, 0.31, 0.26, 0.36, 0.24, 0.20, 0.29, 0.25, 0.19,
];

// 淡紫概率云团（确定性参数，无随机）
const CLOUD_PUFFS: ReadonlyArray<{
  id: string;
  cx: number;
  cy: number;
  r: number;
  sx: number;
  sy: number;
  phase: number;
  op: number;
}> = [
  {id: 'p0', cx: 68, cy: 112, r: 92, sx: 8, sy: 6, phase: 0.4, op: 0.56},
  {id: 'p1', cx: 146, cy: 142, r: 102, sx: 10, sy: 7, phase: 1.7, op: 0.52},
  {id: 'p2', cx: 102, cy: 196, r: 88, sx: 7, sy: 9, phase: 3.1, op: 0.48},
  {id: 'p3', cx: 186, cy: 106, r: 84, sx: 9, sy: 6, phase: 4.3, op: 0.44},
  {id: 'p4', cx: 132, cy: 156, r: 114, sx: 6, sy: 8, phase: 5.2, op: 0.38},
];

// 网络内部 4 层灰白玻璃板
const NET_LAYERS = [0, 1, 2, 3] as const;

// ---------- 上半屏右侧：两组同卷横条对照（y=182..474，避开右上 HUD） ----------
const BAR_LABEL_X = 808;
const BAR_X0 = 918;
const BAR_MAX_W = 670;
const BAR_H = 38;
const BAR_GAP = 12;

const FULU_Y = 232;
const DEAL_Y = 368;

// ---------- 下半屏：20k 确认卷平均顺位标尺（严格 y <= 840） ----------
const DIVIDER_Y = 504;
const RULER_X0 = 240;
const RULER_X1 = 1680;
const RULER_Y = 736;
const RULER_LO = 2.468;
const RULER_HI = 2.516;
const RULER_TICKS = [2.47, 2.48, 2.49, 2.50, 2.51];

const X_M00 = rx(RANK_M00, RULER_X0, RULER_X1, RULER_LO, RULER_HI); // 463.5
const X_ARM_B = rx(RANK_ARM_B, RULER_X0, RULER_X1, RULER_LO, RULER_HI); // 898.5
const X_ARM_A = rx(RANK_ARM_A, RULER_X0, RULER_X1, RULER_LO, RULER_HI); // 1453.5

const PILL_Y = 584;
const NUM_Y = 640;

type MetricRowProps = {
  title: string;
  y: number;
  m00Val: number;
  armAVal: number;
  scale: number;
  baseP: number;
  stretchP: number;
  groupOp: number;
};

const MetricGroup: React.FC<MetricRowProps> = ({
  title,
  y,
  m00Val,
  armAVal,
  scale,
  baseP,
  stretchP,
  groupOp,
}) => {
  if (groupOp <= 0.005) return null;

  const wM00Full = (m00Val / scale) * BAR_MAX_W;
  const wArmAFull = (armAVal / scale) * BAR_MAX_W;
  const wM00 = wM00Full * baseP;

  // 天眼直喂条：先同步到达基准长度，再越过基准线向外明显拉长
  const armABaseW = wM00Full * clamp01(baseP * 1.12);
  const wExtra = (wArmAFull - wM00Full) * stretchP;
  const wArmA = armABaseW + wExtra;

  const shownArmA =
    stretchP >= 0.995
      ? armAVal.toFixed(2)
      : lerp(m00Val, armAVal, stretchP).toFixed(2);
  const shownM00 = m00Val.toFixed(2);

  const row1Y = y;
  const row2Y = y + BAR_H + BAR_GAP;
  const midY = y + BAR_H + BAR_GAP / 2;

  return (
    <div style={{position: 'absolute', inset: 0, opacity: groupOp}}>
      {/* 指标名 */}
      <Txt
        x={BAR_LABEL_X}
        y={midY}
        size={30}
        color={C.ivory}
        align="left"
        weight={600}
      >
        {title}
      </Txt>

      {/* 0% 竖基线 */}
      <div
        style={{
          position: 'absolute',
          left: BAR_X0,
          top: row1Y - 6,
          width: 1.5,
          height: BAR_H * 2 + BAR_GAP + 12,
          background: C.line,
          opacity: 0.75 * baseP,
        }}
      />

      {/* M00 基准对照条（灰白玻璃） */}
      <div
        style={{
          position: 'absolute',
          left: BAR_X0,
          top: row1Y,
          width: Math.max(0, wM00),
          height: BAR_H,
          background: C.glass,
          border: `1.5px solid ${C.glassEdge}`,
          borderLeft: 'none',
          borderRadius: '0 4px 4px 0',
          boxSizing: 'border-box',
        }}
      />
      <Txt
        x={BAR_X0 + 16}
        y={row1Y + BAR_H / 2}
        size={24}
        color={C.ivory}
        align="left"
        mono
        o={0.78 * baseP}
      >
        M00
      </Txt>
      <Txt
        x={BAR_X0 + wM00 + 16}
        y={row1Y + BAR_H / 2}
        size={28}
        color={C.ivory}
        align="left"
        mono
        o={0.82 * baseP}
      >
        {`${shownM00}%`}
      </Txt>

      {/* 天眼直喂条（灰白底 + 拉长溢出高亮段） */}
      <div
        style={{
          position: 'absolute',
          left: BAR_X0,
          top: row2Y,
          width: Math.max(0, wArmA),
          height: BAR_H,
          background: `${C.ivory}20`,
          border: `1.5px solid ${C.line}`,
          borderLeft: 'none',
          borderRadius: '0 4px 4px 0',
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        {wExtra > 1 && (
          <div
            style={{
              position: 'absolute',
              left: wM00Full,
              top: 0,
              width: Math.max(0, wExtra),
              height: BAR_H,
              background: `${C.ivory}42`,
              borderLeft: `2px solid ${C.ivory}`,
              boxSizing: 'border-box',
            }}
          />
        )}
      </div>

      {/* M00 基准对齐竖虚线，一眼看出超出的长度 */}
      {baseP > 0.35 && (
        <div
          style={{
            position: 'absolute',
            left: BAR_X0 + wM00Full,
            top: row1Y - 6,
            width: 0,
            height: BAR_H * 2 + BAR_GAP + 12,
            borderLeft: `1.5px dashed ${C.dim}`,
            opacity: clamp01((baseP - 0.35) / 0.65),
          }}
        />
      )}

      <Txt
        x={BAR_X0 + 16}
        y={row2Y + BAR_H / 2}
        size={24}
        color={C.ivory}
        align="left"
        weight={500}
        o={0.95 * baseP}
      >
        天眼直喂
      </Txt>
      <Txt
        x={BAR_X0 + wArmA + 16}
        y={row2Y + BAR_H / 2}
        size={32}
        color={C.ivory}
        align="left"
        mono
        weight={700}
        o={clamp01(baseP * 1.1)}
      >
        {`${shownArmA}%`}
      </Txt>
    </div>
  );
};

export const S15: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  void frame;

  const s = shot('S15');
  const D = shotDur('S15');

  // 旁白三句起止时刻（镜内秒）
  const tL0 = ph('S15', '问题出在哪'); // 0.600s: 原因很简单。天眼一直看的是标准答案。答案一旦变成“大概”，它就不会打了。
  const d0 = s.lines[0]?.a_dur ?? 6.067;

  const tL1 = ph('S15', '拿到猜测的天'); // 7.440s: 拿到猜测的天眼，疯狂地吃碰，放铳率涨到了将近百分之十四，比从不作弊的模型还高。就算专门训练它适应模糊，也只是追回了一部分。
  const d1 = s.lines[1]?.a_dur ?? 11.667;

  const tL2 = ph('S15', '被答案喂大的'); // 19.407s: 被答案喂大的眼睛，活不过真正的迷雾。

  // ---------- 第一拍：标准答案 → 淡紫概率云糊上来 → 天眼动作变形 ----------
  const enterP = ramp(t, 0.05, 0.65);
  const gridP = ramp(t, ph('S15', '天眼从来看的'), 0.7);
  const cloudP = ramp(t, ph('S15', '准答案'), 1.35);
  const breakP = ramp(t, ph('S15', '大概'), 0.9);

  // ---------- 转场：左侧示意块从画布中心滑归左上，让出右侧与下半屏 ----------
  const shiftP = ramp(t, tL1 - 0.55, 0.95);
  const diagTx = lerp(530, 0, shiftP);
  const diagTy = lerp(120, 0, shiftP);
  const diagScale = lerp(1.18, 1.0, shiftP);

  // ---------- 第二拍：上半屏两组同卷横条对照 ----------
  const linkP = ramp(t, tL1 - 0.1, 0.55);
  const fuluBaseP = easeOut((t - (ph('S15', '测的天眼'))) / 0.65);
  const fuluStretchP = easeOut((t - (ph('S15', '一个劲地吃牌'))) / 0.85);
  const dealBaseP = easeOut((t - (ph('S15', '它的点炮率'))) / 0.65);
  const dealStretchP = easeOut((t - (ph('S15', '将近百分之十四'))) / 0.9);

  // ---------- 第三拍：下半屏 20k 确认卷标尺（Arm A → Arm B → M00） ----------
  const rulerP = ramp(t, ph('S15', '比从不作弊的'), 0.75);
  const armAP = ramp(t, ph('S15', '弊的模型还'), 0.65);
  const arrowAB = easeOut((t - (ph('S15', '就算专门'))) / 0.75);
  const armBP = ramp(t, ph('S15', '适应模糊'), 0.65);
  const arrowBM = easeOut((t - (ph('S15', '也只能追回'))) / 0.65);
  const m00P = ramp(t, ph('S15', '一部分差距'), 0.65);

  // ---------- 终拍：结论青绿高亮，其余退暗形成一镜唯一最亮点 ----------
  const concludeP = ramp(t, tL2 + 0.15, 0.85);
  const upperDim = lerp(1, 0.25, Math.max(rulerP, concludeP, m00P)); // v4：讲 20k 标尺时上半屏退到 25%
  const nonWinDim = lerp(1, 0.52, concludeP);

  // 镜头推进微动（承接 S14 第 2 栏推进感）
  const pushIn = lerp(0.97, 1.0, enterP);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transform: `scale(${pushIn})`,
        transformOrigin: '50% 42%',
      }}
    >
      {/* 常驻 HUD：stage=2，step=2（为什么输）亮起 */}
      <Hud
        stage={2}
        step={2}
        cand="候选 46 → 14"
        o={win(t, 0, D + 1, 0.45, 0.4)}
      />

      {/* ==================== 上半屏左侧：淡紫概率云糊上天眼网络 ==================== */}
      <div
        style={{
          position: 'absolute',
          left: DIAG_X,
          top: DIAG_Y,
          width: DIAG_W,
          height: DIAG_H,
          transform: `translate(${diagTx}px, ${diagTy}px) scale(${diagScale})`,
          transformOrigin: 'center center',
          opacity: enterP * lerp(1, 0.4, Math.max(concludeP, rulerP)),
        }}
      >
        {/* 输入端状态标签：标准答案 → 淡紫概率云 */}
        <Txt
          x={124}
          y={22}
          size={24}
          color={C.ivory}
          o={(1 - cloudP) * enterP}
        >
          标准答案
        </Txt>
        <Txt x={124} y={22} size={24} color={C.violet} o={cloudP}>
          模糊概率云
        </Txt>

        {/* 金色只留在小标签（v5.1 §十 #7） */}
        <Pill x={412} y={22} color={C.gold} size={22} o={enterP}>
          天眼网络
        </Pill>

        {/* 左侧输入 4×3 离散矩阵框 */}
        <div
          style={{
            position: 'absolute',
            left: 24,
            top: 56,
            width: 200,
            height: 162,
            borderRadius: 8,
            background: C.glass,
            border:
              cloudP > 0.45
                ? `1.5px dashed ${C.violet}`
                : `1.5px solid ${C.glassEdge}`,
            overflow: 'hidden',
            boxSizing: 'border-box',
          }}
        >
          {/* 12 个格子：清晰离散 0/1 逐渐被淡紫概率分布淹没 */}
          {GRID_TRUTH.map((val, idx) => {
            const col = idx % GRID_COLS;
            const row = Math.floor(idx / GRID_COLS);
            const cellP = spread(t, ph('S15', '天眼从来看的'), col + row, 14, 0.35);
            const clearFill = val === 1 ? 0.36 * (1 - cloudP * 0.85) : 0;
            const pulse =
              0.5 + 0.5 * Math.sin(t * 2.1 + idx * 1.15);
            const violetFill =
              cloudP * (GRID_PROB_ALPHA[idx] + 0.14 * pulse);

            const cx = 14 + col * 44;
            const cy = 14 + row * 46;

            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: cx,
                  top: cy,
                  width: 38,
                  height: 38,
                  borderRadius: 4,
                  border: `1.2px solid ${
                    cloudP > 0.5 ? `${C.violet}66` : C.line
                  }`,
                  background:
                    clearFill > 0.01
                      ? `${C.ivory}${Math.round(clearFill * 255)
                          .toString(16)
                          .padStart(2, '0')}`
                      : 'transparent',
                  opacity: Math.max(0.25, cellP) * gridP,
                  overflow: 'hidden',
                  boxSizing: 'border-box',
                }}
              >
                {/* 淡紫模糊填充 */}
                {violetFill > 0.01 && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: C.violet,
                      opacity: violetFill,
                    }}
                  />
                )}
                {/* 清晰态 1/0 读数 */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: MONO,
                    fontSize: 20,
                    fontWeight: val === 1 ? 700 : 400,
                    color: val === 1 ? C.ivory : C.dim,
                    opacity: (1 - cloudP) * cellP,
                  }}
                >
                  {val}
                </div>
                {/* 模糊态“大概”符号 */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: MONO,
                    fontSize: 20,
                    color: C.violet,
                    opacity: cloudP * (0.55 + 0.35 * pulse),
                  }}
                >
                  ~
                </div>
              </div>
            );
          })}
        </div>

        {/* 柔和淡紫概率云层（SVG 多层 radialGradient 叠加，无霓虹外发光） */}
        {cloudP > 0.01 && (
          <svg
            width={280}
            height={250}
            style={{
              position: 'absolute',
              left: -16,
              top: 18,
              pointerEvents: 'none',
              overflow: 'visible',
            }}
          >
            <defs>
              {CLOUD_PUFFS.map((p) => (
                <radialGradient
                  key={p.id}
                  id={`s15-cloud-${p.id}`}
                  cx="50%"
                  cy="50%"
                  r="50%"
                >
                  <stop offset="0%" stopColor={C.violet} stopOpacity={p.op} />
                  <stop
                    offset="55%"
                    stopColor={C.violet}
                    stopOpacity={p.op * 0.42}
                  />
                  <stop offset="100%" stopColor={C.violet} stopOpacity={0} />
                </radialGradient>
              ))}
            </defs>
            {CLOUD_PUFFS.map((p, i) => {
              const localP = clamp01(cloudP * 1.35 - i * 0.09);
              const driftX = Math.sin(t * 0.9 + p.phase) * p.sx;
              const driftY = Math.cos(t * 0.75 + p.phase) * p.sy;
              const entryX = lerp(-42, 0, easeOut(localP));
              return (
                <circle
                  key={p.id}
                  cx={p.cx + driftX + entryX}
                  cy={p.cy + driftY}
                  r={p.r * lerp(0.55, 1.0 + 0.08 * concludeP, easeOut(localP))}
                  fill={`url(#s15-cloud-${p.id})`}
                  opacity={localP}
                />
              );
            })}
          </svg>
        )}

        {/* 输入 → 天眼网络的信号流连线 + 右端输出变形条 */}
        <svg
          width={DIAG_W}
          height={DIAG_H}
          style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
        >
          {/* 三条输入流线：清晰白线 → 淡紫波动虚线 */}
          {[96, 137, 178].map((ly, i) => {
            const wave =
              cloudP * Math.sin(t * 3.4 + i * 2.1) * 7;
            const d = `M 230 ${ly} Q 272 ${ly + wave}, 314 ${ly}`;
            return (
              <path
                key={i}
                d={d}
                fill="none"
                stroke={cloudP > 0.35 ? C.violet : C.line}
                strokeWidth={1.8}
                strokeDasharray={cloudP > 0.35 ? '6 5' : undefined}
                opacity={0.78 * enterP}
              />
            );
          })}

          {/* 网络右侧 3 根迷你动作输出条：收到模糊分布后动作明显变形 */}
          {[
            {y: 92, baseW: 36, bentW: 78, op: 0.95},
            {y: 132, baseW: 58, bentW: 28, op: 0.55},
            {y: 172, baseW: 44, bentW: 66, op: 0.8},
          ].map((b, i) => {
            const wobble =
              breakP * Math.sin(t * 4.2 + i * 1.7) * 3.5;
            const w = lerp(b.baseW, b.bentW, breakP) + wobble;
            return (
              <rect
                key={i}
                x={518}
                y={b.y}
                width={Math.max(12, w)}
                height={14}
                rx={3}
                fill={i === 0 && breakP > 0.4 ? C.ivory : C.glassEdge}
                opacity={b.op * enterP}
              />
            );
          })}
        </svg>

        {/* 天眼网络本体：4 层灰白半透明玻璃片，收到迷雾后产生细微错位失稳 */}
        {NET_LAYERS.map((layerIdx) => {
          const baseX = 324 + layerIdx * 48;
          const jitterY =
            breakP *
            Math.sin(t * 3.1 + layerIdx * 1.85) *
            (2.5 + layerIdx * 1.1);
          const tilt =
            breakP *
            Math.cos(t * 2.4 + layerIdx * 1.4) *
            (layerIdx % 2 === 0 ? 1.8 : -1.8);
          return (
            <div
              key={layerIdx}
              style={{
                position: 'absolute',
                left: baseX,
                top: 66 + jitterY,
                width: 30,
                height: 142,
                borderRadius: 5,
                background: C.glass,
                border: `1.5px solid ${C.glassEdge}`,
                transform: `rotate(${tilt}deg)`,
                boxSizing: 'border-box',
              }}
            >
              {/* 玻璃板内淡淡的紫色迷雾渗入 */}
              {cloudP > 0.2 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 4,
                    background: C.violet,
                    opacity:
                      clamp01((cloudP - 0.2) / 0.8) *
                      (0.24 - layerIdx * 0.03),
                  }}
                />
              )}
            </div>
          );
        })}

        {/* 下方状态说明 */}
        <Txt
          x={412}
          y={254}
          size={24}
          color={C.dim}
          o={(1 - breakP) * gridP}
        >
          输入清晰 · 决策稳定
        </Txt>
        <Txt x={412} y={254} size={24} color={C.ivory} o={breakP}>
          分布失配 · 动作变形
        </Txt>
      </div>

      {/* 因果连接折线：天眼变形出口 → 右侧副露 / 放铳两组横条 */}
      {linkP > 0.01 && (
        <svg
          width={1920}
          height={520}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            pointerEvents: 'none',
            opacity: linkP * upperDim,
          }}
        >
          <path
            d={`M 736 322 L 766 322 L 766 276 L 796 276`}
            fill="none"
            stroke={C.dim}
            strokeWidth={1.6}
          />
          <path
            d={`M 766 322 L 766 412 L 796 412`}
            fill="none"
            stroke={C.dim}
            strokeWidth={1.6}
          />
        </svg>
      )}

      {/* ==================== 上半屏右侧：同卷两组横条对照 ==================== */}
      <Txt
        x={BAR_LABEL_X}
        y={192}
        size={24}
        color={C.dim}
        align="left"
        o={fuluBaseP * upperDim}
      >
        同卷动作对比 · 20k 确认卷
      </Txt>

      <MetricGroup
        title="副露"
        y={FULU_Y}
        m00Val={FULU_M00}
        armAVal={FULU_ARM_A}
        scale={FULU_SCALE}
        baseP={fuluBaseP}
        stretchP={fuluStretchP}
        groupOp={clamp01(fuluBaseP * 1.4) * upperDim}
      />

      <MetricGroup
        title="放铳"
        y={DEAL_Y}
        m00Val={DEAL_M00}
        armAVal={DEAL_ARM_A}
        scale={DEAL_SCALE}
        baseP={dealBaseP}
        stretchP={dealStretchP}
        groupOp={clamp01(dealBaseP * 1.4) * upperDim}
      />

      {/* ==================== 下半屏：20k 确认卷标尺 ==================== */}
      {/* 分隔线 */}
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: DIVIDER_Y,
          width: 1680 * rulerP,
          height: 1.2,
          background: C.dim,
          opacity: 0.45 * rulerP,
        }}
      />

      {/* 标尺区标题与方向说明（越低越强） */}
      <Txt
        x={120}
        y={536}
        size={24}
        color={C.ivory}
        align="left"
        o={0.82 * rulerP}
      >
        20k 确认卷 · 平均顺位
      </Txt>
      <Txt
        x={1800}
        y={536}
        size={24}
        color={C.dim}
        align="right"
        o={0.9 * rulerP}
      >
        ← 数值越低越强
      </Txt>

      {/* 横向标尺（kit Ruler 组件，y=736，刻度数字在 y=770，严守 y <= 840） */}
      <Ruler
        x0={RULER_X0}
        x1={RULER_X1}
        y={RULER_Y}
        lo={RULER_LO}
        hi={RULER_HI}
        ticks={RULER_TICKS}
        o={rulerP}
        fmt={(v) => v.toFixed(2)}
        note="轴从 2.468 起（已截断）"
      />

      {/* 标尺上的三段引线、节点与演进箭头 */}
      <svg
        width={1920}
        height={840}
        style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none'}}
      >
        {/* Arm A 竖引线 + 节点 */}
        {armAP > 0.01 && (
          <g opacity={armAP * nonWinDim}>
            <line
              x1={X_ARM_A}
              y1={676}
              x2={X_ARM_A}
              y2={RULER_Y}
              stroke={C.line}
              strokeWidth={2}
            />
            <circle cx={X_ARM_A} cy={RULER_Y} r={7} fill={C.ivory} />
          </g>
        )}

        {/* 箭头 1：Arm A → Arm B（向右回退→向左追回一部分） */}
        {arrowAB > 0.01 && (
          <g opacity={arrowAB * nonWinDim}>
            <line
              x1={1330}
              y1={NUM_Y}
              x2={lerp(1330, 1024, arrowAB)}
              y2={NUM_Y}
              stroke={C.line}
              strokeWidth={2}
              strokeDasharray="6 5"
            />
            {arrowAB > 0.7 && (
              <polyline
                points="1038,631 1024,640 1038,649"
                fill="none"
                stroke={C.line}
                strokeWidth={2}
              />
            )}
          </g>
        )}

        {/* Arm B 竖引线 + 节点 */}
        {armBP > 0.01 && (
          <g opacity={armBP * nonWinDim}>
            <line
              x1={X_ARM_B}
              y1={676}
              x2={X_ARM_B}
              y2={RULER_Y}
              stroke={C.line}
              strokeWidth={2}
            />
            <circle cx={X_ARM_B} cy={RULER_Y} r={7} fill={C.ivory} />
          </g>
        )}

        {/* 箭头 2：Arm B → M00 */}
        {arrowBM > 0.01 && (
          <g opacity={arrowBM}>
            <line
              x1={776}
              y1={NUM_Y}
              x2={lerp(776, 594, arrowBM)}
              y2={NUM_Y}
              stroke={concludeP > 0.25 ? C.teal : C.line}
              strokeWidth={concludeP > 0.25 ? 2.4 : 2}
            />
            {arrowBM > 0.7 && (
              <polyline
                points="608,631 594,640 608,649"
                fill="none"
                stroke={concludeP > 0.25 ? C.teal : C.line}
                strokeWidth={concludeP > 0.25 ? 2.4 : 2}
              />
            )}
          </g>
        )}

        {/* M00 竖引线 + 节点（结论处唯一青绿高亮，无发光阴影） */}
        {m00P > 0.01 && (
          <g opacity={m00P}>
            <line
              x1={X_M00}
              y1={678}
              x2={X_M00}
              y2={RULER_Y}
              stroke={concludeP > 0.2 ? C.teal : C.ivory}
              strokeWidth={concludeP > 0.2 ? 3 : 2}
            />
            {concludeP > 0.1 && (
              <circle
                cx={X_M00}
                cy={RULER_Y}
                r={lerp(9, 15, concludeP)}
                fill="none"
                stroke={C.teal}
                strokeWidth={2}
                opacity={0.75 * concludeP}
              />
            )}
            <circle
              cx={X_M00}
              cy={RULER_Y}
              r={lerp(7, 9, concludeP)}
              fill={concludeP > 0.2 ? C.teal : C.ivory}
            />
          </g>
        )}
      </svg>

      {/* Arm A：金色小标签 + 46px 数字卡 */}
      <Pill
        x={X_ARM_A}
        y={PILL_Y}
        color={C.gold}
        size={22}
        o={armAP * nonWinDim}
      >
        天眼 · 直接喂猜测
      </Pill>
      <Txt
        x={X_ARM_A}
        y={NUM_Y}
        size={46}
        color={C.ivory}
        mono
        weight={600}
        o={armAP * nonWinDim}
      >
        {RANK_ARM_A.toFixed(5)}
      </Txt>

      {/* 中间过渡短注：追回一部分 */}
      <Txt
        x={(X_ARM_A + X_ARM_B) / 2}
        y={606}
        size={24}
        color={C.dim}
        o={arrowAB * nonWinDim}
      >
        只追回一部分
      </Txt>

      {/* Arm B：灰白标签 + 46px 数字卡 */}
      <Pill
        x={X_ARM_B}
        y={PILL_Y}
        color={C.ivory}
        size={22}
        o={armBP * nonWinDim}
      >
        天眼 · 训练适应模糊
      </Pill>
      <Txt
        x={X_ARM_B}
        y={NUM_Y}
        size={46}
        color={C.ivory}
        mono
        weight={600}
        o={armBP * nonWinDim}
      >
        {RANK_ARM_B.toFixed(5)}
      </Txt>

      {/* M00：结论青绿高亮（字卡 2.50845 → 2.48995 → 2.47545 青绿） */}
      <Pill
        x={X_M00}
        y={PILL_Y}
        color={concludeP > 0.2 ? C.teal : C.ivory}
        size={22}
        o={m00P}
      >
        M00 · 从不作弊
      </Pill>
      <Txt
        x={X_M00}
        y={NUM_Y}
        size={Math.round(lerp(46, 54, concludeP))}
        color={concludeP > 0.2 ? C.teal : C.ivory}
        mono
        weight={700}
        o={m00P}
      >
        {RANK_M00.toFixed(5)}
      </Txt>

      {/* 底部极简说明（确认非示意，真实 20k 确认卷） */}
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 794,
          fontFamily: SANS,
          fontSize: 24,
          color: C.teal,
          opacity: concludeP,
          letterSpacing: '.04em',
        }}
      >
        纯盲眼 M00 胜出
      </div>

      {/* 右下角出处标记（卷别铁律：20,000 局确认卷） */}
      <Corner text="20,000 局确认卷" o={ramp(t, tL1, 0.6)} />
    </div>
  );
};
