// S10 分数是什么——期望的账本（分镜 v5.1 §十 #5：两条分叉线等宽 + 旁边各一根比例条标 80% / 20%）
import React from 'react';
import {ph, 
  Bar,
  C,
  Corner,
  FlatTile,
  H,
  Hud,
  MONO,
  Pill,
  REAL,
  SANS,
  Txt,
  W,
  clamp01,
  cue,
  easeOut,
  lerp,
  ramp,
  shot,
  shotDur,
  win,
  at,
} from '../kit';

// 延续 S09 几何，用于背景两根虚化幸存柱（5m idx=4，東 idx=27）
const Q: number[] = REAL.q_m00_46;
const S09_X0 = 230;
const S09_X1 = 1690;
const S09_BASE = 640;
const S09_GAP = 26;
const S09_SLOT = (S09_X1 - S09_X0 - 2 * S09_GAP) / 46;
const s09X = (i: number) =>
  S09_X0 + i * S09_SLOT + (i >= 34 ? S09_GAP : 0) + (i >= 37 ? S09_GAP : 0) + S09_SLOT / 2;
const s09H = (q: number) => lerp(70, 330, clamp01((q + 2.2) / 2.0));

const IDX_5M = 4;
const IDX_E = 27;
const H_5M = s09H(Q[IDX_5M]);
const H_E = s09H(Q[IDX_E]);

// 前景半透明深色底板几何（严格位于 y <= 840 内，底部留给字幕）
const BOARD_X = 160;
const BOARD_W = 1600;
const BOARD_Y = 158;
const BOARD_H = 664; // 底边 y = 822 < 840
const DIVIDER_Y = 576; // 上框 158..576（推导），下框 576..822（结论）

// 上框分叉图几何（两条分叉线等宽，比例条严格 4:1）
const TREE_TILE_X = 336;
const TREE_MID_Y = 326;
const BRANCH_START_X = 382;
const BRANCH_END_X = 528;
const TOP_Y = 274;
const BOT_Y = 378;
const BAR_X = 548;
const BAR_FULL_W = 300;
const BAR_H = 26;
const ARROW_X0 = 1048;
const ARROW_X1 = 1152;
const OUTCOME_X = 1170;
const OUTCOME_W = 414;
const OUTCOME_H = 64;

// 下框结论卡片几何
const CARD_Y = 708;
const CARD_W = 420;
const CARD_H = 128;
const LEFT_CARD_CX = 500;
const RIGHT_CARD_CX = 1420;

const FormulaTerm: React.FC<{
  label: string;
  labelColor: string;
  expr: string;
  exprColor: string;
  o: number;
  bold?: boolean;
  exprSize?: number;
}> = ({label, labelColor, expr, exprColor, o, bold = false, exprSize = 44}) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      opacity: o,
      transform: `translateY(${(1 - o) * 10}px)`,
    }}
  >
    <div
      style={{
        fontFamily: SANS,
        fontSize: 24,
        fontWeight: 500,
        color: labelColor,
        letterSpacing: '.04em',
        marginBottom: 8,
        lineHeight: 1.15,
      }}
    >
      {label}
    </div>
    <div
      style={{
        fontFamily: MONO,
        fontSize: exprSize,
        fontWeight: bold ? 700 : 500,
        color: exprColor,
        fontVariantNumeric: 'tabular-nums',
        letterSpacing: '.02em',
        lineHeight: 1.1,
      }}
    >
      {expr}
    </div>
  </div>
);

const FormulaOp: React.FC<{text: string; o: number}> = ({text, o}) => (
  <div
    style={{
      fontFamily: MONO,
      fontSize: 38,
      fontWeight: 500,
      color: C.dim,
      opacity: o,
      paddingBottom: 4,
      lineHeight: 1.1,
    }}
  >
    {text}
  </div>
);

