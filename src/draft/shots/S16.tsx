// S16 在黑暗里长出来（40层玻璃网络生长 + 251万/48万同版式对比卡 + 12fps白色明暗小牌桌 + 深层淡紫神经元涌现）
import React from 'react';
import {ph, 
  C,
  Corner,
  H,
  Hud,
  MONO,
  Pill,
  SANS,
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

// 确定性伪随机（零 hook、纯帧函数）
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

// 安全画布高度（y > 840 严格留给字幕）
const STAGE_H = 840;

// ---------- 40 层斜角玻璃网络几何（单向左→右：第1层到第40层） ----------
const LAYERS = 40;
const NET_X0 = 735;
const NET_DX = 22.5;
const NET_Y0 = 490;
const NET_DY = -1.45;
const SLAB_W = 86;
const SLAB_H = 276;
const SLAB_SKEW_X = 36;
const SLAB_SKEW_Y = -44;

const layerCenter = (i: number) => ({
  x: NET_X0 + i * NET_DX,
  y: NET_Y0 + i * NET_DY,
});

// 每片斜角玻璃薄片的四个顶点（等距平行四边形）
const slabPoints = (cx: number, cy: number, scale = 1) => {
  const hw = (SLAB_W / 2) * scale;
  const hh = (SLAB_H / 2) * scale;
  const sx = (SLAB_SKEW_X / 2) * scale;
  const sy = (SLAB_SKEW_Y / 2) * scale;
  const x1 = cx - hw + sx;
  const y1 = cy - hh + sy;
  const x2 = cx + hw + sx;
  const y2 = cy - hh - sy;
  const x3 = cx + hw - sx;
  const y3 = cy + hh - sy;
  const x4 = cx - hw - sx;
  const y4 = cy + hh + sy;
  return `${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${x3.toFixed(1)},${y3.toFixed(1)} ${x4.toFixed(1)},${y4.toFixed(1)}`;
};

// 每层内部用于“留下痕迹”的确定性刻痕点
type LayerMark = {layer: number; u: number; v: number; order: number};
const LAYER_MARKS: LayerMark[] = (() => {
  const out: LayerMark[] = [];
  for (let i = 0; i < LAYERS; i++) {
    for (let m = 0; m < 6; m++) {
      const seed = i * 31 + m * 17 + 7;
      out.push({
        layer: i,
        u: (hash(seed) - 0.5) * 0.72,
        v: (hash(seed + 3) - 0.5) * 0.76,
        order: hash(seed + 9),
      });
    }
  }
  return out;
})();

// ---------- 暖白细雨（第一段：人类牌谱 251 万局落入网络） ----------
type RainDrop = {
  id: number;
  xBase: number;
  speed: number;
  phase: number;
  len: number;
  layerIdx: number;
};
const RAIN_DROPS: RainDrop[] = Array.from({length: 58}, (_, id) => {
  const layerIdx = Math.floor(hash(id * 13 + 5) * LAYERS);
  const lc = layerCenter(layerIdx);
  return {
    id,
    xBase: lc.x + (hash(id * 19 + 2) - 0.5) * 70,
    speed: 0.55 + hash(id * 23 + 11) * 0.55,
    phase: hash(id * 29 + 17),
    len: 26 + hash(id * 37 + 3) * 34,
    layerIdx,
  };
});

// ---------- 背景几百张小牌桌（第二段：12fps 抽帧，只在一局结束后白闪） ----------
// 18 列 × 9 行 = 162 张微型线描牌桌，铺在网络与卡片后方景深层
type MiniTable = {
  id: number;
  col: number;
  row: number;
  x: number;
  y: number;
  period: number; // 12fps 步长周期
  phase: number;
  brightTier: number; // 两档白色明暗（审稿修订 #4：禁用红绿，用白色明暗）
  targetLayer: number;
};
const TBL_COLS = 18;
const TBL_ROWS = 9;
const MINI_TABLES: MiniTable[] = (() => {
  const arr: MiniTable[] = [];
  let id = 0;
  for (let r = 0; r < TBL_ROWS; r++) {
    for (let c = 0; c < TBL_COLS; c++) {
      const x = 104 + c * 101 + (r % 2 === 1 ? 18 : 0);
      const y = 106 + r * 82;
      const period = 10 + Math.floor(hash(id * 41 + 3) * 11); // 10..20 步
      const phase = Math.floor(hash(id * 53 + 7) * period);
      const brightTier = hash(id * 67 + 13) > 0.32 ? 1 : 0;
      const targetLayer = Math.floor(hash(id * 71 + 19) * LAYERS);
      arr.push({id, col: c, row: r, x, y, period, phase, brightTier, targetLayer});
      id++;
    }
  }
  return arr;
})();

// ---------- 深层神经元拓扑（第三段：钻进网络深处，淡紫亮起） ----------
// 锚定在网络中深层区域（世界坐标约 x: 1020..1490, y: 310..610）
const DEEP_ANCHOR_X = 1245;
const DEEP_ANCHOR_Y = 456;

type DeepNode = {
  id: number;
  x: number;
  y: number;
  r: number;
  isViolet: boolean;
  waveDist: number; // 从牌河输入端向右传播的距离
};

const DEEP_NODES: DeepNode[] = [
  // 输入层（靠近牌河侧）
  {id: 0, x: 1030, y: 382, r: 5, isViolet: false, waveDist: 0.0},
  {id: 1, x: 1038, y: 454, r: 6.5, isViolet: true, waveDist: 0.2},
  {id: 2, x: 1032, y: 526, r: 5, isViolet: false, waveDist: 0.4},
  // 隐层 A
  {id: 3, x: 1118, y: 344, r: 5, isViolet: false, waveDist: 1.0},
  {id: 4, x: 1126, y: 416, r: 7.5, isViolet: true, waveDist: 1.2},
  {id: 5, x: 1122, y: 488, r: 5.5, isViolet: false, waveDist: 1.5},
  {id: 6, x: 1116, y: 558, r: 5, isViolet: false, waveDist: 1.8},
  // 隐层 B（核心聚落）
  {id: 7, x: 1212, y: 358, r: 5.5, isViolet: false, waveDist: 2.2},
  {id: 8, x: 1218, y: 428, r: 8.5, isViolet: true, waveDist: 2.4},
  {id: 9, x: 1226, y: 498, r: 7.5, isViolet: true, waveDist: 2.8},
  {id: 10, x: 1210, y: 566, r: 5, isViolet: false, waveDist: 3.1},
  // 隐层 C
  {id: 11, x: 1308, y: 348, r: 5, isViolet: false, waveDist: 3.4},
  {id: 12, x: 1316, y: 414, r: 7.5, isViolet: true, waveDist: 3.7},
  {id: 13, x: 1312, y: 486, r: 8.5, isViolet: true, waveDist: 4.1},
  {id: 14, x: 1304, y: 556, r: 5, isViolet: false, waveDist: 4.4},
  // 深层汇聚（隐式读牌特征）
  {id: 15, x: 1404, y: 382, r: 5.5, isViolet: false, waveDist: 4.9},
  {id: 16, x: 1412, y: 452, r: 9.5, isViolet: true, waveDist: 5.1},
  {id: 17, x: 1402, y: 524, r: 5.5, isViolet: false, waveDist: 5.4},
];

const DEEP_EDGES: ReadonlyArray<readonly [number, number]> = [
  [0, 3], [0, 4], [1, 4], [1, 5], [2, 5], [2, 6],
  [3, 7], [3, 8], [4, 7], [4, 8], [4, 9], [5, 8], [5, 9], [5, 10], [6, 9], [6, 10],
  [7, 11], [7, 12], [8, 12], [8, 13], [9, 12], [9, 13], [9, 14], [10, 13], [10, 14],
  [11, 15], [12, 15], [12, 16], [13, 16], [13, 17], [14, 17],
];

// ---------- 同版式数据对比卡（学 v24：顶条标题 + 横排20格 + 等宽大数值） ----------
const DataCard: React.FC<{
  x: number;
  y: number;
  title: string;
  tag: string;
  valueText: string;
  subText: string;
  filledCells: number;
  cellProgress: number;
  slideIn: number;
  activeWeight: number;
  opacity: number;
}> = ({
  x,
  y,
  title,
  tag,
  valueText,
  subText,
  filledCells,
  cellProgress,
  slideIn,
  activeWeight,
  opacity,
}) => {
  if (opacity <= 0.005) return null;
  const w = 508;
  const h = 236;
  const tx = lerp(-120, 0, slideIn);
  const dimFactor = lerp(0.46, 1, activeWeight);
  const cells = 20;

  return (
    <div
      style={{
        position: 'absolute',
        left: x + tx,
        top: y,
        width: w,
        height: h,
        opacity: opacity * dimFactor,
        background: `${C.bg}D8`,
        border: `1.5px solid ${activeWeight > 0.5 ? C.ivory : C.glassEdge}`,
        borderRadius: 6,
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      {/* 顶栏高对比标示条 */}
      <div
        style={{
          height: 7,
          width: '100%',
          background: C.ivory,
          opacity: lerp(0.35, 0.92, activeWeight),
        }}
      />

      {/* 标题行 */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          padding: '18px 26px 0 26px',
          fontFamily: SANS,
        }}
      >
        <span style={{fontSize: 28, fontWeight: 500, color: C.ivory, letterSpacing: '.04em'}}>
          {title}
        </span>
        <span style={{fontSize: 24, color: C.hud, letterSpacing: '.03em'}}>
          {tag}
        </span>
      </div>

      {/* 横排 20 个同尺度比例格子 */}
      <div
        style={{
          display: 'flex',
          gap: 6,
          padding: '20px 26px 0 26px',
        }}
      >
        {Array.from({length: cells}, (_, idx) => {
          const cellLit =
            idx < filledCells
              ? clamp01((cellProgress * filledCells - idx) / 1.15)
              : 0;
          return (
            <div
              key={idx}
              style={{
                flex: 1,
                height: 22,
                borderRadius: 2,
                border: `1.2px solid ${cellLit > 0.2 ? C.ivory : C.glassEdge}`,
                background: cellLit > 0.02 ? C.ivory : C.glass,
                opacity: cellLit > 0.02 ? lerp(0.18, 0.88, cellLit) : 0.42,
              }}
            />
          );
        })}
      </div>

      {/* 核心等宽大数字 + 口径说明 */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          padding: '24px 26px 0 26px',
        }}
      >
        <span
          style={{
            fontFamily: MONO,
            fontSize: 56,
            fontWeight: 600,
            color: C.ivory,
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '.02em',
            lineHeight: 1.05,
          }}
        >
          {valueText}
        </span>
        <span
          style={{
            fontFamily: SANS,
            fontSize: 24,
            color: C.dim,
          }}
        >
          {subText}
        </span>
      </div>
    </div>
  );
};

export const S16: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  const s = shot('S16');
  const D = shotDur('S16');

  // 四句旁白时间锚点（镜内秒）
  const c0 = ph('S16', '真正赢到最后'); // 0.60s：真正赢到最后的模型，叫 M00。它从出生到现在，没有看过一张暗牌。
  const c1 = ph('S16', '它先读了两百'); // 7.50s：它先读了两百五十一万局人类牌谱，学会人是怎么打牌的。然后自己和自己打了四十八万局。
  const c2 = ph('S16', '每一次点炮'); // 15.20s：每一次点炮，每一次活下来，都在它的四十层网络里留下一点痕迹。
  const c3 = ph('S16', '没有人教'); // 21.05s：没有人教它读牌。可是能从牌河里推出来的东西，它自己学会了。

  const d0 = s.lines[0]?.a_dur ?? 6.6;
  const d1 = s.lines[1]?.a_dur ?? 7.4;

  // 关键子节拍
  const tM00Title = ph('S16', '叫 M00'); // “叫 M00”
  const tNoHidden = ph('S16', '从出生到现在'); // “没有看过一张暗牌”
  const tHumanCard = c1 + 0.05; // “两百五十一万局人类牌谱”
  const tSelfPlayCard = ph('S16', '然后，它自己'); // “然后自己和自己打了四十八万局”
  const tTraceStart = c2; // “每一次点炮，每一次活下来……”
  const tDiveStart = c3 - 0.35; // 开始钻进网络深处
  const tVioletBloom = ph('S16', '可别人打过'); // “可是能从牌河里推出来的东西，它自己学会了”

  // 12fps 抽帧步进（30fps / 12fps = 2.5 帧一跳，用于背景小牌桌）
  const step12 = Math.floor(frame / 2.5);

  // 全片最慢的推镜：前 21s 极其沉稳缓推（0.94 -> 1.07），第三段平滑沉潜进入网络深处（1.07 -> 1.72）
  const slowPush = lerp(0.94, 1.07, ease(clamp01(t / Math.max(0.1, tDiveStart))));
  const diveP = ramp(t, tDiveStart, 2.8);
  const camScale = lerp(slowPush, 1.72, diveP);

  // 画面焦点平移：前两段偏向全局网络；第三段把深层神经元核心带到画面正中 (960, 428)
  const focusX = lerp(960, DEEP_ANCHOR_X, diveP);
  const focusY = lerp(440, DEEP_ANCHOR_Y, diveP);
  const screenCenterX = 960;
  const screenCenterY = lerp(440, 424, diveP);

  // 各阶段权重
  const netSeedOp = ramp(t, 0.05, 0.45) * (1 - ramp(t, ph('S16', '后的模型'), 0.8));
  const noHiddenOp = win(t, tNoHidden, c1 - 0.15, 0.45, 0.55);

  // 卡片 1（人类牌谱 251 万局）
  const card1Slide = easeOut(clamp01((t - tHumanCard) / 0.65));
  const card1Exit = 1 - ramp(t, tDiveStart - 0.8, 0.85);
  const card1Active = 1 - ramp(t, tSelfPlayCard, 0.55);
  const card1CellsP = clamp01((t - (tHumanCard + 0.2)) / 2.1);
  const humanCount = Math.round(lerp(0, 251, easeOut(card1CellsP)));

  // 卡片 2（自对弈 48 万局）
  const card2Slide = easeOut(clamp01((t - tSelfPlayCard) / 0.65));
  const card2Exit = 1 - ramp(t, tDiveStart - 0.8, 0.85);
  const card2Active =
    ramp(t, tSelfPlayCard, 0.45) * (1 - 0.65 * ramp(t, tTraceStart + 0.4, 0.7));
  const card2CellsP = clamp01((t - (tSelfPlayCard + 0.2)) / 1.8);
  const selfPlayCount = Math.round(lerp(0, 48, easeOut(card2CellsP)));

  // 暖白细雨权重（仅第一段激活）
  const rainOp = win(t, tHumanCard + 0.25, tSelfPlayCard + 0.4, 0.6, 0.9);

  // 背景 12fps 小牌桌权重（第二段滑入，持续到钻入网络前柔和入雾）
  const tablesOp = win(t, tSelfPlayCard + 0.1, tDiveStart + 1.4, 0.8, 1.3);

  // 第 2 拍：40 层刻痕累积进度（0 -> 1）
  const traceProgress = ease(clamp01((t - tTraceStart) / Math.max(1, tDiveStart - tTraceStart - .3))); // v4：刻痕跟着第 3 句走
  const layerScaleLabelOp = win(t, tTraceStart + 0.3, tDiveStart + 0.1, 0.5, 0.6);

  // 第 3 拍：深层拓扑显现与淡紫涌现
  const deepTopoOp = ramp(t, tDiveStart + 0.45, 1.35);
  const riverInOp = ramp(t, c3 + 0.1, 0.75);
  const violetLabelOp = ramp(t, tVioletBloom + 1.45, 0.75);

  // 网络顶部 M00 标题
  const m00HeaderOp =
    ramp(t, tM00Title, 0.55) * (1 - ramp(t, tDiveStart - 0.2, 0.85));

  // 右下角标注切换：前两段标训练实数出处，第三段神经元亮起时切完整免责句
  const sourceCornerOp =
    ramp(t, tHumanCard + 0.3, 0.5) * (1 - ramp(t, tDiveStart + 0.1, 0.6));
  const disclaimerCornerOp = ramp(t, tDiveStart + 0.5, 0.65);

  return (
    <>
      {/* 常驻 HUD：第二阶段，M00（step=3）亮起 */}
      <Hud stage={2} step={3} o={win(t, 0, D + 1, 0.5, 0.4)} />

      {/* 画面整体转暗与淡雾（不盖死 Ground 噪点，压低边缘对比，只让当前焦点亮） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(ellipse at 58% 42%, ${C.bg}08 0%, ${C.bg}55 56%, ${C.bg}B8 100%)`,
          opacity: ramp(t, 0, 0.9),
          pointerEvents: 'none',
        }}
      />

      {/* 主舞台 SVG：物理裁切在 y <= 840 内，底部留给字幕 */}
      <svg
        width={W}
        height={STAGE_H}
        viewBox={`0 0 ${W} ${STAGE_H}`}
        style={{position: 'absolute', left: 0, top: 0, overflow: 'hidden'}}
      >
        <defs>
          {/* 底部与顶部柔和淡雾遮罩 */}
          <linearGradient id="s16_fog_v" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.bg} stopOpacity="0.65" />
            <stop offset="12%" stopColor={C.bg} stopOpacity="0" />
            <stop offset="86%" stopColor={C.bg} stopOpacity="0" />
            <stop offset="100%" stopColor={C.bg} stopOpacity="0.95" />
          </linearGradient>
        </defs>

        {/* ========== 背景层：几百张小牌桌（12fps 抽帧质感，仅局终白闪） ========== */}
        {tablesOp > 0.005 && (
          <g opacity={tablesOp}>
            {MINI_TABLES.map((tb) => {
              // 按 12fps 离散步长计算当前处于该局的第几步
              const localStep = (step12 + tb.phase) % tb.period;
              const isEndFlash = localStep === tb.period - 1;
              const isPostFade = localStep === 0;
              const progressRatio = localStep / Math.max(1, tb.period - 1);

              // 局内只走微弱出牌刻度，绝不闪烁；仅在局终那一拍亮起两档白色明暗
              const flashAlpha = isEndFlash
                ? tb.brightTier === 1
                  ? 0.72
                  : 0.36
                : isPostFade
                  ? 0.14
                  : 0;

              // 避让左侧两张卡片正后方的视觉干扰（降低卡片背后对比度）
              const behindCards = tb.x < 640 && tb.y > 180 && tb.y < 760;
              const regionAtten = behindCards ? 0.32 : 1;
              const baseStrokeOp = (0.14 + (isEndFlash ? 0.45 : 0)) * regionAtten;
              const lc = layerCenter(tb.targetLayer);

              return (
                <g key={tb.id}>
                  {/* 局终反馈细线：瞬间连向 40 层网络（只在局终帧出现） */}
                  {isEndFlash && !behindCards && tb.brightTier === 1 && (
                    <line
                      x1={tb.x}
                      y1={tb.y}
                      x2={lc.x}
                      y2={lc.y}
                      stroke={C.ivory}
                      strokeWidth={0.8}
                      strokeOpacity={0.18 * (1 - diveP)}
                    />
                  )}

                  {/* 微型扁平线描麻将桌 */}
                  <rect
                    x={tb.x - 21}
                    y={tb.y - 16}
                    width={42}
                    height={32}
                    rx={3}
                    fill={C.ivory}
                    fillOpacity={flashAlpha * 0.28 * regionAtten}
                    stroke={isEndFlash ? C.ivory : C.grey}
                    strokeWidth={isEndFlash ? 1.4 : 0.9}
                    strokeOpacity={baseStrokeOp}
                  />

                  {/* 中央牌河方框 */}
                  <rect
                    x={tb.x - 9}
                    y={tb.y - 7}
                    width={18}
                    height={14}
                    fill="none"
                    stroke={isEndFlash ? C.ivory : C.glassEdge}
                    strokeWidth={0.75}
                    strokeOpacity={(isEndFlash ? 0.68 : 0.16) * regionAtten}
                  />

                  {/* 局内 12fps 出牌进度细条（局中推进，局终才闪） */}
                  <line
                    x1={tb.x - 14}
                    y1={tb.y + 11}
                    x2={tb.x - 14 + 28 * progressRatio}
                    y2={tb.y + 11}
                    stroke={C.ivory}
                    strokeWidth={1.1}
                    strokeOpacity={(isEndFlash ? 0.8 : 0.24) * regionAtten}
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* ========== 主推镜摄像机容器（40 层玻璃网络 + 细雨 + 深层神经元） ========== */}
        <g
          transform={`translate(${screenCenterX.toFixed(2)}, ${screenCenterY.toFixed(2)}) scale(${camScale.toFixed(4)}) translate(${(-focusX).toFixed(2)}, ${(-focusY).toFixed(2)})`}
        >
          {/* 起点原点微核（第 0 拍从一点开始生长） */}
          {netSeedOp > 0.005 && (
            <g opacity={netSeedOp}>
              <circle cx={layerCenter(19).x} cy={layerCenter(19).y} r={5} fill={C.ivory} />
              <circle
                cx={layerCenter(19).x}
                cy={layerCenter(19).y}
                r={14 + (1 - netSeedOp) * 18}
                fill="none"
                stroke={C.ivory}
                strokeWidth={1.2}
                strokeOpacity={0.5}
              />
            </g>
          )}

          {/* 40 层灰色玻璃网络本体 */}
          {Array.from({length: LAYERS}, (_, i) => {
            // 从中心层（第 20 层）向两端程序化扩散生长
            const distFromMid = Math.abs(i - 19.5);
            const grow = spread(t, c0 - 0.1, distFromMid, 13.5, 0.75);
            if (grow <= 0.005) return null;

            const lc = layerCenter(i);

            // 深潜阶段：前景与远离中深层的玻璃板柔和退隐，给深层神经元留出通透视野
            const distFromDeep = Math.abs(i - 23);
            const diveKeep = distFromDeep <= 9 ? lerp(1, 0.32, diveP) : lerp(1, 0.04, diveP);

            // 暖白细雨触达涟漪（第一段）
            const rainPulse =
              rainOp > 0.01
                ? 0.5 + 0.5 * Math.sin(t * 5.2 - i * 0.45)
                : 0;
            const rainBoost = rainOp * rainPulse * 0.22;

            // 第 2 拍：自对弈反馈在 40 层里留下的亮度痕迹（确定性扫波）
            const traceWave =
              traceProgress > 0.01
                ? clamp01(traceProgress * 1.35 - i / (LAYERS * 1.4))
                : 0;
            const pulseHit =
              t >= tTraceStart && t < tDiveStart + 0.6
                ? Math.max(0, Math.sin(step12 * 0.9 + i * 0.73)) * 0.16 * (1 - diveP)
                : 0;

            const edgeOp =
              clamp01(0.24 + rainBoost + traceWave * 0.24 + pulseHit) * grow * diveKeep;
            const fillOp =
              clamp01(0.045 + rainBoost * 0.18 + traceWave * 0.055) * grow * diveKeep;

            return (
              <g key={i}>
                {/* 斜角灰色玻璃层板 */}
                <polygon
                  points={slabPoints(lc.x, lc.y, grow)}
                  fill={C.ivory}
                  fillOpacity={fillOp}
                  stroke={traceWave > 0.2 || rainBoost > 0.08 ? C.ivory : C.glassEdge}
                  strokeWidth={i % 10 === 0 || i === LAYERS - 1 ? 1.55 : 1.0}
                  strokeOpacity={edgeOp}
                />

                {/* 顶边极细高光（暖白细雨落入网络时的接触反应） */}
                {rainOp > 0.02 && (
                  <line
                    x1={lc.x - SLAB_W / 2 + SLAB_SKEW_X / 2}
                    y1={lc.y - SLAB_H / 2 + SLAB_SKEW_Y / 2}
                    x2={lc.x + SLAB_W / 2 + SLAB_SKEW_X / 2}
                    y2={lc.y - SLAB_H / 2 - SLAB_SKEW_Y / 2}
                    stroke={C.ivory}
                    strokeWidth={1.6}
                    strokeOpacity={rainOp * (0.25 + 0.5 * rainPulse) * diveKeep}
                  />
                )}
              </g>
            );
          })}

          {/* 层间极细骨干连线（串联 40 层，表达前向深度） */}
          {[0.25, 0.5, 0.75].map((vFrac, k) => {
            const pLine = ramp(t, c0 + 0.6 + k * 0.15, 0.9);
            if (pLine <= 0.005) return null;
            const yOff = (vFrac - 0.5) * SLAB_H * 0.72;
            const p0 = layerCenter(0);
            const p1 = layerCenter(LAYERS - 1);
            const xEnd = lerp(p0.x, p1.x, pLine);
            const yEnd = lerp(p0.y + yOff, p1.y + yOff, pLine);
            return (
              <line
                key={k}
                x1={p0.x}
                y1={p0.y + yOff}
                x2={xEnd}
                y2={yEnd}
                stroke={C.glassEdge}
                strokeWidth={0.9}
                strokeOpacity={0.28 * (1 - 0.75 * diveP)}
                strokeDasharray="4 6"
              />
            );
          })}

          {/* 第 2 拍：在 40 层网络内部逐步累加的细密刻痕（“留下一点痕迹”） */}
          {traceProgress > 0.005 && (
            <g opacity={1 - 0.65 * diveP}>
              {LAYER_MARKS.map((mk, idx) => {
                const appear = clamp01((traceProgress - mk.order * 0.85) / 0.15);
                if (appear <= 0.01) return null;
                const lc = layerCenter(mk.layer);
                const mx = lc.x + mk.u * SLAB_W;
                const my = lc.y + mk.v * SLAB_H;
                return (
                  <g key={idx} opacity={appear * 0.78}>
                    <line
                      x1={mx - 4}
                      y1={my}
                      x2={mx + 4}
                      y2={my}
                      stroke={C.ivory}
                      strokeWidth={1.35}
                    />
                    <circle cx={mx} cy={my} r={1.8} fill={C.ivory} />
                  </g>
                );
              })}
            </g>
          )}

          {/* 第 0 拍右侧入口隔离墙：暗牌全程不可见（学 v22 空间隔离墙） */}
          {noHiddenOp > 0.005 && (
            <g opacity={noHiddenOp}>
              {/* 左侧三格冷灰暗牌（被挡在入口外） */}
              {[0, 1, 2].map((k) => (
                <rect
                  key={k}
                  x={526}
                  y={402 + k * 64}
                  width={40}
                  height={52}
                  rx={4}
                  fill={C.grey}
                  fillOpacity={0.62}
                  stroke={C.glassEdge}
                  strokeWidth={1.2}
                />
              ))}
              {/* 竖向隔离实墙 */}
              <line
                x1={614}
                y1={368}
                x2={614}
                y2={610}
                stroke={C.ivory}
                strokeWidth={2.2}
                strokeOpacity={0.85}
              />
              {/* 被阻断的短虚线 */}
              <line
                x1={574}
                y1={490}
                x2={606}
                y2={490}
                stroke={C.dim}
                strokeWidth={1.5}
                strokeDasharray="4 4"
              />
              {/* 墙右侧允许进入的可见信息细线 */}
              <line
                x1={624}
                y1={490}
                x2={NET_X0 - 30}
                y2={NET_Y0}
                stroke={C.ivory}
                strokeWidth={1.6}
                strokeOpacity={0.7}
              />
            </g>
          )}

          {/* 第一段：暖白细雨落进 40 层网络 */}
          {rainOp > 0.005 && (
            <g opacity={rainOp}>
              {RAIN_DROPS.map((d) => {
                const cycle = (t * d.speed + d.phase) % 1;
                const lc = layerCenter(d.layerIdx);
                const topY = lc.y - SLAB_H / 2 - 220;
                const hitY = lc.y - SLAB_H / 2 + 12;
                const yHead = lerp(topY, hitY, cycle);
                const yTail = yHead - d.len;
                const xHead = d.xBase + cycle * 14;
                const xTail = xHead - d.len * 0.1;
                const fadeEdge =
                  clamp01(cycle / 0.15) * clamp01((1 - cycle) / 0.18);
                return (
                  <line
                    key={d.id}
                    x1={xTail}
                    y1={yTail}
                    x2={xHead}
                    y2={yHead}
                    stroke={C.ivory}
                    strokeWidth={1.35}
                    strokeOpacity={0.62 * fadeEdge}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          )}

          {/* 第 2 拍：40 层底端清晰括号标尺 */}
          {layerScaleLabelOp > 0.005 && (
            <g opacity={layerScaleLabelOp}>
              <line
                x1={layerCenter(0).x}
                y1={666}
                x2={layerCenter(LAYERS - 1).x}
                y2={666}
                stroke={C.line}
                strokeWidth={1.5}
              />
              <line
                x1={layerCenter(0).x}
                y1={656}
                x2={layerCenter(0).x}
                y2={676}
                stroke={C.ivory}
                strokeWidth={1.8}
              />
              <line
                x1={layerCenter(LAYERS - 1).x}
                y1={656}
                x2={layerCenter(LAYERS - 1).x}
                y2={676}
                stroke={C.ivory}
                strokeWidth={1.8}
              />
            </g>
          )}

          {/* ========== 第 3 拍：网络深层神经元拓扑与淡紫涌现（唯一最亮点） ========== */}
          {deepTopoOp > 0.005 && (
            <g opacity={deepTopoOp}>
              {/* 牌河输入引导细线（暖象牙，只来自可见牌河） */}
              <g opacity={riverInOp}>
                {[0, 1, 2].map((k) => {
                  const target = DEEP_NODES[k];
                  return (
                    <line
                      key={k}
                      x1={target.x - 108}
                      y1={target.y}
                      x2={target.x - 10}
                      y2={target.y}
                      stroke={C.ivory}
                      strokeWidth={1.4}
                      strokeOpacity={k === 1 ? 0.78 : 0.34}
                      strokeDasharray={k === 1 ? undefined : '4 5'}
                    />
                  );
                })}
              </g>

              {/* 神经元突触连线：平时冷灰玻璃，核心通路依次亮起淡紫 C.violet */}
              {DEEP_EDGES.map(([aIdx, bIdx], eIdx) => {
                const a = DEEP_NODES[aIdx];
                const b = DEEP_NODES[bIdx];
                const isVioletEdge = a.isViolet && b.isViolet;
                const lit = isVioletEdge
                  ? spread(t, tVioletBloom, (a.waveDist + b.waveDist) * 0.5, 2.3, 0.85)
                  : 0;
                return (
                  <g key={eIdx}>
                    {/* 灰白底线 */}
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={C.glassEdge}
                      strokeWidth={0.95}
                      strokeOpacity={0.28}
                    />
                    {/* 淡紫涌现通路（无外发光，纯锐利实线） */}
                    {lit > 0.01 && (
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={lerp(a.x, b.x, lit)}
                        y2={lerp(a.y, b.y, lit)}
                        stroke={C.violet}
                        strokeWidth={2.0}
                        strokeOpacity={0.88 * lit}
                      />
                    )}
                  </g>
                );
              })}

              {/* 神经元节点：背景灰白玻璃，核心节点慢慢亮起淡紫 */}
              {DEEP_NODES.map((nd) => {
                const lit = nd.isViolet
                  ? spread(t, tVioletBloom, nd.waveDist, 2.2, 0.9)
                  : 0;
                // 克制呼吸微动（确定性正弦）
                const ringR = nd.r + 5 + (lit > 0.5 ? 1.5 * Math.sin(t * 2.2 + nd.id) : 0);
                return (
                  <g key={nd.id}>
                    {/* 节点底壳 */}
                    <circle
                      cx={nd.x}
                      cy={nd.y}
                      r={nd.r}
                      fill={C.bg}
                      stroke={lit > 0.05 ? C.violet : C.glassEdge}
                      strokeWidth={lit > 0.05 ? 1.6 : 1.0}
                      strokeOpacity={lit > 0.05 ? lerp(0.35, 0.95, lit) : 0.42}
                    />
                    {/* 淡紫核与同心细环（和 BeliefNet 同色，不用霓虹辉光） */}
                    {lit > 0.01 && (
                      <>
                        <circle
                          cx={nd.x}
                          cy={nd.y}
                          r={nd.r * lerp(0.35, 0.82, lit)}
                          fill={C.violet}
                          fillOpacity={0.92 * lit}
                        />
                        <circle
                          cx={nd.x}
                          cy={nd.y}
                          r={ringR}
                          fill="none"
                          stroke={C.violet}
                          strokeWidth={1.1}
                          strokeOpacity={0.55 * lit}
                        />
                      </>
                    )}
                  </g>
                );
              })}
            </g>
          )}
        </g>

        {/* 柔和上下淡雾边界 */}
        <rect x={0} y={0} width={W} height={STAGE_H} fill="url(#s16_fog_v)" pointerEvents="none" />
      </svg>

      {/* ========== 屏幕空间文字与同版式对比卡（手机 430px 宽依然清晰可读） ========== */}

      {/* 模型主标题：M00 · 40 层网络 */}
      {m00HeaderOp > 0.005 && (
        <>
          <Txt
            x={1165}
            y={176}
            size={52}
            mono
            weight={600}
            color={C.ivory}
            o={m00HeaderOp}
          >
            M00
          </Txt>
          <Txt x={1165} y={226} size={24} color={C.dim} o={m00HeaderOp}>
            40 层神经网络 · 全程无暗牌视野
          </Txt>
        </>
      )}

      {/* 第 0 拍：暗牌隔离说明 */}
      {noHiddenOp > 0.005 && (
        <Txt
          x={526}
          y={672}
          size={24}
          color={C.hud}
          align="center"
          o={noHiddenOp}
        >
          暗牌 · 全程不可见
        </Txt>
      )}

      {/* 同版式对比卡 1：人类牌谱 251 万局（20/20 满格） */}
      <DataCard
        x={96}
        y={192}
        title="人类牌谱"
        tag="阶段一"
        valueText={`${humanCount} 万局`}
        subText="学习人类打法"
        filledCells={20}
        cellProgress={card1CellsP}
        slideIn={card1Slide}
        activeWeight={card1Active}
        opacity={card1Slide * card1Exit}
      />

      {/* 同版式对比卡 2：自对弈 48 万局（按 48/251 实测比例点亮 4/20 格） */}
      <DataCard
        x={96}
        y={464}
        title="自对弈"
        tag="阶段二"
        valueText={`${selfPlayCount} 万局`}
        subText="局终反馈塑形"
        filledCells={4}
        cellProgress={card2CellsP}
        slideIn={card2Slide}
        activeWeight={card2Active}
        opacity={card2Slide * card2Exit}
      />

      {/* 第 2 拍：40 层深度标尺文字 */}
      {layerScaleLabelOp > 0.005 && (
        <>
          <Txt
            x={735}
            y={732}
            size={24}
            color={C.dim}
            align="center"
            o={layerScaleLabelOp}
          >
            第 1 层
          </Txt>
          <Txt
            x={1175}
            y={736}
            size={44}
            mono
            weight={600}
            color={C.ivory}
            align="center"
            o={layerScaleLabelOp}
          >
            40 层
          </Txt>
          <Txt
            x={1612}
            y={732}
            size={24}
            color={C.dim}
            align="center"
            o={layerScaleLabelOp}
          >
            第 40 层
          </Txt>
        </>
      )}

      {/* 第 3 拍：深层涌现标注（左：牌河输入，右：淡紫隐式读牌特征） */}
      {riverInOp > 0.005 && diveP > 0.25 && (
        <Txt
          x={430}
          y={422}
          size={26}
          color={C.ivory}
          align="right"
          o={riverInOp * clamp01((diveP - 0.25) / 0.55)}
        >
          牌河（可见）
        </Txt>
      )}

      {violetLabelOp > 0.005 && (
        <Pill x={1358} y={322} color={C.violet} size={24} o={violetLabelOp}>
          自发形成的读牌特征
        </Pill>
      )}

      {/* 右下角标记：前两段标真实训练口径，第三段神经元亮起切完整免责句 */}
      {sourceCornerOp > 0.005 && (
        <Corner text="训练规模实数 · M00（40 层）" o={sourceCornerOp} />
      )}
      {disclaimerCornerOp > 0.005 && (
        <Corner text="示意：神经元亮起为隐喻画面" o={disclaimerCornerOp} />
      )}
    </>
  );
};
