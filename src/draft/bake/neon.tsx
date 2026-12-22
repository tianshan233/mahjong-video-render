// S05 一种牌，一个格子（34 种牌横轴 + 程序化扩散点亮 + 東 双倍亮度 + HUD step=0）
import React from 'react';
import {
  ALL34,
  C,
  FlatTile,
  HAND14,
  Hud,
  MONO,
  Pill,
  Txt,
  clamp01,
  cue,
  lerp,
  ramp,
  shot,
  shotDur,
  spread,
  tileLabel,
  win,
} from '../kit';

// 横轴几何：34 格 + 3 处组间空一格 = 37 槽，居中于 1920 画布
const STEP = 46;
const TOTAL_COLS = 37;
const X0 = (1920 - TOTAL_COLS * STEP) / 2; // 109
const TILE_W = 38;
const CELL_W = 38;
const CELL_H = 72;

// 垂直排版（全画面内容严格在 y <= 840 内，底部留给字幕）
const HAND_Y = 236;
const HAND_W = 48;
const HAND_GAP = 58;
const GROUP_LABEL_Y = 408;
const GROUP_LINE_Y = 426;
const AXIS_TILE_Y = 474;
const BASE_LINE_Y = 516;
const CELL_Y = 568;
const DOUBLE_PILL_Y = 638;
const CARD_34_Y = 748;

const colOf = (i: number) =>
  i + (i >= 9 ? 1 : 0) + (i >= 18 ? 1 : 0) + (i >= 27 ? 1 : 0);
const xOf = (i: number) => X0 + (colOf(i) + 0.5) * STEP;
const handX = (k: number) => 960 + (k - (HAND14.length - 1) / 2) * HAND_GAP;

const GROUPS: ReadonlyArray<readonly [string, number, number]> = [
  ['萬', 0, 8],
  ['筒', 9, 17],
  ['索', 18, 26],
  ['字', 27, 33],
];

// 预处理我方 14 张手牌到 34 格的映射与重复计数（纯静态计算，无 hook）
type HandItem = {
  k: number;
  code: string;
  slot: number;
  dupIdx: number;
};

const COUNT_34 = new Array<number>(34).fill(0);
const HAND_ITEMS: HandItem[] = HAND14.map((code, k) => {
  const slot = ALL34.indexOf(code);
  const dupIdx = slot >= 0 ? COUNT_34[slot] : 0;
  if (slot >= 0) COUNT_34[slot] += 1;
  return {k, code, slot, dupIdx};
});

const FIRST_SLOT = HAND_ITEMS.reduce(
  (min, item) => (item.slot >= 0 && item.slot < min ? item.slot : min),
  34,
);
const DOUBLE_SLOT = COUNT_34.findIndex((n) => n >= 2);

const AXIS_SPEED = 24;
const GRID_SPEED = 26;
const FLY_SPEED = 18;
const FLY_DUR = 0.46;
const DUP_DIST_OFFSET = 7;

