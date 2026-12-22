// S14 直觉的陷阱（分镜 v5.1 §十 #11：横向实验路径、三路依次亮起其余退线稿、淡紫立约定、统一红圈锁金色天眼、依次变灰下落）
import React from 'react';
import {ph, 
  C,
  Corner,
  Hud,
  MONO,
  Pill,
  SANS,
  Txt,
  W,
  H,
  clamp01,
  cue,
  ease,
  easeOut,
  lerp,
  ramp,
  shotDur,
  win,
  at,
} from '../kit';

// 水平实验路径几何（内容严格位于 y <= 840，底部留给字幕）
const SX = [380, 960, 1540] as const;
const TRACK_X0 = 180;
const TRACK_X1 = 1740;
const TRACK_Y = 178;

const TITLE_Y = 228;
const TAG_Y = 264;
const UNDERLINE_Y = 286;
const UNDERLINE_W = 240;

// 三个金色「天眼」核心模块严格对齐在同一水平带，便于统一红圈只圈共同点
const GOLD_Y = 410;
const GOLD_W = 360;
const GOLD_H = 110;
const GOLD_TOP = GOLD_Y - GOLD_H / 2; // 355
const GOLD_BOT = GOLD_Y + GOLD_H / 2; // 465

// 统一红圈（包住全部三个金色「天眼」，不误圈上方标题与下方差异模块）
const RING_X = SX[0] - GOLD_W / 2 - 28; // 172
const RING_Y = GOLD_TOP - 21; // 334
const RING_W = SX[2] + GOLD_W / 2 + 28 - RING_X; // 1576
const RING_H = GOLD_H + 42; // 152
const RING_RX = RING_H / 2; // 76
const RING_PERIM = 2 * (RING_W - 2 * RING_RX) + 2 * Math.PI * RING_RX;

// 下层各站差异模块
const BOT_Y = 602;
const BOT_H = 122;
const BOT_TOP = BOT_Y - BOT_H / 2; // 541
const VIOLET_PILL_Y = 708;
const CONC_Y = 776;
const FALL_DROP = 36;

// 三家手牌概率热力图（确定性讲解用假分布，3 家 × 9 列）
const HEATMAP_3X9: ReadonlyArray<ReadonlyArray<number>> = [
  [0.14, 0.86, 0.32, 0.12, 0.68, 0.24, 0.92, 0.18, 0.44],
  [0.74, 0.20, 0.56, 0.94, 0.16, 0.38, 0.26, 0.82, 0.15],
  [0.22, 0.46, 0.88, 0.28, 0.14, 0.78, 0.34, 0.18, 0.66],
];

const STATIONS = [
  {
    idx: '01',
    title: '天眼当老师',
    tag: '老师教学生',
    goldSub: '看见暗牌',
    accent: C.gold,
  },
  {
    idx: '02',
    title: '先猜后喂',
    tag: '先猜再喂',
    goldSub: '51 行槽位',
    accent: C.violet,
  },
  {
    idx: '03',
    title: '适应模糊',
    tag: '练着适应',
    goldSub: '51 行槽位',
    accent: C.ivory,
  },
] as const;

const SLOT_LINES = Array.from({length: 15}, (_, i) => i);

