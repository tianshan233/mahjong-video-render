// S13 天眼有多强（横向平均顺位标尺 1→4 + 放铳率 1/4 后果阶梯 + 超过九成来自三家手牌，10,000 局公共卷）
import React from 'react';
import {ph, 
  C,
  Corner,
  Hud,
  MONO,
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

// 10,000 局公共卷真实数据（同卷，不混 20k/40k）
const RANK_RANDOM = 2.5;
const RANK_BLIND = 2.4832; // 盲眼 S1: 2.48320
const RANK_ORACLE = 2.0452; // 天眼 Oracle-L2*: 2.04520
const DEALIN_BLIND = 12.67; // 12.67%
const DEALIN_ORACLE = 3.15; // 3.15%
const DEALIN_RATIO = DEALIN_ORACLE / DEALIN_BLIND; // ≈ 0.2486（约 1/4）

// 标尺几何（全部内容严格位于 y <= 840 内，底部留给字幕）
const RULER_X0 = 200;
const RULER_X1 = 1720;
const RULER_Y = 340;
const RULER_LO = 1.9;
const RULER_HI = 2.6;

const X_MID = rx(RANK_RANDOM, RULER_X0, RULER_X1, RULER_LO, RULER_HI); // 960
const X_BLIND = rx(RANK_BLIND, RULER_X0, RULER_X1, RULER_LO, RULER_HI); // ~951.5
const X_ORACLE = rx(RANK_ORACLE, RULER_X0, RULER_X1, RULER_LO, RULER_HI); // ~729.6

// 下半区网格（后果阶梯 + 优势来源拆解，统一左右对齐）
const DIVIDER_Y = 466;
const BAR_X0 = 420;
const BAR_MAX_W = 760;
const CARD_X0 = 1230;
const CARD_W = 490;

const DEALIN_TOP = 514;
const BAR_H = 42;
const BAR_GAP = 16;
const DEALIN_GOLD_TOP = DEALIN_TOP + BAR_H + BAR_GAP; // 572
const DEALIN_CARD_H = BAR_H * 2 + BAR_GAP; // 100

const ATTR_TOP = 682;
const ATTR_H = 106;
const ATTR_BAR_H = 52;
const ATTR_BAR_TOP = ATTR_TOP + (ATTR_H - ATTR_BAR_H) / 2; // 709

const THREE_OPPONENTS = [0, 1, 2] as const;
const FOUR_TILES = [0, 1, 2, 3] as const;

export const S13: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  void frame;

  const s = shot('S13');
  const D = shotDur('S13');

  // 三句旁白起点与时长（全由时间轴驱动）
  const t0 = ph('S13', '结果非常夸张');
  const d0 = s.lines[0]?.a_dur ?? 8.133;
  const t1 = ph('S13', '开了天眼的');
  const d1 = s.lines[1]?.a_dur ?? 7.267;
  const t2 = ph('S13', '而且');
  const d2 = s.lines[2]?.a_dur ?? 5.467;

  // --- 拍 1：标尺 → 2.5 中线 → 盲眼 AI 2.48320 ---
  const rulerDraw = easeOut((t - 0.15) / 0.85);
  const titleOp = ramp(t, 0.1, 0.55);
  const tMid = ph('S13', '四个人打麻将'); // “四个人打麻将，平均名次是二点五”
  const midLineP = easeOut((t - tMid) / 0.55);
  const midLabelOp = ramp(t, tMid + 0.18, 0.45);
  const dirNudge = easeOut((t - (ph('S13', '点五'))) / 0.45); // “越低越好”轻强调

  const tBlind = ph('S13', '不作弊的 AI'); // “普通的 AI 大约二点四八。”
  const blindP = easeOut((t - tBlind) / 0.5);
  const blindCardOp = ramp(t, tBlind + 0.12, 0.45);

  // --- 拍 2：天眼金点飞冲 2.04520 → 放铳率 12.67% 压缩至 3.15% ---
  const tOracleReady = ph('S13', '了天眼的'); // “开了天眼的 AI，”
  const oracleReadyOp = ramp(t, tOracleReady, 0.28);
  const tOracleFly = ph('S13', '直接冲到'); // “直接冲到二点零四。”
  const flyP = easeOut((t - tOracleFly) / 1.05);
  const oracleX = lerp(X_BLIND, X_ORACLE, flyP);
  const oracleVal = lerp(RANK_BLIND, RANK_ORACLE, flyP);
  const oracleArrive = easeOut((t - (tOracleFly + 0.85)) / 0.4);
  const oracleCardOp = ramp(t, tOracleFly + 0.08, 0.4);

  const tDealinGrey = ph('S13', '从百分之十二'); // “放铳率从百分之十二点七，”
  const dealinSectionOp = ramp(t, tDealinGrey - 0.12, 0.4);
  const greyBarP = easeOut((t - tDealinGrey) / 0.65);

  const tDealinGoldShow = ph('S13', '十二点七'); // 先以同宽出现，随后压缩
  const goldInitOp = ramp(t, tDealinGoldShow, 0.25);
  const tDealinShrink = ph('S13', '点七'); // “压到了百分之三出头。”
  const shrinkP = easeOut((t - tDealinShrink) / 0.92);
  const goldBarW = lerp(BAR_MAX_W, BAR_MAX_W * DEALIN_RATIO, shrinkP);
  const curDealinVal = lerp(DEALIN_BLIND, DEALIN_ORACLE, shrinkP);
  const quarterMarkOp = ramp(t, tDealinShrink + 0.32, 0.45);
  const cardArrowOp = ramp(t, tDealinShrink + 0.22, 0.4);

  // --- 拍 3：额外优势超过九成来自三家此刻的手牌 ---
  const tAttr = t2; // “而且在天眼学到的额外优势里，”
  const attrOp = ramp(t, tAttr, 0.48);
  const attrFillP = easeOut((t - (ph('S13', '优势里'))) / 0.8); // “超过九成，”
  const tHandsLit = ph('S13', '超过九成'); // “来自三家此刻的手牌。”
  const handsLabelOp = ramp(t, tHandsLit + 0.25, 0.45);

  // 进入拍 3 时，放铳率行轻微收柔对比度，让视线顺滑落到当前解说行
  const dealinDim = lerp(1, 0.5, ramp(t, tAttr + 0.15, 0.6));
  // v4 减负：讲下半区时，上半标尺压暗到 30%
  const upperDimV4 = lerp(1, 0.3, ramp(t, tDealinGrey - 0.1, 0.6));
  // 进入拍 3 时，标尺上金色优势段微微强调一次，提示“额外优势”的来源
  const gapHighlight = win(t, tAttr, tAttr + 2.4, 0.45, 0.8);

  return (
    <>
      {/* 常驻 HUD：第二阶段（天眼 · 三条路 · 为什么输 · M00 · 读牌），当前亮“天眼” */}
      <Hud stage={2} step={0} o={win(t, 0, D + 1, 0.4, 0.4)} />

      <div style={{position: 'absolute', inset: 0, opacity: upperDimV4}}>
      {/* 顶部左上标尺主标题与方向提示 */}
      <Txt x={RULER_X0} y={88} size={34} color={C.ivory} align="left" weight={600} o={titleOp}>
        平均顺位
      </Txt>
      <Txt
        x={RULER_X0 + 168 - dirNudge * 8}
        y={90}
        size={24}
        color={dirNudge > 0.1 ? C.ivory : C.line}
        align="left"
        o={titleOp * (0.78 + 0.22 * dirNudge)}
      >
        ← 越低越好
      </Txt>

      {/* 横向标尺 1 → 4（复用 kit 的 Ruler，按进度自左向右展开） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          clipPath: `inset(0 ${(1 - rulerDraw) * 100}% 0 0)`,
        }}
      >
        <Ruler
          x0={RULER_X0}
          x1={RULER_X1}
          y={RULER_Y}
          lo={RULER_LO}
          hi={RULER_HI}
          ticks={[2.0, 2.1, 2.2, 2.3, 2.4, 2.6]}
          o={1}
          fmt={(v) => v.toFixed(1)}
          note="轴从 1.9 起（已截断）"
        />
      </div>

      {/* 标尺左端方向提示 */}
      <Txt
        x={RULER_X0}
        y={RULER_Y - 36}
        size={24}
        color={C.line}
        align="left"
        o={ramp(t, 0.45, 0.45) * (0.72 + 0.28 * dirNudge)}
      >
        ← 更强
      </Txt>

      {/* SVG 精密线层：2.5 虚线、盲眼/天眼引线、标尺金色位移段与小箭头 */}
      <svg
        width={1920}
        height={1080}
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
      >
        {/* 1.5 / 3.5 辅助短刻线 */}
        {[1.5, 3.5].map((v) => {
          const x = rx(v, RULER_X0, RULER_X1, RULER_LO, RULER_HI);
          const vis = clamp01((rulerDraw - (v - 1) / 3) * 4);
          return (
            <line
              key={v}
              x1={x}
              y1={RULER_Y - 5}
              x2={x}
              y2={RULER_Y + 6}
              stroke={C.dim}
              strokeWidth={1.5}
              opacity={vis}
            />
          );
        })}

        {/* 2.5 随机基线垂直虚线 */}
        {midLineP > 0.005 && (
          <line
            x1={X_MID}
            y1={232}
            x2={X_MID}
            y2={lerp(232, 392, midLineP)}
            stroke={C.line}
            strokeWidth={1.8}
            strokeDasharray="6 6"
            opacity={0.78 * midLineP}
          />
        )}

        {/* 盲眼 AI 折引线（向右上方引出，与 2.5 虚线干净错开） */}
        {blindP > 0.01 && (
          <polyline
            points={`${X_BLIND},${RULER_Y - 12} ${X_BLIND},${300}`}
            fill="none"
            stroke={C.line}
            strokeWidth={1.6}
            opacity={0.7 * blindP}
          />
        )}

        {/* 天眼冲刺轨迹段：从盲眼 2.48320 向左拉到当前金点 */}
        {flyP > 0.01 && (
          <>
            <line
              x1={X_BLIND}
              y1={RULER_Y + 1}
              x2={oracleX}
              y2={RULER_Y + 1}
              stroke={C.gold}
              strokeWidth={5 + 2 * gapHighlight}
              strokeLinecap="round"
              opacity={0.92}
            />
            {/* 标尺上方的小向左箭头，标明冲刺方向 */}
            {flyP > 0.25 && (
              <g opacity={clamp01((flyP - 0.25) / 0.35)}>
                <line
                  x1={X_BLIND - 22}
                  y1={RULER_Y - 26}
                  x2={oracleX + 26}
                  y2={RULER_Y - 26}
                  stroke={C.gold}
                  strokeWidth={1.8}
                  opacity={0.75}
                />
                <polyline
                  points={`${oracleX + 36},${RULER_Y - 33} ${oracleX + 24},${RULER_Y - 26} ${oracleX + 36},${RULER_Y - 19}`}
                  fill="none"
                  stroke={C.gold}
                  strokeWidth={1.8}
                  opacity={0.75}
                />
              </g>
            )}
          </>
        )}

        {/* 天眼 AI 引线（向左上方大字卡引出） */}
        {oracleCardOp > 0.01 && (
          <polyline
            points={`${X_ORACLE},${RULER_Y - 18} ${X_ORACLE},${256} ${X_ORACLE - 34},${256}`}
            fill="none"
            stroke={C.gold}
            strokeWidth={1.8}
            opacity={0.85 * oracleCardOp}
          />
        )}

        {/* 上下半区细分隔线 */}
        {dealinSectionOp > 0.01 && (
          <line
            x1={RULER_X0}
            y1={DIVIDER_Y}
            x2={RULER_X1}
            y2={DIVIDER_Y}
            stroke={C.dim}
            strokeWidth={1.2}
            opacity={0.55 * dealinSectionOp}
          />
        )}
      </svg>

      {/* 2.5 刻度数与基线说明 */}
      <Txt x={X_MID} y={RULER_Y + 34} size={24} color={C.ivory} mono o={midLabelOp}>
        2.5
      </Txt>
      <Txt x={X_MID} y={RULER_Y + 78} size={24} color={C.line} o={midLabelOp}>
        四个人随便打，平均就是 2.5
      </Txt>

      {/* 盲眼 AI 灰点（2.48320） */}
      {blindP > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: X_BLIND - 10,
            top: RULER_Y - 9,
            width: 20,
            height: 20,
            borderRadius: '50%',
            background: C.grey,
            border: `2.5px solid ${C.ivory}`,
            opacity: blindP,
            transform: `scale(${lerp(1.35, 1, blindP)})`,
            boxSizing: 'border-box',
          }}
        />
      )}

      {/* 盲眼 AI 标注与数字卡（位于标尺右上方） */}
      <Txt x={X_BLIND} y={200} size={24} color={C.line} align="center" o={blindCardOp}>
        盲眼 AI
      </Txt>
      <Txt
        x={X_BLIND}
        y={250}
        size={44}
        color={C.ivory}
        mono
        align="center"
        weight={600}
        o={blindCardOp}
      >
        2.48320
      </Txt>

      {/* 天眼 AI 金点（从 2.48320 飞冲至 2.04520，无霓虹外发光） */}
      {oracleReadyOp > 0.01 && (
        <>
          {/* 外侧同心细定位环（抵达时收敛锁定） */}
          <div
            style={{
              position: 'absolute',
              left: oracleX - lerp(26, 21, oracleArrive),
              top: RULER_Y + 1 - lerp(26, 21, oracleArrive),
              width: lerp(52, 42, oracleArrive),
              height: lerp(52, 42, oracleArrive),
              borderRadius: '50%',
              border: `1.8px solid ${C.gold}`,
              opacity: oracleReadyOp * (0.45 + 0.45 * oracleArrive),
              boxSizing: 'border-box',
            }}
          />
          {/* 实心金点 */}
          <div
            style={{
              position: 'absolute',
              left: oracleX - 13,
              top: RULER_Y - 12,
              width: 26,
              height: 26,
              borderRadius: '50%',
              background: C.gold,
              border: `2px solid ${C.ivory}`,
              opacity: oracleReadyOp,
              boxSizing: 'border-box',
            }}
          />
        </>
      )}

      {/* 天眼 AI 主字卡：2.04520（位于标尺左上方，随冲刺实时滚数并锁死） */}
      <Txt
        x={X_ORACLE - 48}
        y={196}
        size={24}
        color={C.gold}
        align="right"
        weight={600}
        o={oracleCardOp}
      >
        天眼 AI
      </Txt>
      <Txt
        x={X_ORACLE - 48}
        y={254}
        size={64}
        color={C.gold}
        mono
        align="right"
        weight={700}
        o={oracleCardOp}
      >
        {oracleVal.toFixed(5)}
      </Txt>

      </div>
      {/* ==================== 下半区 1：后果阶梯 · 放铳率 ==================== */}
      {dealinSectionOp > 0.005 && (
        <div style={{position: 'absolute', inset: 0, opacity: dealinSectionOp * dealinDim}}>
          {/* 左侧行标题 */}
          <Txt x={RULER_X0} y={546} size={30} color={C.ivory} align="left" weight={600}>
            放铳率
          </Txt>
          <Txt x={RULER_X0} y={588} size={24} color={C.dim} align="left">
            同卷实测
          </Txt>

          {/* 上条：盲眼 AI 灰条 12.67% */}
          <div
            style={{
              position: 'absolute',
              left: BAR_X0,
              top: DEALIN_TOP,
              width: BAR_MAX_W * greyBarP,
              height: BAR_H,
              borderRadius: 5,
              background: C.grey,
              border: `1.5px solid ${C.glassEdge}`,
              boxSizing: 'border-box',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 18px',
            }}
          >
            <span
              style={{
                fontFamily: SANS,
                fontSize: 24,
                color: C.ivory,
                whiteSpace: 'nowrap',
                opacity: clamp01((greyBarP - 0.15) / 0.25),
              }}
            >
              盲眼 AI
            </span>
            <span
              style={{
                fontFamily: MONO,
                fontSize: 24,
                color: C.ivory,
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
                opacity: clamp01((greyBarP - 0.65) / 0.35),
              }}
            >
              12.67%
            </span>
          </div>

          {/* 下条外框：原长 4/4 虚线参考框 + 四等分刻度线 */}
          <div
            style={{
              position: 'absolute',
              left: BAR_X0,
              top: DEALIN_GOLD_TOP,
              width: BAR_MAX_W,
              height: BAR_H,
              borderRadius: 5,
              border: `1.2px dashed ${C.dim}`,
              background: C.glass,
              boxSizing: 'border-box',
              opacity: goldInitOp,
            }}
          >
            {[0.25, 0.5, 0.75].map((q) => (
              <div
                key={q}
                style={{
                  position: 'absolute',
                  left: `${q * 100}%`,
                  top: 0,
                  width: 1.2,
                  height: BAR_H,
                  background: C.dim,
                  opacity: 0.55 * quarterMarkOp,
                }}
              />
            ))}
          </div>

          {/* 下条：天眼 AI 金条（从与灰条等长压缩到 3.15% / 12.67% ≈ 1/4） */}
          <div
            style={{
              position: 'absolute',
              left: BAR_X0,
              top: DEALIN_GOLD_TOP,
              width: goldBarW,
              height: BAR_H,
              borderRadius: 5,
              background: `linear-gradient(90deg, ${C.gold}58, ${C.gold}34)`,
              border: `2px solid ${C.gold}`,
              boxSizing: 'border-box',
              opacity: goldInitOp,
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              paddingLeft: 18,
            }}
          >
            <span
              style={{
                fontFamily: SANS,
                fontSize: 24,
                fontWeight: 600,
                color: C.ivory,
                whiteSpace: 'nowrap',
              }}
            >
              天眼 AI
            </span>
          </div>

          {/* 金条收缩后右侧实时数字与“约 1/4”提示 */}
          {shrinkP > 0.12 && (
            <div
              style={{
                position: 'absolute',
                left: BAR_X0 + goldBarW + 18,
                top: DEALIN_GOLD_TOP,
                height: BAR_H,
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                opacity: clamp01((shrinkP - 0.12) / 0.25),
              }}
            >
              <span
                style={{
                  fontFamily: MONO,
                  fontSize: 26,
                  fontWeight: 700,
                  color: C.gold,
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                }}
              >
                {`${curDealinVal.toFixed(2)}%`}
              </span>
              <span
                style={{
                  fontFamily: SANS,
                  fontSize: 24,
                  color: C.gold,
                  opacity: quarterMarkOp * 0.9,
                  whiteSpace: 'nowrap',
                }}
              >
                缩至约 1/4
              </span>
            </div>
          )}

        </div>
      )}

      {/* ==================== 下半区 2：额外优势来源（> 90% 来自三家此刻手牌） ==================== */}
      {attrOp > 0.005 && (
        <div style={{position: 'absolute', inset: 0, opacity: attrOp}}>
          {/* 左侧行标题 */}
          <Txt x={RULER_X0} y={ATTR_TOP + 34} size={28} color={C.ivory} align="left" weight={600}>
            额外优势来源
          </Txt>
          <Txt x={RULER_X0} y={ATTR_TOP + 76} size={24} color={C.dim} align="left">
            天眼相对盲眼
          </Txt>

          {/* 中间比例槽：实金 90% + 渐隐右缘表达“超过九成”（不编造假小数） */}
          <div
            style={{
              position: 'absolute',
              left: BAR_X0,
              top: ATTR_BAR_TOP,
              width: BAR_MAX_W,
              height: ATTR_BAR_H,
              borderRadius: 6,
              background: C.glass,
              border: `1.5px solid ${C.line}`,
              boxSizing: 'border-box',
              overflow: 'hidden',
            }}
          >
            {/* 超过 90% 的金色优势填充段 */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: `${lerp(0, 94, attrFillP)}%`,
                height: '100%',
                background: `linear-gradient(90deg, ${C.gold}52 0%, ${C.gold}46 92%, ${C.gold}08 100%)`,
              }}
            />
            {/* 90% 门槛细虚线 */}
            <div
              style={{
                position: 'absolute',
                left: '90%',
                top: 0,
                width: 0,
                height: '100%',
                borderLeft: `1.8px dashed ${C.gold}`,
                opacity: 0.85 * attrFillP,
              }}
            />
            {/* 前景文字（不被填充条裁切） */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                paddingLeft: 20,
                opacity: clamp01((attrFillP - 0.15) / 0.45),
              }}
            >
              <span
                style={{
                  fontFamily: MONO,
                  fontSize: 30,
                  fontWeight: 700,
                  color: C.gold,
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                }}
              >
                {'> 90%'}
              </span>
              <span
                style={{
                  fontFamily: SANS,
                  fontSize: 24,
                  color: C.ivory,
                  whiteSpace: 'nowrap',
                }}
              >
                来自三家此刻的手牌
              </span>
            </div>
          </div>

          {/* 右侧三家扁平线描牌背示意（程序化扩散点亮金边） */}
          <div
            style={{
              position: 'absolute',
              left: CARD_X0,
              top: ATTR_TOP,
              width: CARD_W,
              height: ATTR_H,
              borderRadius: 10,
              background: C.glass,
              border: `1.5px solid ${handsLabelOp > 0.3 ? C.gold : C.glassEdge}`,
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
            }}
          >
            <div style={{display: 'flex', gap: 26, alignItems: 'center'}}>
              {THREE_OPPONENTS.map((opp) => (
                <div key={opp} style={{display: 'flex', gap: 4}}>
                  {FOUR_TILES.map((idx) => {
                    const lit = spread(t, tHandsLit, opp * 4 + idx, 24, 0.28);
                    return (
                      <div
                        key={idx}
                        style={{
                          width: 22,
                          height: 30,
                          borderRadius: 3,
                          background: lit > 0.2 ? `${C.gold}30` : C.grey,
                          border: `1.5px solid ${lit > 0.2 ? C.gold : C.dim}`,
                          boxSizing: 'border-box',
                        }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
            <div
              style={{
                fontFamily: SANS,
                fontSize: 24,
                color: handsLabelOp > 0.2 ? C.gold : C.line,
                opacity: 0.55 + 0.45 * handsLabelOp,
                letterSpacing: '.04em',
                whiteSpace: 'nowrap',
              }}
            >
              三家此刻手牌
            </div>
          </div>
        </div>
      )}

      {/* 右下角：真实数据出处（卷名 + 角落小字口径，严格同卷） */}
      <Corner text="两种 AI 用同一组牌测了 10,000 局" o={ramp(t, 0.5, 0.5)} />
    </>
  );
};