export const S05_neon: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  void frame;

  const s = shot('S05');
  const D = shotDur('S05');
  const tVoice = cue('S05', 0); // 约 0.6s
  const vDur = s.lines[0]?.a_dur ?? 9.333;

  // 旁白节拍映射：
  // 0.00–0.20: 第一步，让机器看懂牌。
  // 0.20–0.42: 麻将一共三十四种牌，
  // 0.42–0.63: 那就排成三十四个格子。
  // 0.63–1.00: 手里有哪张，哪个格子就亮。
  const tHand = 0.15;
  const tAxis = tVoice + vDur * 0.20;
  const tGrid = tVoice + vDur * 0.42;
  const tFly = tVoice + vDur * 0.63;
  const tLit = tFly + FLY_DUR * 0.84;

  const handHeaderOp =
    ramp(t, tHand, 0.45) * (1 - 0.65 * ramp(t, tFly + 1.2, 0.8));
  const card34Op = ramp(t, tGrid + 0.35, 0.55);

  const doubleLit =
    DOUBLE_SLOT >= 0
      ? spread(
          t,
          tLit,
          DOUBLE_SLOT - FIRST_SLOT + DUP_DIST_OFFSET,
          FLY_SPEED,
          0.32,
        )
      : 0;

  return (
    <>
      {/* 常驻 HUD：流程条出现，step=0（34格）亮起 */}
      <Hud stage={1} step={0} o={win(t, 0, D + 1, 0.5, 0.4)} />

      {/* 上方我方手牌提示小标 */}
      <Txt x={960} y={180} size={18} color={C.dim} o={handHeaderOp}>
        我方手牌 · 14 张
      </Txt>

      {/* 上方手牌原位槽（起飞后留极淡线框残影） */}
      {HAND_ITEMS.map(({k, slot, dupIdx}) => {
        const appear = spread(t, tHand, k, 22, 0.35);
        const dist = slot - FIRST_SLOT + dupIdx * DUP_DIST_OFFSET;
        const fly = spread(t, tFly, dist, FLY_SPEED, FLY_DUR);
        const ghostOp = appear * (fly > 0.01 ? 0.22 : 0);
        if (ghostOp <= 0.005) return null;
        const h = HAND_W * 1.34;
        return (
          <div
            key={`ghost-${k}`}
            style={{
              position: 'absolute',
              left: handX(k) - HAND_W / 2,
              top: HAND_Y - h / 2,
              width: HAND_W,
              height: h,
              borderRadius: HAND_W * 0.12,
              border: `1.2px solid ${C.dim}`,
              opacity: ghostOp,
            }}
          />
        );
      })}

      {/* 四组分界标注（萬 / 筒 / 索 / 字） */}
      {GROUPS.map(([label, a, b]) => {
        const xLeft = xOf(a) - TILE_W / 2;
        const xRight = xOf(b) + TILE_W / 2;
        const xMid = (xLeft + xRight) / 2;
        const o = spread(t, tAxis, colOf(a), AXIS_SPEED, 0.4);
        if (o <= 0.005) return null;
        return (
          <React.Fragment key={label}>
            <Txt x={xMid} y={GROUP_LABEL_Y} size={17} color={C.dim} o={o}>
              {label}
            </Txt>
            <div
              style={{
                position: 'absolute',
                left: xLeft,
                top: GROUP_LINE_Y,
                width: (xRight - xLeft) * o,
                height: 1.2,
                background: C.dim,
                opacity: 0.7 * o,
              }}
            />
          </React.Fragment>
        );
      })}

      {/* 横轴细基线（四组分别随扩散展开，组间留空） */}
      {GROUPS.map(([label, a, b]) => {
        const xLeft = xOf(a) - CELL_W / 2;
        const xRight = xOf(b) + CELL_W / 2;
        const p = spread(t, tGrid, colOf(a), GRID_SPEED, 0.45);
        if (p <= 0.005) return null;
        return (
          <div
            key={`base-${label}`}
            style={{
              position: 'absolute',
              left: xLeft,
              top: BASE_LINE_Y,
              width: (xRight - xLeft) * p,
              height: 1.5,
              background: C.line,
              opacity: 0.6 * p,
            }}
          />
        );
      })}

      {/* 34 种牌图标 + 下方 34 个格子（全部由程序化扩散驱动） */}
      {ALL34.map((code, i) => {
        const x = xOf(i);
        const col = colOf(i);
        const count = COUNT_34[i];

        // 1. 牌种图标程序化扩散入场
        const tileP = spread(t, tAxis, col, AXIS_SPEED, 0.35);
        // 2. 下方空格子程序化扩散成型
        const cellP = spread(t, tGrid, col, GRID_SPEED, 0.35);
        // 3. 格子点亮程序化扩散（按距离 i - FIRST_SLOT 与波速 FLY_SPEED）
        const lit1 =
          count >= 1
            ? spread(t, tLit, i - FIRST_SLOT, FLY_SPEED, 0.28)
            : 0;
        const lit2 =
          count >= 2
            ? spread(
                t,
                tLit,
                i - FIRST_SLOT + DUP_DIST_OFFSET,
                FLY_SPEED,
                0.32,
              )
            : 0;

        // 当手牌陆续点亮后，未命中的牌图标略微压暗以突出命中格
        const dimUnheld =
          count === 0 ? lerp(1, 0.45, ramp(t, tLit + 0.6, 1.0)) : 1;

        // 亮度编码：0 张 = 0；1 张 = 0.42；2 张（東）= 0.88（严格两倍亮度）
        const fillOp = lit1 * 0.42 + lit2 * 0.46;
        const isDouble = lit2 > 0.35;
        const borderCol =
          lit2 > 0.1 ? C.ivory : lit1 > 0.1 ? C.line : C.dim;
        const borderW = lit2 > 0.1 ? 2 : lit1 > 0.1 ? 1.6 : 1.2;

        return (
          <React.Fragment key={code}>
            {tileP > 0.005 && (
              <FlatTile
                code={code}
                x={x}
                y={AXIS_TILE_Y + (1 - tileP) * 14}
                w={TILE_W}
                o={tileP * dimUnheld}
                edge={lit1 > 0.1 ? C.ivory : C.line}
              />
            )}

            {cellP > 0.005 && (
              <div
                style={{
                  position: 'absolute',
                  left: x - CELL_W / 2,
                  top: CELL_Y - CELL_H / 2 + (1 - cellP) * 12,
                  width: CELL_W,
                  height: CELL_H,
                  borderRadius: 4,
                  background: C.glass,
                  border: `${borderW}px solid ${borderCol}`,
                  opacity: cellP,
                  overflow: 'hidden',
                  boxSizing: 'border-box',
                }}
              >
                {/* 暖象牙点亮层：单张半亮，東（两张）满亮两倍 */}
                {fillOp > 0.005 && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: C.ivory,
                      opacity: fillOp,
                    }}
                  />
                )}

                {/* 格内等宽计数：1 / 2 */}
                {lit1 > 0.05 && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: MONO,
                      fontSize: isDouble ? 22 : 19,
                      fontWeight: isDouble ? 700 : 500,
                      color: isDouble ? C.bg : C.ivory,
                      opacity: lit1,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {isDouble ? '2' : '1'}
                  </div>
                )}
              </div>
            )}
          </React.Fragment>
        );
      })}

      {/* 唯一双倍亮格（東）标注胶囊 */}
      {DOUBLE_SLOT >= 0 && doubleLit > 0.01 && (
        <Pill
          x={xOf(DOUBLE_SLOT)}
          y={DOUBLE_PILL_Y}
          color={C.ivory}
          size={17}
          o={doubleLit}
        >
          {`${tileLabel(ALL34[DOUBLE_SLOT])} ×2`}
        </Pill>
      )}

      {/* 我方 14 张手牌：从上方手牌行依次飞落进对应格子 */}
      {HAND_ITEMS.map(({k, code, slot, dupIdx}) => {
        const appear = spread(t, tHand, k, 22, 0.35);
        if (appear <= 0.005 || slot < 0) return null;

        const dist = slot - FIRST_SLOT + dupIdx * DUP_DIST_OFFSET;
        const p = spread(t, tFly, dist, FLY_SPEED, FLY_DUR);
        const fadeIntoCell = 1 - clamp01((p - 0.82) / 0.18);
        const o = appear * fadeIntoCell;
        if (o <= 0.005) return null;

        const sx = handX(k);
        const sy = HAND_Y + (1 - appear) * 12;
        const ex = xOf(slot);
        const ey = CELL_Y;
        const smoothY = p * p * (3 - 2 * p);
        const arcLift = Math.sin(p * Math.PI) * 34;

        const x = lerp(sx, ex, p);
        const y = lerp(sy, ey, smoothY) - arcLift;
        const w = lerp(HAND_W, CELL_W, p);

        const guideOp = p > 0.05 && p < 0.92 ? Math.sin(p * Math.PI) * 0.65 : 0;

        return (
          <React.Fragment key={`hand-${k}`}>
            {guideOp > 0.01 && (
              <div
                style={{
                  position: 'absolute',
                  left: ex - 0.75,
                  top: AXIS_TILE_Y + 26,
                  width: 1.5,
                  height: CELL_Y - CELL_H / 2 - (AXIS_TILE_Y + 26),
                  background: C.ivory,
                  opacity: guideOp,
                }}
              />
            )}
            <FlatTile
              code={code}
              x={x}
              y={y}
              w={w}
              o={o}
              edge={p > 0.02 ? C.ivory : C.line}
            />
          </React.Fragment>
        );
      })}

      {/* 横轴下方字卡 34 */}
      <Txt x={960} y={CARD_34_Y} size={76} mono color={C.ivory} o={card34Op}>
        34
      </Txt>
    </>
  );
};