/** 金色「天眼」核心模块（三站对齐同一水平带，支持退线稿、51 行槽位喂入、变灰态） */
const OracleBox: React.FC<{
  cx: number;
  cy: number;
  sub: string;
  focus: number;
  drop: number;
  slotFill?: number;
  slotColor?: string;
  wireOnly?: boolean;
}> = ({
  cx,
  cy,
  sub,
  focus,
  drop,
  slotFill = 0,
  slotColor = C.gold,
  wireOnly = false,
}) => {
  const active = clamp01(focus) * (1 - drop);
  const borderCol = drop > 0.55 ? C.grey : active > 0.18 ? C.gold : C.dim;
  const fillBg = wireOnly
    ? 'transparent'
    : active > 0.12
      ? `${C.gold}1C`
      : C.glass;
  const titleCol = drop > 0.55 ? C.dim : active > 0.18 ? C.gold : C.dim;
  const subCol = drop > 0.55 ? C.dim : active > 0.18 ? C.ivory : C.dim;

  return (
    <div
      style={{
        position: 'absolute',
        left: cx - GOLD_W / 2,
        top: cy - GOLD_H / 2,
        width: GOLD_W,
        height: GOLD_H,
        borderRadius: 10,
        background: fillBg,
        border: `${active > 0.35 ? 2 : 1.4}px solid ${borderCol}`,
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        padding: '0 20px',
        gap: 18,
      }}
    >
      {/* 左侧：51 行槽位堆叠细条 */}
      <div
        style={{
          width: 68,
          height: 76,
          borderRadius: 6,
          border: `1.2px solid ${active > 0.2 ? C.gold : C.dim}`,
          background: `${C.bg}88`,
          padding: '6px 7px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {SLOT_LINES.map((li) => {
          const thr = (SLOT_LINES.length - 1 - li) / SLOT_LINES.length;
          const filled = clamp01((slotFill - thr) * 6);
          const col =
            drop > 0.55
              ? C.grey
              : filled > 0.05
                ? slotColor
                : active > 0.2
                  ? C.gold
                  : C.dim;
          const op =
            drop > 0.55
              ? 0.35
              : filled > 0.05
                ? lerp(0.32, 0.95, filled)
                : active > 0.2
                  ? 0.32 + ((li * 37) % 10) * 0.03
                  : 0.2;
          return (
            <div
              key={li}
              style={{
                width: '100%',
                height: 2,
                borderRadius: 1,
                background: col,
                opacity: op,
              }}
            />
          );
        })}
      </div>

      {/* 中间：天眼主标与槽位副标 */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 6,
        }}
      >
        <div
          style={{
            fontFamily: SANS,
            fontSize: 28,
            fontWeight: 600,
            color: titleCol,
            letterSpacing: '.06em',
            lineHeight: 1.15,
          }}
        >
          天眼
        </div>
        <div
          style={{
            fontFamily: SANS,
            fontSize: 24,
            fontWeight: 500,
            color: subCol,
            opacity: lerp(0.5, 0.88, active),
            letterSpacing: '.03em',
            lineHeight: 1.15,
          }}
        >
          {sub}
        </div>
      </div>

      {/* 右侧：网络层抽象竖条 */}
      <div
        style={{
          display: 'flex',
          gap: 5,
          alignItems: 'center',
          height: 62,
          opacity: lerp(0.28, 0.85, active),
        }}
      >
        {[46, 60, 40].map((bh, bi) => (
          <div
            key={bi}
            style={{
              width: 6,
              height: bh,
              borderRadius: 2,
              background: drop > 0.55 ? C.grey : C.gold,
              opacity: 0.55 + bi * 0.15,
            }}
          />
        ))}
      </div>
    </div>
  );
};

/** 三家手牌概率热力图（3 行 × 9 列，blurMix 控制退火模糊程度） */
const HeatmapGrid: React.FC<{
  reveal: number;
  blurMix: number;
  active: number;
  drop: number;
}> = ({reveal, blurMix, active, drop}) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 6,
      width: 214,
      padding: '10px 10px',
      borderRadius: 8,
      border: `1.4px solid ${drop > 0.55 ? C.grey : active > 0.2 ? C.violet : C.dim}`,
      background: active > 0.15 && drop < 0.55 ? `${C.violet}12` : C.glass,
      boxSizing: 'border-box',
    }}
  >
    {HEATMAP_3X9.map((row, ri) => (
      <div
        key={ri}
        style={{
          display: 'flex',
          gap: 4,
          alignItems: 'center',
        }}
      >
        {row.map((val, ci) => {
          const cellReveal = clamp01((reveal * 12 - (ri * 2 + ci * 0.7)) / 2.5);
          // 退火模式下高对比概率被拉平为模糊分布
          const eff = lerp(val, 0.44, blurMix * 0.72);
          const bg = drop > 0.55 ? C.grey : active > 0.2 ? C.violet : C.dim;
          return (
            <div
              key={ci}
              style={{
                flex: 1,
                height: 16,
                borderRadius: 2,
                background: bg,
                opacity:
                  cellReveal *
                  (drop > 0.55
                    ? 0.25 + eff * 0.2
                    : active > 0.2
                      ? 0.12 + eff * 0.85
                      : 0.15 + eff * 0.25),
              }}
            />
          );
        })}
      </div>
    ))}
  </div>
);