export const S10: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  void frame;

  const s = shot('S10');
  const D = shotDur('S10');

  // 四句旁白起止（严格绑定时间轴）
  const t0 = ph('S10', '这些分数'); // 这些分数在算什么？算的是“这一步走下去，到整局结束，平均能拿到多少”。
  const d0 = s.lines[0]?.a_dur ?? 6.933;
  const t1 = ph('S10', '举个例子'); // 举个例子。假如打五万，八成机会没事，还能赚十分；两成机会点炮，亏一百分。
  const d1 = s.lines[1]?.a_dur ?? 7.6;
  const t2 = ph('S10', '平均下来'); // 平均下来，是负十二。而打东风，什么也不赚，也什么都不亏，是零。
  const d2 = s.lines[2]?.a_dur ?? 7.4;
  const t3 = ph('S10', '负十二比零小'); // 负十二比零小。这一步，就该退。
  const d3 = s.lines[3]?.a_dur ?? 3.667;

  // 背景两根柱子从 S09 原位过渡到左右虚化衬底（不切纯黑，不加辉光）
  const bgShift = ramp(t, 0.0, 0.9);
  const bg5mX = lerp(s09X(IDX_5M), 216, bgShift);
  const bgEX = lerp(s09X(IDX_E), 1704, bgShift);
  const bgBarW = lerp(22, 34, bgShift);
  const bgBlurPx = lerp(0, 6, bgShift);
  const bgOp = lerp(0.82, 0.34, bgShift);

  // 前景半透明深色底板入场
  const boardIn = ramp(t, 0.18, 0.65);

  // 第 0 句：概念引导（这一步走下去 → 到整局结束 → 平均能拿到多少）
  const introExit = 1 - ramp(t, t1 - 0.2, 0.45);
  const introQ = ramp(t, t0, 0.45) * introExit;
  const introStep1 = ramp(t, ph('S10', '到底在算什么'), 0.45) * introExit;
  const introStep2 = ramp(t, ph('S10', '从这一步走下去'), 0.45) * introExit;
  const introStep3 = ramp(t, ph('S10', '直到整局结束'), 0.5) * introExit;

  // 第 1 句：分叉账本与逐项算式
  const ledgerIn = ramp(t, t1 + 0.05, 0.5);
  const tile5mIn = ramp(t, ph('S10', '假如'), 0.45);

  // 上支（80% 没事 → 赚 +10）
  const topBranch = easeOut((t - (ph('S10', '假如你打五万'))) / 0.55);
  const topBarP = ramp(t, ph('S10', '成机会没事'), 0.65);
  const topGainIn = ramp(t, ph('S10', '没事'), 0.48);

  // 下支（20% 点炮 → 亏 −100）
  const botBranch = easeOut((t - (ph('S10', '十分'))) / 0.55);
  const botBarP = ramp(t, ph('S10', '两成机会点炮'), 0.65);
  const botLossIn = ramp(t, ph('S10', '点炮'), 0.48);

  // 算式逐项节奏与分支严格同步
  const fTerm1 = ramp(t, ph('S10', '成机会没事'), 0.42); // 0.8 (概率)
  const fTerm2 = ramp(t, ph('S10', '能赚十分'), 0.42); // × (+10) (赚)
  const fTerm3 = ramp(t, ph('S10', '成机会点炮'), 0.42); // + 0.2 (概率)
  const fTerm4 = ramp(t, ph('S10', '点炮'), 0.42); // × (−100) (亏)

  // 第 2 句：算出 −12 与 東 = 0
  const eqMinus12 = ramp(t, ph('S10', '平均下来'), 0.48);
  const card5mIn = ramp(t, ph('S10', '是负十二'), 0.52);
  const cardEBase = ramp(t, ph('S10', '而如果你打东风'), 0.5);
  const cardEZero = ramp(t, ph('S10', '是零'), 0.48);

  // 第 3 句：比较 −12 < 0 与最终拍板“退 · 选东风”
  const cmpIn = ramp(t, t3 + 0.04, 0.45);
  const decideIn = ramp(t, ph('S10', '所以这一步'), 0.5);

  // 聚焦控制：第 3 句拍板时上框轻退、5m 卡轻退，让 東 = 0 成为全镜唯一最亮点
  const upperFocus = lerp(1, 0.56, cmpIn);
  const card5mFocus = lerp(1, 0.52, decideIn);

  return (
    <>
      {/* 常驻 HUD：流程条六节全部走完，当前“期望”（step=5）亮起 */}
      <Hud
        stage={1}
        step={5}
        cand="候选 46 → 14"
        o={win(t, 0, D + 1, 0.4, 0.4)}
      />

      {/* 背景层：保留虚化的 S09 地面线与 5m / 東 两根柱子（不切纯黑，不加辉光） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: bgOp,
          filter: bgBlurPx > 0.1 ? `blur(${bgBlurPx.toFixed(2)}px)` : undefined,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: S09_X0 - 30,
            top: S09_BASE + 1,
            width: S09_X1 - S09_X0 + 60,
            height: 2,
            background: C.ivory,
            opacity: 0.55,
          }}
        />
        <Bar x={bg5mX} base={S09_BASE} h={H_5M} w={bgBarW} color={C.teal} />
        <Bar x={bgEX} base={S09_BASE} h={H_E} w={bgBarW} color={C.teal} />
        <Txt x={bg5mX} y={S09_BASE - H_5M - 28} size={24} color={C.teal} mono>
          五万
        </Txt>
        <Txt x={bgEX} y={S09_BASE - H_E - 28} size={24} color={C.teal}>
          东风
        </Txt>
      </div>

      {/* 前景半透明深色底板（复用 C.bg / C.glass / C.glassEdge，无新颜色） */}
      <div
        style={{
          position: 'absolute',
          left: BOARD_X,
          top: BOARD_Y + (1 - boardIn) * 18,
          width: BOARD_W,
          height: BOARD_H,
          borderRadius: 16,
          border: `1.5px solid ${C.glassEdge}`,
          overflow: 'hidden',
          opacity: boardIn,
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: C.bg,
            opacity: 0.84,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: C.glass,
            opacity: 0.7,
          }}
        />
      </div>

      {/* 第 0 句概念引导：这些分数在算什么？→ 这一步走下去 → 到整局结束 → 平均能拿到多少 */}
      {introExit > 0.01 && (
        <>
          <Txt x={960} y={326} size={30} color={C.dim} o={introQ}>
            这些分数在算什么？
          </Txt>

          <div
            style={{
              position: 'absolute',
              left: BOARD_X,
              top: 432,
              width: BOARD_W,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 34,
            }}
          >
            <div
              style={{
                padding: '18px 34px',
                borderRadius: 12,
                border: `1.5px solid ${C.line}`,
                background: C.glass,
                fontFamily: SANS,
                fontSize: 30,
                color: C.ivory,
                opacity: introStep1,
                transform: `translateY(${(1 - introStep1) * 12}px)`,
              }}
            >
              这一步走下去
            </div>

            <div
              style={{
                fontFamily: MONO,
                fontSize: 32,
                color: C.dim,
                opacity: introStep2,
              }}
            >
              →
            </div>

            <div
              style={{
                padding: '18px 34px',
                borderRadius: 12,
                border: `1.5px solid ${C.line}`,
                background: C.glass,
                fontFamily: SANS,
                fontSize: 30,
                color: C.ivory,
                opacity: introStep2,
                transform: `translateY(${(1 - introStep2) * 12}px)`,
              }}
            >
              到整局结束
            </div>

            <div
              style={{
                fontFamily: MONO,
                fontSize: 32,
                color: C.dim,
                opacity: introStep3,
              }}
            >
              →
            </div>

            <div
              style={{
                padding: '18px 38px',
                borderRadius: 12,
                border: `2px solid ${C.ivory}`,
                background: C.glass,
                fontFamily: SANS,
                fontSize: 34,
                fontWeight: 600,
                color: C.ivory,
                opacity: introStep3,
                transform: `translateY(${(1 - introStep3) * 12}px)`,
              }}
            >
              平均能拿到多少
            </div>
          </div>
        </>
      )}

      {/* ==================== 上框：推导区（y = 158..576） ==================== */}
      {ledgerIn > 0.005 && (
        <div style={{position: 'absolute', inset: 0, opacity: ledgerIn * upperFocus}}>
          {/* 上框抬头 */}
          <Txt x={BOARD_X + 52} y={200} size={24} color={C.dim} align="left">
            推导 · 期望的账本（举例）
          </Txt>

          {/* 左侧起点：打 5m */}
          <div style={{opacity: tile5mIn}}>
            <FlatTile
              code="5m"
              x={TREE_TILE_X}
              y={TREE_MID_Y - 10}
              w={64}
              edge={C.ivory}
            />
            <Txt x={TREE_TILE_X} y={TREE_MID_Y + 58} size={24} color={C.ivory}>
              打五万
            </Txt>
          </div>

          {/* 两条等宽分叉线 + 右侧等宽指向箭头（严格按 v5.1 #5：线宽一致，不用线宽表概率） */}
          <svg
            width={W}
            height={H}
            style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
          >
            {/* 上支等宽曲线（strokeWidth=3） */}
            {topBranch > 0.005 && (
              <path
                d={`M ${BRANCH_START_X} ${TREE_MID_Y} C 455 ${TREE_MID_Y}, 455 ${TOP_Y}, ${BRANCH_END_X} ${TOP_Y}`}
                fill="none"
                stroke={C.line}
                strokeWidth={3}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={1 - topBranch}
              />
            )}

            {/* 下支等宽曲线（与上支完全相同的 strokeWidth=3） */}
            {botBranch > 0.005 && (
              <path
                d={`M ${BRANCH_START_X} ${TREE_MID_Y} C 455 ${TREE_MID_Y}, 455 ${BOT_Y}, ${BRANCH_END_X} ${BOT_Y}`}
                fill="none"
                stroke={C.line}
                strokeWidth={3}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={1 - botBranch}
              />
            )}

            {/* 上支通向 +10 的等宽引线 */}
            {topGainIn > 0.005 && (
              <>
                <line
                  x1={ARROW_X0}
                  y1={TOP_Y}
                  x2={lerp(ARROW_X0, ARROW_X1, topGainIn)}
                  y2={TOP_Y}
                  stroke={C.teal}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
                <polygon
                  points={`${ARROW_X1 + 6},${TOP_Y} ${ARROW_X1 - 6},${TOP_Y - 7} ${ARROW_X1 - 6},${TOP_Y + 7}`}
                  fill={C.teal}
                  opacity={topGainIn}
                />
              </>
            )}

            {/* 下支通向 −100 的等宽引线 */}
            {botLossIn > 0.005 && (
              <>
                <line
                  x1={ARROW_X0}
                  y1={BOT_Y}
                  x2={lerp(ARROW_X0, ARROW_X1, botLossIn)}
                  y2={BOT_Y}
                  stroke={C.red}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
                <polygon
                  points={`${ARROW_X1 + 6},${BOT_Y} ${ARROW_X1 - 6},${BOT_Y - 7} ${ARROW_X1 - 6},${BOT_Y + 7}`}
                  fill={C.red}
                  opacity={botLossIn}
                />
              </>
            )}
          </svg>

          {/* 上支比例条：80% 没事（象牙白 = 概率） */}
          {topBarP > 0.005 && (
            <>
              <div
                style={{
                  position: 'absolute',
                  left: BAR_X,
                  top: TOP_Y - BAR_H / 2,
                  width: BAR_FULL_W,
                  height: BAR_H,
                  borderRadius: 6,
                  border: `1.5px solid ${C.dim}`,
                  background: C.glass,
                  overflow: 'hidden',
                  opacity: topBarP,
                }}
              >
                <div
                  style={{
                    width: BAR_FULL_W * 0.8 * topBarP,
                    height: '100%',
                    background: C.ivory,
                    opacity: 0.9,
                  }}
                />
              </div>
              <Txt
                x={BAR_X + BAR_FULL_W + 22}
                y={TOP_Y}
                size={30}
                color={C.ivory}
                mono
                align="left"
                o={topBarP}
              >
                80%
              </Txt>
              <Txt
                x={BAR_X + BAR_FULL_W + 114}
                y={TOP_Y}
                size={24}
                color={C.dim}
                align="left"
                o={topBarP}
              >
                没事
              </Txt>
            </>
          )}

          {/* 下支比例条：20% 点炮（同满宽 300px，长度严格为 80% 的 1/4） */}
          {botBarP > 0.005 && (
            <>
              <div
                style={{
                  position: 'absolute',
                  left: BAR_X,
                  top: BOT_Y - BAR_H / 2,
                  width: BAR_FULL_W,
                  height: BAR_H,
                  borderRadius: 6,
                  border: `1.5px solid ${C.dim}`,
                  background: C.glass,
                  overflow: 'hidden',
                  opacity: botBarP,
                }}
              >
                <div
                  style={{
                    width: BAR_FULL_W * 0.2 * botBarP,
                    height: '100%',
                    background: C.ivory,
                    opacity: 0.9,
                  }}
                />
              </div>
              <Txt
                x={BAR_X + BAR_FULL_W + 22}
                y={BOT_Y}
                size={30}
                color={C.ivory}
                mono
                align="left"
                o={botBarP}
              >
                20%
              </Txt>
              <Txt
                x={BAR_X + BAR_FULL_W + 114}
                y={BOT_Y}
                size={24}
                color={C.dim}
                align="left"
                o={botBarP}
              >
                点炮
              </Txt>
            </>
          )}

          {/* 上支结果：青绿 +10（赚） */}
          {topGainIn > 0.005 && (
            <div
              style={{
                position: 'absolute',
                left: OUTCOME_X,
                top: TOP_Y - OUTCOME_H / 2,
                width: OUTCOME_W,
                height: OUTCOME_H,
                borderRadius: 10,
                border: `1.5px solid ${C.teal}`,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 28px',
                boxSizing: 'border-box',
                opacity: topGainIn,
                transform: `translateX(${(1 - topGainIn) * 14}px)`,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: C.teal,
                  opacity: 0.1,
                }}
              />
              <span
                style={{
                  position: 'relative',
                  fontFamily: MONO,
                  fontSize: 44,
                  fontWeight: 700,
                  color: C.teal,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                +10
              </span>
              <span
                style={{
                  position: 'relative',
                  fontFamily: SANS,
                  fontSize: 24,
                  fontWeight: 500,
                  color: C.teal,
                }}
              >
                赚 10 分
              </span>
            </div>
          )}

          {/* 下支结果：暗红 −100（亏） */}
          {botLossIn > 0.005 && (
            <div
              style={{
                position: 'absolute',
                left: OUTCOME_X,
                top: BOT_Y - OUTCOME_H / 2,
                width: OUTCOME_W,
                height: OUTCOME_H,
                borderRadius: 10,
                border: `1.5px solid ${C.red}`,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 28px',
                boxSizing: 'border-box',
                opacity: botLossIn,
                transform: `translateX(${(1 - botLossIn) * 14}px)`,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: C.red,
                  opacity: 0.11,
                }}
              />
              <span
                style={{
                  position: 'relative',
                  fontFamily: MONO,
                  fontSize: 44,
                  fontWeight: 700,
                  color: C.red,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                −100
              </span>
              <span
                style={{
                  position: 'relative',
                  fontFamily: SANS,
                  fontSize: 24,
                  fontWeight: 500,
                  color: C.red,
                }}
              >
                亏 100 分
              </span>
            </div>
          )}

          {/* 上框内部极淡分隔线 */}
          <div
            style={{
              position: 'absolute',
              left: BOARD_X + 52,
              top: 432,
              width: BOARD_W - 104,
              height: 1,
              background: C.dim,
              opacity: 0.45 * fTerm1,
            }}
          />

          {/* 逐项推导算式：0.8(概率) × (+10)(赚) + 0.2(概率) × (−100)(亏) = −12(平均) */}
          <div
            style={{
              position: 'absolute',
              left: BOARD_X,
              top: 454,
              width: BOARD_W,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'flex-end',
              gap: 20,
            }}
          >
            <FormulaTerm
              label="概率"
              labelColor={C.ivory}
              expr="0.8"
              exprColor={C.ivory}
              o={fTerm1}
            />
            <FormulaOp text="×" o={fTerm2} />
            <FormulaTerm
              label="赚"
              labelColor={C.teal}
              expr="(+10)"
              exprColor={C.teal}
              o={fTerm2}
            />
            <FormulaOp text="+" o={fTerm3} />
            <FormulaTerm
              label="概率"
              labelColor={C.ivory}
              expr="0.2"
              exprColor={C.ivory}
              o={fTerm3}
            />
            <FormulaOp text="×" o={fTerm4} />
            <FormulaTerm
              label="亏"
              labelColor={C.red}
              expr="(−100)"
              exprColor={C.red}
              o={fTerm4}
            />
            <FormulaOp text="=" o={eqMinus12} />
            <FormulaTerm
              label="平均"
              labelColor={C.red}
              expr="−12"
              exprColor={C.red}
              o={eqMinus12}
              bold
              exprSize={48}
            />
          </div>
        </div>
      )}

      {/* 上下框分隔线 */}
      <div
        style={{
          position: 'absolute',
          left: BOARD_X + 36,
          top: DIVIDER_Y,
          width: BOARD_W - 72,
          height: 1.5,
          background: C.glassEdge,
          opacity: ledgerIn * 0.85,
        }}
      />

      {/* ==================== 下框：结论区（y = 576..822） ==================== */}
      <Txt
        x={BOARD_X + 52}
        y={608}
        size={24}
        color={C.dim}
        align="left"
        o={card5mIn}
      >
        结论 · 比较期望
      </Txt>

      {/* 左结论卡：5m = −12 */}
      {card5mIn > 0.005 && (
        <div
          style={{
            position: 'absolute',
            left: LEFT_CARD_CX - CARD_W / 2,
            top: CARD_Y - CARD_H / 2 + (1 - card5mIn) * 14,
            width: CARD_W,
            height: CARD_H,
            borderRadius: 14,
            border: `1.5px solid ${C.red}`,
            overflow: 'hidden',
            opacity: card5mIn * card5mFocus,
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: C.red,
              opacity: 0.09,
            }}
          />
          <FlatTile code="5m" x={66} y={CARD_H / 2} w={50} edge={C.red} />
          <div
            style={{
              position: 'absolute',
              left: 112,
              right: 26,
              top: 0,
              bottom: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 16,
            }}
          >
            <span
              style={{
                fontFamily: MONO,
                fontSize: 44,
                fontWeight: 500,
                color: C.ivory,
              }}
            >
              五万
            </span>
            <span
              style={{
                fontFamily: MONO,
                fontSize: 40,
                color: C.dim,
              }}
            >
              =
            </span>
            <span
              style={{
                fontFamily: MONO,
                fontSize: 64,
                fontWeight: 700,
                color: C.red,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              −12
            </span>
          </div>
        </div>
      )}

      {/* 中间比较式：−12 < 0 */}
      {cmpIn > 0.005 && (
        <div
          style={{
            position: 'absolute',
            left: 960 - 180,
            top: CARD_Y - 38,
            width: 360,
            height: 76,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 18,
            opacity: cmpIn,
            transform: `scale(${lerp(0.92, 1, cmpIn)})`,
          }}
        >
          <span
            style={{
              fontFamily: MONO,
              fontSize: 48,
              fontWeight: 700,
              color: C.red,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            −12
          </span>
          <span
            style={{
              fontFamily: MONO,
              fontSize: 52,
              fontWeight: 700,
              color: C.ivory,
            }}
          >
            &lt;
          </span>
          <span
            style={{
              fontFamily: MONO,
              fontSize: 48,
              fontWeight: 700,
              color: C.teal,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            0
          </span>
        </div>
      )}

      {/* 右结论卡：東 = 0（拍板时成为全镜唯一最亮点，不加外发光） */}
      {cardEBase > 0.005 && (
        <>
          <div
            style={{
              position: 'absolute',
              left: RIGHT_CARD_CX - CARD_W / 2,
              top: CARD_Y - CARD_H / 2 + (1 - cardEBase) * 14,
              width: CARD_W,
              height: CARD_H,
              borderRadius: 14,
              border: `${lerp(1.5, 2.8, decideIn).toFixed(1)}px solid ${
                cardEZero > 0.2 ? C.teal : C.line
              }`,
              overflow: 'hidden',
              opacity: cardEBase,
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: C.teal,
                opacity: lerp(0.06, 0.16, decideIn) * cardEZero,
              }}
            />
            <FlatTile
              code="E"
              x={66}
              y={CARD_H / 2}
              w={50}
              edge={cardEZero > 0.2 ? C.teal : C.ivory}
            />
            <div
              style={{
                position: 'absolute',
                left: 112,
                right: 26,
                top: 0,
                bottom: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 16,
                }}
              >
                <span
                  style={{
                    fontFamily: SANS,
                    fontSize: 44,
                    fontWeight: 600,
                    color: C.ivory,
                  }}
                >
                  东风
                </span>
                <span
                  style={{
                    fontFamily: MONO,
                    fontSize: 40,
                    color: C.dim,
                    opacity: cardEZero,
                  }}
                >
                  =
                </span>
                <span
                  style={{
                    fontFamily: MONO,
                    fontSize: 64,
                    fontWeight: 700,
                    color: C.teal,
                    opacity: cardEZero,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  0
                </span>
              </div>
              <div
                style={{
                  fontFamily: SANS,
                  fontSize: 24,
                  color: C.dim,
                  marginTop: 2,
                  opacity: cardEBase * (1 - 0.35 * decideIn),
                }}
              >
                不赚不亏
              </div>
            </div>
          </div>

          {/* 最终选择胶囊 */}
          {decideIn > 0.01 && (
            <Pill
              x={RIGHT_CARD_CX}
              y={612}
              color={C.teal}
              size={24}
              o={decideIn}
            >
              退 · 选东风
            </Pill>
          )}
        </>
      )}

      {/* 右下角完整免责句 */}
      <Corner text="打个比方，假设有这两种结果" o={ramp(t, 0.8, 0.5)} />
    </>
  );
};
