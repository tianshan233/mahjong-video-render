// S11 段尾钩子（0.2 放大变红 → 其他元素淡出 → 溶解回扁平线描牌桌俯视 → 对家 13 张盖着的牌在雾里 → 0.2 变成 ? → 抽黑 0.3s）
import React from 'react';
import {
  ph,
  C,
  Corner,
  FlatTile,
  H,
  HAND14,
  Hud,
  MONO,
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

// ── 承接 S10 的上下双框算式几何 ──────────────────────────────
const TOP_BOX = {x: 340, y: 186, w: 1240, h: 292};
const BOT_BOX = {x: 460, y: 528, w: 1000, h: 144};
const EQ_Y = 304;
const ZERO_TWO_X0 = 1096;
const ZERO_TWO_Y0 = EQ_Y;
const ZERO_TWO_BASE_SIZE = 168;
const ZERO_TWO_START_SCALE = 56 / ZERO_TWO_BASE_SIZE;

// ── 牌桌正俯视（扁平线描，严格留在 y <= 825，底部留给字幕） ──
const TABLE = {x: 416, y: 92, w: 1088, h: 726};
const CENTER_BOX = {x: 848, y: 392, w: 224, h: 148};

// 对家 13 张盖着的牌（顶部中轴）
const TOIMEN_COUNT = 13;
const TOIMEN_Y = 176;
const TOIMEN_W = 48;
const TOIMEN_GAP = 56;
const toimenX = (k: number) => 960 + (k - (TOIMEN_COUNT - 1) / 2) * TOIMEN_GAP;

// 上家 / 下家 13 张盖着的牌（左右两侧极淡线描）
const SIDE_COUNT = 13;
const SIDE_Y0 = 266;
const SIDE_GAP = 32;
const SIDE_LEFT_X = 468;
const SIDE_RIGHT_X = 1452;

// 我方 14 张手牌淡轮廓（底部，不越 y = 840）
const HERO_Y = 780;
const HERO_W = 36;
const HERO_GAP = 42;
const heroX = (k: number) => 960 + (k - (HAND14.length - 1) / 2) * HERO_GAP;

// 中心焦点的最终坐标（与上方对家 13 张暗牌遥相呼应）
const FOCUS_X = 960;
const FOCUS_Y = 510;

// 极简牌河占位（仅保留俯视空间辨识度）
const RIVER_COLS = 6;
const RIVER_ROWS = 2;

export const S11: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  void frame;

  const s = shot('S11');
  const D = shotDur('S11');
  const tL0 = ph('S11', '账是这么算'); // 约 0.40s：“算式谁都会列。可这两成的点炮概率，是从哪来的？”
  const d0 = s.lines[0]?.a_dur ?? 4.333;
  const tL1 = ph('S11', '对家的牌'); // 约 5.10s：“对家的牌，明明盖着。”
  const d1 = s.lines[1]?.a_dur ?? 2.467;

  // 节拍锚点（全部相对旁白时间轴计算）
  const tFocus = ph('S11', '两成会点炮'); // “可这两成的点炮概率，” 开始淡出其余元素并放大变红 0.2
  const tTable = ph('S11', '这个数'); // “是从哪来的？” 溶解回扁平线描牌桌俯视
  const tToimenEmphasis = tL1; // “对家的牌，” 强调对家 13 张盖着的牌与雾层
  const tMorph = ph('S11', '明明是盖着'); // “明明盖着。” 0.2 变成 ?
  const tBlack = D - 0.3; // 转场：抽黑 0.3s

  // ── 阶段缓动值 ───────────────────────────────────────────
  // 1. S10 其余元素（双框、其余算式项、比例条、HUD、免责句）整体淡出
  const otherFade = 1 - ramp(t, tFocus, 1.05);
  const hudOp = win(t, -0.5, tFocus + 1.05, 0.2, 0.95);

  // 2. 0.2 放大、移向画面中轴、并从暖象牙转为暗红
  const focusP = ramp(t, tFocus, 1.45);
  const redP = ramp(t, tFocus + 0.1, 1.15);
  const numX = lerp(ZERO_TWO_X0, FOCUS_X, focusP);
  const numY = lerp(ZERO_TWO_Y0, FOCUS_Y, focusP);
  const numScale = lerp(ZERO_TWO_START_SCALE, 1, focusP);

  // 3. 牌桌俯视溶解显影 + 雾层缓慢漂移
  const tableP = ramp(t, tTable, 1.35);
  const toimenBoost = ramp(t, tToimenEmphasis, 0.65);
  const fogP = ramp(t, tTable + 0.35, 1.25);
  const fogDrift1 = Math.sin(t * 0.42) * 26;
  const fogDrift2 = Math.cos(t * 0.31 + 1.1) * 22;

  // 4. 0.2 → ? 变形（利落收束替换，无花哨外发光）
  const morphP = ramp(t, tMorph, 0.62);
  const zeroTwoOut = 1 - ease(clamp01(morphP / 0.58));
  const qMarkIn = easeOut(clamp01((morphP - 0.36) / 0.64));
  const subLabelOp = ramp(t, tMorph + 0.48, 0.55);

  // 5. 连接中心焦点的向上追问虚线（被对家雾层边界截断）
  const probeP = ramp(t, tTable + 0.75, 0.95);
  const probeBottomY = FOCUS_Y - 102;
  const probeTopY = TOIMEN_Y + 62;
  const probeLen = (probeBottomY - probeTopY) * probeP;

  // 6. 取景四角（放大时渐现，变成 ? 时轻微收紧定格）
  const bracketOp = ramp(t, tFocus + 0.55, 0.65);
  const bracketHalfW = lerp(192, 118, morphP);
  const bracketHalfH = lerp(104, 116, morphP);

  // 7. 结尾 0.3s 抽黑
  const blackout = ramp(t, tBlack, 0.24);
  const sceneOp = 1 - blackout;

  return (
    <div style={{position: 'absolute', inset: 0}}>
      <div style={{position: 'absolute', inset: 0, opacity: sceneOp}}>
        {/* ── 常驻 HUD（承接 S10 stage=1 step=5，随其他元素一起淡出） ── */}
        {hudOp > 0.005 && (
          <Hud stage={1} step={5} cand="候选 46 → 14" o={hudOp} />
        )}

        {/* ════════════════════════════════════════════════════════
            层 1：背景溶解回扁平线描牌桌俯视（S05–S18 扁平约定）
           ════════════════════════════════════════════════════════ */}
        {tableP > 0.005 && (
          <div style={{position: 'absolute', inset: 0, opacity: tableP}}>
            {/* 牌桌台面与中控台线描 */}
            <svg
              width={W}
              height={H}
              style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
            >
              {/* 牌桌外框 */}
              <rect
                x={TABLE.x}
                y={TABLE.y}
                width={TABLE.w}
                height={TABLE.h}
                rx={18}
                fill={C.glass}
                fillOpacity={0.35}
                stroke={C.dim}
                strokeWidth={1.5}
                opacity={0.75}
              />
              {/* 台面内缘细线 */}
              <rect
                x={TABLE.x + 20}
                y={TABLE.y + 20}
                width={TABLE.w - 40}
                height={TABLE.h - 40}
                rx={12}
                fill="none"
                stroke={C.dim}
                strokeWidth={1}
                opacity={0.35}
              />
              {/* 中控台方框 */}
              <rect
                x={CENTER_BOX.x}
                y={CENTER_BOX.y}
                width={CENTER_BOX.w}
                height={CENTER_BOX.h}
                rx={8}
                fill="none"
                stroke={C.dim}
                strokeWidth={1.2}
                opacity={0.42}
              />
              {/* 对家立直棒（中控台上缘，极简扁平线描 + 中心红点） */}
              <g opacity={0.7}>
                <rect
                  x={960 - 44}
                  y={CENTER_BOX.y + 16}
                  width={88}
                  height={7}
                  rx={3.5}
                  fill={C.ivory}
                  opacity={0.75}
                />
                <circle cx={960} cy={CENTER_BOX.y + 19.5} r={2.5} fill={C.red} />
              </g>

              {/* 对家牌河淡线格（中控台上方） */}
              <g opacity={0.22}>
                {Array.from({length: RIVER_ROWS * RIVER_COLS}).map((_, idx) => {
                  const r = Math.floor(idx / RIVER_COLS);
                  const c = idx % RIVER_COLS;
                  return (
                    <rect
                      key={`tr-${idx}`}
                      x={960 - 94 + c * 32}
                      y={CENTER_BOX.y - 76 + r * 34}
                      width={24}
                      height={28}
                      rx={3}
                      fill="none"
                      stroke={C.line}
                      strokeWidth={1}
                    />
                  );
                })}
              </g>

              {/* 我方牌河淡线格（中控台下方） */}
              <g opacity={0.22}>
                {Array.from({length: RIVER_ROWS * RIVER_COLS}).map((_, idx) => {
                  const r = Math.floor(idx / RIVER_COLS);
                  const c = idx % RIVER_COLS;
                  return (
                    <rect
                      key={`hr-${idx}`}
                      x={960 - 94 + c * 32}
                      y={CENTER_BOX.y + CENTER_BOX.h + 16 + r * 34}
                      width={24}
                      height={28}
                      rx={3}
                      fill="none"
                      stroke={C.line}
                      strokeWidth={1}
                    />
                  );
                })}
              </g>

              {/* 上家与下家 13 张盖着的牌（左右两侧极淡线描，不抢对家主戏） */}
              <g opacity={0.28}>
                {Array.from({length: SIDE_COUNT}).map((_, k) => {
                  const y = SIDE_Y0 + k * SIDE_GAP;
                  return (
                    <React.Fragment key={`side-${k}`}>
                      <rect
                        x={SIDE_LEFT_X - 18}
                        y={y - 12}
                        width={36}
                        height={24}
                        rx={3}
                        fill={C.grey}
                        stroke={C.dim}
                        strokeWidth={1}
                      />
                      <rect
                        x={SIDE_RIGHT_X - 18}
                        y={y - 12}
                        width={36}
                        height={24}
                        rx={3}
                        fill={C.grey}
                        stroke={C.dim}
                        strokeWidth={1}
                      />
                    </React.Fragment>
                  );
                })}
              </g>
            </svg>

            {/* 我方 14 张手牌极淡暖象牙轮廓（保持牌桌朝向直观，不抢焦点） */}
            {HAND14.map((code, k) => (
              <FlatTile
                key={`hero-${k}`}
                code={code}
                x={heroX(k)}
                y={HERO_Y}
                w={HERO_W}
                o={0.22}
                edge={C.dim}
              />
            ))}

            {/* ── 对家 13 张盖着的牌（核心背景焦点，由中间向两侧扩散显现） ── */}
            {Array.from({length: TOIMEN_COUNT}).map((_, k) => {
              const distFromMid = Math.abs(k - (TOIMEN_COUNT - 1) / 2);
              const tileAppear = spread(t, tTable + 0.12, distFromMid, 14, 0.45);
              if (tileAppear <= 0.005) return null;
              const tileOp = tileAppear * lerp(0.78, 0.96, toimenBoost);
              return (
                <FlatTile
                  key={`toimen-${k}`}
                  code={null}
                  back
                  x={toimenX(k)}
                  y={TOIMEN_Y + (1 - tileAppear) * 8}
                  w={TOIMEN_W}
                  o={tileOp}
                  edge={toimenBoost > 0.35 ? C.line : C.dim}
                />
              );
            })}

            {/* 对家 13 张暗牌的冷灰流动雾层（全片约定：冷灰 #3A3F47 + 雾 = 看不见的牌） */}
            {fogP > 0.005 && (
              <svg
                width={W}
                height={H}
                style={{
                  position: 'absolute',
                  inset: 0,
                  opacity: fogP,
                  pointerEvents: 'none',
                }}
              >
                <defs>
                  <filter
                    id="s11-fog"
                    x="-20%"
                    y="-40%"
                    width="140%"
                    height="180%"
                  >
                    <feGaussianBlur stdDeviation="20" />
                  </filter>
                </defs>
                {/* 左右两家极淡边缘雾 */}
                <g filter="url(#s11-fog)" fill={C.grey} opacity={0.52}>
                  <rect
                    x={SIDE_LEFT_X - 30}
                    y={236 + fogDrift2 * 0.4}
                    width={60}
                    height={430}
                    rx={26}
                  />
                  <rect
                    x={SIDE_RIGHT_X - 30}
                    y={236 - fogDrift2 * 0.4}
                    width={60}
                    height={430}
                    rx={26}
                  />
                </g>
                {/* 对家 13 张牌上的双层流动冷灰雾（半遮半露，保证仍看得出 13 张牌背轮廓） */}
                <g filter="url(#s11-fog)" fill={C.grey}>
                  <ellipse
                    cx={960 + fogDrift1}
                    cy={TOIMEN_Y + 6}
                    rx={415}
                    ry={54}
                    opacity={lerp(0.62, 0.78, toimenBoost)}
                  />
                  <ellipse
                    cx={820 + fogDrift2}
                    cy={TOIMEN_Y + 14}
                    rx={240}
                    ry={42}
                    opacity={0.48}
                  />
                  <ellipse
                    cx={1110 - fogDrift1 * 0.8}
                    cy={TOIMEN_Y - 2}
                    rx={235}
                    ry={40}
                    opacity={0.46}
                  />
                </g>
              </svg>
            )}

            {/* 对家手牌标注 + 极简括号框线 */}
            <svg
              width={W}
              height={H}
              style={{
                position: 'absolute',
                inset: 0,
                opacity: lerp(0.45, 0.9, toimenBoost),
                pointerEvents: 'none',
              }}
            >
              {/* 包裹 13 张盖着的牌的细括弧线 */}
              <path
                d={`M ${toimenX(0) - 34} ${TOIMEN_Y - 40} L ${toimenX(0) - 34} ${TOIMEN_Y - 50} L ${toimenX(TOIMEN_COUNT - 1) + 34} ${TOIMEN_Y - 50} L ${toimenX(TOIMEN_COUNT - 1) + 34} ${TOIMEN_Y - 40}`}
                fill="none"
                stroke={C.line}
                strokeWidth={1.4}
              />
            </svg>
            <Txt
              x={960}
              y={114}
              size={24}
              color={C.ivory}
              o={lerp(0.5, 0.88, toimenBoost)}
            >
              对家手牌 · 13 张（盖着）
            </Txt>

            {/* 中心焦点向上探向对家 13 张牌的暗红虚线，在雾层下沿被隔离短横挡住 */}
            {probeP > 0.005 && (
              <svg
                width={W}
                height={H}
                style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
              >
                <line
                  x1={FOCUS_X}
                  y1={probeBottomY}
                  x2={FOCUS_X}
                  y2={probeBottomY - probeLen}
                  stroke={C.red}
                  strokeWidth={1.8}
                  strokeDasharray="6 7"
                  opacity={0.78 * probeP}
                />
                {/* 雾墙截断横杠：算式伸向未知手牌被阻隔 */}
                {probeP > 0.65 && (
                  <line
                    x1={FOCUS_X - 44}
                    y1={probeTopY}
                    x2={FOCUS_X + 44}
                    y2={probeTopY}
                    stroke={C.line}
                    strokeWidth={2}
                    opacity={easeOut((probeP - 0.65) / 0.35) * 0.85}
                  />
                )}
              </svg>
            )}
          </div>
        )}

        {/* ════════════════════════════════════════════════════════
            层 2：开场承接 S10 上下双框算式（除 0.2 外全部淡出）
           ════════════════════════════════════════════════════════ */}
        {otherFade > 0.005 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: otherFade,
              pointerEvents: 'none',
            }}
          >
            {/* 上框：期望值算式容器 */}
            <div
              style={{
                position: 'absolute',
                left: TOP_BOX.x,
                top: TOP_BOX.y,
                width: TOP_BOX.w,
                height: TOP_BOX.h,
                borderRadius: 12,
                background: C.glass,
                border: `1.5px solid ${C.glassEdge}`,
                boxSizing: 'border-box',
              }}
            />
            <Txt
              x={TOP_BOX.x + 32}
              y={TOP_BOX.y + 34}
              size={24}
              color={C.dim}
              align="left"
            >
              期望值算式（打 5m）
            </Txt>

            {/* 算式左半段：E(5m) = 0.8 × 收益 + */}
            <Txt
              x={ZERO_TWO_X0 - 74}
              y={EQ_Y}
              size={52}
              mono
              color={C.ivory}
              align="right"
            >
              {'打五万的期望  =  0.8 × 收益  +'}
            </Txt>

            {/* 算式右半段：× (−损失) */}
            <Txt
              x={ZERO_TWO_X0 + 76}
              y={EQ_Y}
              size={52}
              mono
              color={C.ivory}
              align="left"
            >
              {'× (−损失)'}
            </Txt>

            {/* 算式下方中文小标签（学 v24：每个符号配中文小标签，字号 >= 24px） */}
            <Txt x={718} y={EQ_Y + 56} size={24} color={C.dim}>
              未点炮概率
            </Txt>
            <Txt x={ZERO_TWO_X0} y={EQ_Y + 56} size={24} color={C.dim}>
              点炮概率
            </Txt>

            {/* 两条等宽比例条（呼应 v5.1 #5：80% / 20%） */}
            <div
              style={{
                position: 'absolute',
                left: 500,
                top: 414,
                width: 440,
                height: 10,
                borderRadius: 5,
                background: C.glass,
                border: `1px solid ${C.glassEdge}`,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: '80%',
                  height: '100%',
                  background: C.ivory,
                  opacity: 0.72,
                }}
              />
            </div>
            <Txt x={960} y={419} size={24} mono color={C.ivory} align="left">
              80%
            </Txt>

            <div
              style={{
                position: 'absolute',
                left: 1090,
                top: 414,
                width: 220,
                height: 10,
                borderRadius: 5,
                background: C.glass,
                border: `1px solid ${C.glassEdge}`,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: '20%',
                  height: '100%',
                  background: C.red,
                  opacity: 0.85,
                }}
              />
            </div>
            <Txt x={1330} y={419} size={24} mono color={C.red} align="left">
              20%
            </Txt>

            {/* 下框：结论容器（承接 S10 推导上框 / 结论下框版式） */}
            <div
              style={{
                position: 'absolute',
                left: BOT_BOX.x,
                top: BOT_BOX.y,
                width: BOT_BOX.w,
                height: BOT_BOX.h,
                borderRadius: 12,
                background: C.glass,
                border: `1.5px solid ${C.dim}`,
                boxSizing: 'border-box',
              }}
            />
            <Txt
              x={BOT_BOX.x + 32}
              y={BOT_BOX.y + 34}
              size={24}
              color={C.dim}
              align="left"
            >
              结论比较
            </Txt>
            <Txt x={960} y={BOT_BOX.y + 92} size={34} color={C.ivory} o={0.82}>
              把每种结果的概率与得失相乘，就能算出每一步的期望
            </Txt>

            {/* 右下角示意免责小字（随算式一起退场） */}
            <Corner text="打个比方，假设有这两种结果" o={1} />
          </div>
        )}

        {/* ════════════════════════════════════════════════════════
            层 3：全镜唯一最亮点 — 0.2 放大变红 → 变成 ?
           ════════════════════════════════════════════════════════ */}
        {/* 暗红细线取景四角（无外发光，纯几何聚焦感） */}
        {bracketOp > 0.005 && (
          <svg
            width={W}
            height={H}
            style={{
              position: 'absolute',
              inset: 0,
              opacity: bracketOp * 0.72,
              pointerEvents: 'none',
            }}
          >
            {[
              [-1, -1],
              [1, -1],
              [-1, 1],
              [1, 1],
            ].map(([sx, sy], idx) => {
              const cx = numX + sx * bracketHalfW;
              const cy = numY + sy * bracketHalfH;
              const arm = 22;
              return (
                <path
                  key={idx}
                  d={`M ${cx - sx * arm} ${cy} L ${cx} ${cy} L ${cx} ${cy - sy * arm}`}
                  fill="none"
                  stroke={C.red}
                  strokeWidth={2}
                />
              );
            })}
          </svg>
        )}

        {/* 0.2：双层 cross-fade 从 C.ivory 平滑过渡到 C.red，不自定义任何新颜色 */}
        {zeroTwoOut > 0.005 && (
          <div
            style={{
              position: 'absolute',
              left: numX,
              top: numY,
              transform: `translate(-50%, -50%) scale(${numScale * lerp(1, 0.84, 1 - zeroTwoOut)})`,
              opacity: zeroTwoOut,
              fontFamily: MONO,
              fontSize: ZERO_TWO_BASE_SIZE,
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '0.02em',
              lineHeight: 1,
              whiteSpace: 'nowrap',
              filter:
                morphP > 0.01 ? `blur(${(1 - zeroTwoOut) * 5}px)` : undefined,
            }}
          >
            {/* 暖象牙层（渐退） */}
            <span
              style={{
                color: C.ivory,
                opacity: 1 - redP,
              }}
            >
              0.2
            </span>
            {/* 暗红层（渐显，严密叠合） */}
            <span
              style={{
                position: 'absolute',
                inset: 0,
                color: C.red,
                opacity: redP,
              }}
            >
              0.2
            </span>
          </div>
        )}

        {/* ?：暗红等宽大问号，利落定格在牌桌中央 */}
        {qMarkIn > 0.005 && (
          <div
            style={{
              position: 'absolute',
              left: FOCUS_X,
              top: FOCUS_Y,
              transform: `translate(-50%, -50%) scale(${lerp(0.86, 1, qMarkIn)})`,
              opacity: qMarkIn,
              fontFamily: MONO,
              fontSize: 204,
              fontWeight: 600,
              color: C.red,
              lineHeight: 1,
              whiteSpace: 'nowrap',
              filter:
                qMarkIn < 0.99 ? `blur(${(1 - qMarkIn) * 5}px)` : undefined,
            }}
          >
            ?
          </div>
        )}

        {/* ? 下方极简副标（点明悬念，严格处于 y <= 840 安全区内） */}
        {subLabelOp > 0.005 && (
          <div
            style={{
              position: 'absolute',
              left: FOCUS_X,
              top: 664,
              transform: 'translate(-50%, -50%)',
              opacity: subLabelOp,
              display: 'flex',
              alignItems: 'baseline',
              gap: 14,
              whiteSpace: 'nowrap',
            }}
          >
            <span
              style={{
                fontFamily: SANS,
                fontSize: 28,
                color: C.ivory,
                opacity: 0.78,
                letterSpacing: '0.06em',
              }}
            >
              点炮概率
            </span>
            <span
              style={{
                fontFamily: MONO,
                fontSize: 30,
                color: C.dim,
              }}
            >
              =
            </span>
            <span
              style={{
                fontFamily: MONO,
                fontSize: 32,
                fontWeight: 600,
                color: C.red,
              }}
            >
              ?
            </span>
          </div>
        )}
      </div>

      {/* ── 转场：结尾 0.3s 干脆抽黑（仅在最后 0.3s 出现，平时零遮挡） ── */}
      {blackout > 0.001 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: C.bg,
            opacity: blackout,
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  );
};