export const S14: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  void frame;

  const D = shotDur('S14');
  const c0 = ph('S14', '你可能会想'); // 0.60s：这时候，谁都会想到一个主意：天眼这么强，那让它当老师，教一个看不见的学生，不就好了？
  const c1 = ph('S14', '或者'); // 9.50s：或者，先用另一个网络猜出对手的手牌，再把猜测喂给天眼呢？
  const c2 = ph('S14', '这几条路'); // 15.27s：我们真的去跑了。一条一条，几万局对局。
  const c3 = ph('S14', '结果'); // 19.50s：结果，没有一条赢过那个从来不作弊的模型。

  // 关键动效时间点（全部相对 cue 驱动）
  const tTrack = 0.15;
  const tS1 = ph('S14', '让它当老师'); // 路线 1 亮起
  const tS1Flow = ph('S14', '去教一个'); // 答案传给学生
  const tS2 = c1; // 路线 2 亮起（路线 1 退线稿）
  const tS2Feed = ph('S14', '对手的手牌'); // 热力图塞进 51 行槽位
  const tS3 = ph('S14', '把猜测'); // 路线 3 亮起（路线 2 退线稿）
  const tAll = c2 - 0.35; // 三站齐现
  const tRing = c2 - 0.15; // 统一红圈套住三站里的金色天眼

  // “我们真的去跑了。一条一条，几万局对局。” 三个重音依次变灰下落
  const tFall = [ph('S14', '全都真的去试'), ph('S14', '每一条'), ph('S14', '打了几万局')] as const;
  const tConc = c3 + 0.4;

  // 主干路径铺开与当前推进进度
  const trackBaseP = ramp(t, tTrack, 0.9);
  const trackHeadX =
    t < tS1
      ? lerp(TRACK_X0, SX[0], ramp(t, tTrack + 0.2, 0.9))
      : t < tS2
        ? SX[0]
        : t < tS3
          ? lerp(SX[0], SX[1], ramp(t, tS2 - 0.15, 0.55))
          : t < tAll
            ? lerp(SX[1], SX[2], ramp(t, tS3 - 0.15, 0.55))
            : lerp(SX[2], TRACK_X1, ramp(t, tAll, 0.55));

  // 三站各自的聚焦度（0 = 退线稿，1 = 亮起）
  const focus0 = clamp01(
    ramp(t, tS1, 0.45) * (1 - ramp(t, tS2, 0.45)) + ramp(t, tAll, 0.45) * 0.92,
  );
  const focus1 = clamp01(
    ramp(t, tS2, 0.45) * (1 - ramp(t, tS3, 0.45)) + ramp(t, tAll, 0.45) * 0.92,
  );
  const focus2 = clamp01(ramp(t, tS3, 0.45));
  const focuses = [focus0, focus1, focus2] as const;

  // 三站依次变灰下落进度（0 → 1）
  const drops = tFall.map((tf) => easeOut((t - tf) / 0.55)) as [
    number,
    number,
    number,
  ];

  // 站内细节动画进度
  const s1FlowP = ramp(t, tS1Flow, 0.75);
  const s2HeatP = ramp(t, tS2 + 0.2, 0.8);
  const s2FeedP = ramp(t, tS2Feed, 0.95);
  const s3HeatP = ramp(t, tS3 + 0.1, 0.6);
  const s3AnnealP = ramp(t, tS3 + 0.45, 0.9);
  const s3FeedP = ramp(t, tS3 + 0.85, 0.85);

  // 淡紫立约定胶囊（全片首次出场，停留约 1.5s 满亮 + 顺滑淡入淡出）
  const violetPillOp = win(t, tS2 + 0.3, tS2 + 2.5, 0.3, 0.38);

  // 统一红圈绘制与尾段降暗（三站落完后留在原位变淡，突显三个方案跌出前提）
  const ringDrawP = ease((t - tRing) / 0.75);
  const ringFadeAfter = lerp(1, 0.28, ramp(t, tFall[2] + 0.35, 0.7));
  const ringOp = ringDrawP > 0.005 ? ringFadeAfter : 0;
  const ringPillOp =
    ramp(t, tRing + 0.45, 0.35) * (1 - 0.75 * ramp(t, tFall[2] + 0.25, 0.6));

  // 结尾结论区
  const concOp = ramp(t, tConc, 0.55);

  // 箭头通道流动点周期（纯帧时间函数）
  const pulse = (t * 1.15) % 1;

  return (
    <>
      {/* 常驻 HUD：第二阶段 step=1（三条路）亮起 */}
      <Hud stage={2} step={1} o={win(t, 0, D + 1, 0.4, 0.4)} />

      {/* 左上眉标 */}
      <Txt
        x={110}
        y={82}
        size={24}
        color={C.dim}
        align="left"
        o={ramp(t, 0.2, 0.5)}
      >
        实验路径 · 借天眼的三种尝试
      </Txt>

      {/* 顶部横向实验主干轨道（贯穿三站） */}
      <svg
        width={W}
        height={H}
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
      >
        {/* 主干底轨 */}
        <line
          x1={TRACK_X0}
          y1={TRACK_Y}
          x2={lerp(TRACK_X0, TRACK_X1, trackBaseP)}
          y2={TRACK_Y}
          stroke={C.dim}
          strokeWidth={2}
          strokeDasharray="6 8"
          opacity={0.55 * trackBaseP}
        />

        {/* 主干亮轨（随推进展开；全落败后退灰） */}
        <line
          x1={TRACK_X0}
          y1={TRACK_Y}
          x2={trackHeadX}
          y2={TRACK_Y}
          stroke={drops[2] > 0.5 ? C.grey : C.ivory}
          strokeWidth={2.5}
          opacity={lerp(0.82, 0.32, drops[2]) * trackBaseP}
        />

        {/* 站间方向箭头（表达一条从左到右的推演路径） */}
        {[0, 1].map((gi) => {
          const ax = (SX[gi] + SX[gi + 1]) / 2;
          const reached = trackHeadX >= ax ? 1 : 0.28;
          return (
            <polygon
              key={`tr-arr-${gi}`}
              points={`${ax - 7},${TRACK_Y - 6} ${ax + 9},${TRACK_Y} ${ax - 7},${TRACK_Y + 6}`}
              fill={drops[gi + 1] > 0.5 ? C.grey : C.ivory}
              opacity={reached * trackBaseP * lerp(0.85, 0.3, drops[gi + 1])}
            />
          );
        })}

        {/* 各站内部垂直连接通道（站 1：下传答案；站 2：上传热力图；站 3：退火后上传） */}
        {SX.map((sx, i) => {
          const f = focuses[i];
          const drop = drops[i];
          const dy = drop * FALL_DROP;
          const y1 = GOLD_BOT + dy;
          const y2 = BOT_TOP + dy;
          const op = lerp(0.22, 0.92, f) * lerp(1, 0.35, drop) * trackBaseP;
          const lineCol =
            drop > 0.55
              ? C.grey
              : i === 0
                ? f > 0.2
                  ? C.gold
                  : C.dim
                : f > 0.2
                  ? C.violet
                  : C.dim;

          const flowActive =
            i === 0 ? s1FlowP : i === 1 ? s2FeedP : s3FeedP;
          const dotY =
            i === 0
              ? lerp(y1 + 8, y2 - 12, pulse)
              : lerp(y2 - 8, y1 + 12, pulse);

          return (
            <g key={`conn-${i}`} opacity={op}>
              {/* 站点垂向挂线（主轨到标题） */}
              <line
                x1={sx}
                y1={TRACK_Y + 21}
                x2={sx}
                y2={TITLE_Y - 22 + dy * 0.35}
                stroke={drop > 0.55 ? C.grey : f > 0.25 ? C.ivory : C.dim}
                strokeWidth={1.4}
                opacity={0.45}
              />

              {/* 上下模块连接杆 */}
              <line
                x1={sx}
                y1={y1 + 4}
                x2={sx}
                y2={y2 - 4}
                stroke={lineCol}
                strokeWidth={f > 0.35 ? 2.4 : 1.5}
                strokeDasharray={f > 0.35 ? undefined : '4 5'}
              />

              {/* 方向箭头头 */}
              {i === 0 ? (
                <polygon
                  points={`${sx - 7},${y2 - 14} ${sx + 7},${y2 - 14} ${sx},${y2 - 2}`}
                  fill={lineCol}
                />
              ) : (
                <polygon
                  points={`${sx - 7},${y1 + 14} ${sx + 7},${y1 + 14} ${sx},${y1 + 2}`}
                  fill={lineCol}
                />
              )}

              {/* 站 3 退火柔化过渡横条（在连接杆中段表达“先适应模糊”） */}
              {i === 2 && (
                <g opacity={lerp(0.3, 1, s3AnnealP)}>
                  {[-12, 0, 12].map((off, wi) => (
                    <line
                      key={wi}
                      x1={sx - 28 + Math.abs(off) * 0.7}
                      y1={(y1 + y2) / 2 + off}
                      x2={sx + 28 - Math.abs(off) * 0.7}
                      y2={(y1 + y2) / 2 + off}
                      stroke={drop > 0.55 ? C.grey : wi === 0 ? C.gold : C.violet}
                      strokeWidth={2}
                      opacity={0.75 - wi * 0.12}
                    />
                  ))}
                </g>
              )}

              {/* 信息流脉冲点（只在当前路线亮起且未下落时流动） */}
              {flowActive > 0.08 && f > 0.45 && drop < 0.2 && (
                <circle
                  cx={sx}
                  cy={dotY}
                  r={4.5}
                  fill={i === 0 ? C.gold : C.violet}
                  opacity={flowActive * (1 - drop)}
                />
              )}
            </g>
          );
        })}

        {/* v5：不再用横压卡片的大椭圆；三张“天眼”卡各自描一个贴边红框，上方一条红色括线把三站连起来 */}
        {ringOp > 0.005 && (
          <g opacity={ringOp}>
            {SX.map((x, k) => (
              <rect key={`rr${k}`} x={x - GOLD_W / 2 - 8} y={GOLD_TOP - 8} width={GOLD_W + 16} height={GOLD_H + 16} rx={14} ry={14}
                fill="none" stroke={C.red} strokeWidth={3}
                strokeDasharray={2 * (GOLD_W + GOLD_H + 32)} strokeDashoffset={2 * (GOLD_W + GOLD_H + 32) * (1 - ringDrawP)} />
            ))}
            <path d={`M ${SX[0]} ${GOLD_TOP - 8} V ${GOLD_TOP - 30} H ${SX[2]} V ${GOLD_TOP - 8} M ${SX[1]} ${GOLD_TOP - 30} V ${GOLD_TOP - 8}`}
              fill="none" stroke={C.red} strokeWidth={2} opacity={.7}
              strokeDasharray={2400} strokeDashoffset={2400 * (1 - ringDrawP)} />
          </g>
        )}
      </svg>

      {/* 主干轨道三个圆形节点编号 */}
      {STATIONS.map((st, i) => {
        const f = focuses[i];
        const drop = drops[i];
        const nodeOp = ramp(t, tTrack + 0.15 + i * 0.22, 0.45);
        const lit = f > 0.35 && drop < 0.5;
        return (
          <div
            key={`node-${st.idx}`}
            style={{
              position: 'absolute',
              left: SX[i] - 21,
              top: TRACK_Y - 21,
              width: 42,
              height: 42,
              borderRadius: '50%',
              background: C.bg,
              border: `${lit ? 2.4 : 1.5}px solid ${
                drop > 0.55 ? C.grey : lit ? C.ivory : C.dim
              }`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: MONO,
              fontSize: 20,
              fontWeight: 600,
              color: drop > 0.55 ? C.dim : lit ? C.ivory : C.dim,
              opacity: nodeOp * lerp(1, 0.55, drop),
              boxSizing: 'border-box',
            }}
          >
            {st.idx}
          </div>
        );
      })}

      {/* 三个实验站点（依次亮起，其余退线稿；重音处依次变灰下落） */}
      {STATIONS.map((st, i) => {
        const sx = SX[i];
        const f = focuses[i];
        const drop = drops[i];
        const dy = drop * FALL_DROP;
        const enterOp = ramp(t, tTrack + 0.25 + i * 0.22, 0.5);
        // 退线稿时降低整体显眼度，激活时满亮，变灰下落后退成低对比冷灰
        const stationOp = enterOp * lerp(0.55, 1, f) * lerp(1, 0.6, drop); // v5：没轮到的路线保留可读亮度

        return (
          <div
            key={st.tag}
            style={{
              position: 'absolute',
              inset: 0,
              opacity: stationOp,
              pointerEvents: 'none',
            }}
          >
            {/* 站点主标题 */}
            <Txt
              x={sx}
              y={TITLE_Y + dy * 0.65}
              size={32}
              weight={600}
              color={drop > 0.55 ? C.dim : C.ivory}
            >
              {st.title}
            </Txt>

            {/* 小号副标题（v5：白话，不再显示内部实验编号） */}
            <Txt
              x={sx}
              y={TAG_Y + dy * 0.65}
              size={24}
              color={drop > 0.55 ? C.dim : f > 0.3 ? C.line : C.dim}
            >
              {st.tag}
            </Txt>

            {/* 下划线：激活时亮色，变灰下落时从亮色退成灰 */}
            <div
              style={{
                position: 'absolute',
                left: sx - UNDERLINE_W / 2,
                top: UNDERLINE_Y + dy * 0.65,
                width: UNDERLINE_W,
                height: 3,
                borderRadius: 2,
                background: C.grey,
                opacity: 0.75,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: sx - UNDERLINE_W / 2,
                top: UNDERLINE_Y + dy * 0.65,
                width: UNDERLINE_W * lerp(0.35, 1, f),
                height: 3,
                borderRadius: 2,
                background: st.accent,
                opacity: f * (1 - drop),
              }}
            />

            {/* 上层对齐水平带：金色「天眼」网络 */}
            <OracleBox
              cx={sx}
              cy={GOLD_Y + dy}
              sub={st.goldSub}
              focus={f}
              drop={drop}
              slotFill={i === 0 ? 1 : i === 1 ? s2FeedP : s3FeedP}
              slotColor={i === 0 ? C.gold : C.violet}
              wireOnly={f < 0.25 && drop < 0.1}
            />

            {/* 连接段右侧简短动作标签 */}
            <Txt
              x={sx + (i === 2 ? 42 : 22)}
              y={(GOLD_BOT + BOT_TOP) / 2 + dy}
              size={24}
              align="left"
              color={
                drop > 0.55
                  ? C.dim
                  : i === 0
                    ? C.gold
                    : C.violet
              }
              o={
                i === 0
                  ? lerp(0.35, 0.95, s1FlowP)
                  : i === 1
                    ? lerp(0.35, 0.95, s2FeedP)
                    : lerp(0.35, 0.95, s3AnnealP)
              }
            >
              {i === 0 ? '传答案' : i === 1 ? '喂入槽位' : '先适应模糊'}
            </Txt>

            {/* 下层差异模块 */}
            {i === 0 && (
              /* 站 1：灰色学生网络（看不见对手暗牌） */
              <div
                style={{
                  position: 'absolute',
                  left: sx - GOLD_W / 2,
                  top: BOT_TOP + dy,
                  width: GOLD_W,
                  height: BOT_H,
                  borderRadius: 10,
                  background: f > 0.25 ? `${C.grey}66` : 'transparent',
                  border: `${f > 0.35 ? 1.8 : 1.4}px solid ${
                    drop > 0.55
                      ? C.grey
                      : s1FlowP > 0.35
                        ? C.line
                        : C.dim
                  }`,
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 22px',
                  gap: 18,
                }}
              >
                {/* 左侧冷灰遮罩块：象征看不见暗牌 */}
                <div
                  style={{
                    width: 64,
                    height: 76,
                    borderRadius: 6,
                    background: C.grey,
                    border: `1.2px solid ${C.dim}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: MONO,
                    fontSize: 26,
                    color: C.dim,
                  }}
                >
                  ?
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div
                    style={{
                      fontFamily: SANS,
                      fontSize: 28,
                      fontWeight: 600,
                      color: drop > 0.55 ? C.dim : C.ivory,
                      opacity: lerp(0.65, 0.92, s1FlowP),
                      letterSpacing: '.05em',
                    }}
                  >
                    灰色学生
                  </div>
                  <div
                    style={{
                      fontFamily: SANS,
                      fontSize: 24,
                      color: C.dim,
                      letterSpacing: '.03em',
                    }}
                  >
                    看不见对手手牌
                  </div>
                </div>
              </div>
            )}

            {i === 1 && (
              /* 站 2：淡紫读牌网络 + 三家手牌概率热力图 */
              <div
                style={{
                  position: 'absolute',
                  left: sx - 216,
                  top: BOT_TOP + dy,
                  width: 432,
                  height: BOT_H,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                {/* 淡紫读牌网络 */}
                <div
                  style={{
                    width: 174,
                    height: 108,
                    borderRadius: 10,
                    background:
                      f > 0.25 && drop < 0.55 ? `${C.violet}1C` : 'transparent',
                    border: `${f > 0.35 ? 2 : 1.4}px solid ${
                      drop > 0.55 ? C.grey : f > 0.2 ? C.violet : C.dim
                    }`,
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <div
                    style={{
                      fontFamily: SANS,
                      fontSize: 26,
                      fontWeight: 600,
                      color: drop > 0.55 ? C.dim : C.violet,
                    }}
                  >
                    猜牌网络
                  </div>
                  <div
                    style={{
                      fontFamily: SANS,
                      fontSize: 24,
                      color: drop > 0.55 ? C.dim : C.line,
                    }}
                  >
                    估三家手牌
                  </div>
                </div>

                {/* 短箭头 */}
                <div
                  style={{
                    fontFamily: MONO,
                    fontSize: 24,
                    color: drop > 0.55 ? C.dim : C.violet,
                    opacity: s2HeatP,
                  }}
                >
                  →
                </div>

                {/* 三家手牌概率热力图 */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <HeatmapGrid
                    reveal={s2HeatP}
                    blurMix={0}
                    active={f}
                    drop={drop}
                  />
                  <div
                    style={{
                      fontFamily: SANS,
                      fontSize: 24,
                      color: drop > 0.55 ? C.dim : C.line,
                      lineHeight: 1.1,
                    }}
                  >
                    三家概率热力图
                  </div>
                </div>
              </div>
            )}

            {i === 2 && (
              /* 站 3：改良版 · 退火适应模糊答案 */
              <div
                style={{
                  position: 'absolute',
                  left: sx - 216,
                  top: BOT_TOP + dy,
                  width: 432,
                  height: BOT_H,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                {/* 模糊化后的热力图 */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <HeatmapGrid
                    reveal={s3HeatP}
                    blurMix={s3AnnealP}
                    active={f}
                    drop={drop}
                  />
                  <div
                    style={{
                      fontFamily: SANS,
                      fontSize: 24,
                      color: drop > 0.55 ? C.dim : C.line,
                      lineHeight: 1.1,
                    }}
                  >
                    模糊的猜测
                  </div>
                </div>

                {/* 退火斜坡卡片 */}
                <div
                  style={{
                    width: 196,
                    height: 108,
                    borderRadius: 10,
                    background:
                      f > 0.25 && drop < 0.55 ? C.glass : 'transparent',
                    border: `${f > 0.35 ? 1.8 : 1.4}px solid ${
                      drop > 0.55 ? C.grey : f > 0.2 ? C.glassEdge : C.dim
                    }`,
                    boxSizing: 'border-box',
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div
                    style={{
                      fontFamily: SANS,
                      fontSize: 24,
                      fontWeight: 600,
                      color: drop > 0.55 ? C.dim : C.ivory,
                      lineHeight: 1.15,
                    }}
                  >
                    退火改良
                  </div>
                  {/* 极简退火曲线示意 */}
                  <svg width={164} height={42}>
                    <path
                      d="M 4 8 C 52 8, 72 34, 158 34"
                      fill="none"
                      stroke={drop > 0.55 ? C.grey : C.violet}
                      strokeWidth={2.4}
                      opacity={lerp(0.35, 0.95, s3AnnealP)}
                    />
                    <circle
                      cx={lerp(4, 158, s3AnnealP)}
                      cy={lerp(8, 34, ease(s3AnnealP))}
                      r={4.5}
                      fill={drop > 0.55 ? C.grey : C.ivory}
                    />
                  </svg>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* 淡紫第一次出场立约定胶囊（停留约 1.5s 后自然淡出） */}
      {violetPillOp > 0.005 && (
        <Pill
          x={SX[1]}
          y={VIOLET_PILL_Y}
          color={C.violet}
          size={24}
          o={violetPillOp}
        >
          紫 = 猜出来的手牌
        </Pill>
      )}

      {/* 统一红圈顶部结论胶囊 */}
      {ringPillOp > 0.005 && (
        <Pill
          x={960}
          y={GOLD_TOP - 30}
          color={C.red}
          size={24}
          o={ringPillOp}
        >
          都想借天眼的力
        </Pill>
      )}

      {/* 结尾结论（不标成绩数字，守卷别铁律） */}
      {concOp > 0.005 && (
        <div
          style={{
            position: 'absolute',
            left: 960 - 440,
            top: CONC_Y - 34,
            width: 880,
            height: 68,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 28,
            opacity: concOp,
            transform: `translateY(${(1 - concOp) * 14}px)`,
          }}
        >
          <div
            style={{
              fontFamily: MONO,
              fontSize: 48,
              fontWeight: 600,
              color: C.ivory,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '.04em',
            }}
          >
            0 / 3
          </div>
          <div
            style={{
              width: 2,
              height: 34,
              background: C.dim,
            }}
          />
          <div
            style={{
              fontFamily: SANS,
              fontSize: 28,
              fontWeight: 500,
              color: C.ivory,
              letterSpacing: '.05em',
            }}
          >
            没有一条赢过那个从来不作弊的模型
          </div>
        </div>
      )}

      {/* 右下角完整免责句 */}
      <Corner
        text="示意：三条实验路径与概率热力图为讲解用结构示意"
        o={ramp(t, 0.6, 0.5)}
      />
    </>
  );
};
