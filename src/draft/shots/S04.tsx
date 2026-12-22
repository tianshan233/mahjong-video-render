// S04 时间放慢一万倍（斜上方推进穿过写实 5m + 钟表节拍 2 帧掐断 → 白色线描 5m 图标 + HUD 第一行 0.5s）
import React from 'react';
import {ph, 
  C,
  FPS,
  FlatTile,
  H,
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
  win,
  at,
} from '../kit';
import {Seq} from './_real';

// 写实素材 ACT1_0359.jpg 中 5m 牌的参考锚点与穿过后的抽象中心
const REAL_5M_X = 1626;
const REAL_5M_Y = 760;
const FINAL_X = 960;
const FINAL_Y = 460;

// 抽象白色线描 5m 图标尺寸（严格位于 y <= 840 安全区内）
const TILE_W = 180;
const TILE_H = TILE_W * 1.34;
const TILE_R = TILE_W * 0.12;
const TILE_PERIM = 2 * (TILE_W + TILE_H) - 8 * TILE_R + 2 * Math.PI * TILE_R;

// 钟表节拍推进曲线：3 次严格 2 帧掐断（学 v24 转场掐断对拍）
type PushState = {
  p: number;
  cut: boolean;
  beat: number;
};

const computePush = (lf: number, span: number): PushState => {
  if (lf <= 0) return {p: 0, cut: false, beat: 0};
  if (lf >= span) return {p: 1, cut: false, beat: 4};

  // 三个节拍掐断点，每处严格停顿 2 帧（30fps 下约 0.067s）
  const c1 = 20;
  const c2 = 42;
  const c3 = 64;

  if (lf < c1) {
    return {p: lerp(0, 0.24, easeOut(lf / c1)), cut: false, beat: 0};
  }
  if (lf < c1 + 2) {
    return {p: 0.24, cut: true, beat: 1};
  }
  if (lf < c2) {
    return {p: lerp(0.24, 0.54, easeOut((lf - (c1 + 2)) / (c2 - (c1 + 2)))), cut: false, beat: 1};
  }
  if (lf < c2 + 2) {
    return {p: 0.54, cut: true, beat: 2};
  }
  if (lf < c3) {
    return {p: lerp(0.54, 0.82, easeOut((lf - (c2 + 2)) / (c3 - (c2 + 2)))), cut: false, beat: 2};
  }
  if (lf < c3 + 2) {
    return {p: 0.82, cut: true, beat: 3};
  }
  const tailSpan = Math.max(1, span - (c3 + 2));
  return {p: lerp(0.82, 1, ease((lf - (c3 + 2)) / tailSpan)), cut: false, beat: 3};
};

// 穿过牌面时的 6 层透视空间线框参数
const PORTAL_RINGS = [0, 1, 2, 3, 4, 5];
// 时间放慢标尺的刻度索引（-12..12 共 25 根）
const RULER_TICKS = Array.from({length: 25}, (_, i) => i - 12);

export const S04: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  const s = shot('S04');
  const D = shotDur('S04');
  const tVoice = ph('S04', '接下来'); // 0.80s
  const vDur = s.lines[0]?.a_dur ?? 5.867;

  // 旁白节拍锚点：
  // 0.00–0.19: 接下来四分钟，
  // 0.19–0.59: 我们把这半秒钟放慢一万倍，
  // 0.59–1.00: 钻进 AI 的脑子里看一看。
  const tPushStart = ph('S04', '这半秒钟'); // ≈ 1.74s
  const tPierce = ph('S04', '钻进它的脑子'); // ≈ 4.50s
  const tSlowShow = ph('S04', '放慢一万倍'); // ≈ 2.09s
  const tHudIn = tPierce + 0.06;

  const fStart = Math.round(tPushStart * FPS);
  const fPierce = Math.round(tPierce * FPS);
  const pushSpan = Math.max(76, fPierce - fStart);

  const {p, cut, beat} = computePush(frame - fStart, pushSpan);

  // 开场 0..tPushStart 极轻缓的斜上方起势，避免静帧死板
  const preDrift = ramp(t, 0.15, Math.max(0.4, tPushStart - 0.15));

  // 斜上方切入 5m 的三维透视运镜参数（从右上方弧线俯冲，非正对直推）
  const sc = lerp(1, 1.05, preDrift) * Math.pow(13.5, Math.pow(p, 1.32));
  const tx = -preDrift * 18 + lerp(0, FINAL_X - REAL_5M_X, ease(p)) + Math.sin(p * Math.PI) * 60;
  const ty = preDrift * 10 + lerp(0, FINAL_Y - REAL_5M_Y, ease(p));
  const rx = preDrift * 2.5 + Math.sin(clamp01(p * 1.12) * Math.PI * 0.86) * 18;
  const ry = -preDrift * 2.0 - Math.sin(clamp01(p * 1.12) * Math.PI * 0.86) * 14;
  const rz = -Math.sin(p * Math.PI) * 5.2;

  // 写实画面：穿入前去饱和并迅速退成纯黑空间（露出外层 Ground）
  const realFadeOut = 1 - ramp(p, 0.78, 0.22);
  const realDesat = clamp01((p - 0.45) / 0.45);
  const realBright = lerp(0.92, 0.42, clamp01((p - 0.55) / 0.4));
  const realOp = realFadeOut * (cut ? 0.76 : 1);

  // 目标对焦卡扣（锁住写实 5m，在推进与掐断时收紧提示斜角路径）
  const reticleIn = ramp(t, 0.35, 0.45);
  const reticleOut = 1 - ramp(p, 0.84, 0.16);
  const reticleOp = reticleIn * reticleOut * (cut ? 1 : 0.78);
  const reticleCx = REAL_5M_X + tx;
  const reticleCy = lerp(REAL_5M_Y, FINAL_Y, ease(p));
  const reticleW = lerp(112, 340, ease(p)) * (cut ? 0.96 : 1);
  const reticleH = reticleW * 1.34;
  const cornerLen = lerp(18, 34, p);

  // 穿过瞬间的空间纵深线框波
  const portalP = clamp01((t - (tPierce - 0.62)) / 1.15);

  // 穿过后：白色线描 5m 图标（先描边轮廓，再显影牌面并由斜角回正为纯扁平）
  const traceP = ramp(t, tPierce - 0.32, 0.52);
  const tileOp = ramp(t, tPierce - 0.08, 0.48);
  const settleP = easeOut((t - (tPierce - 0.18)) / 0.72);
  const tileRx = lerp(16, 0, settleP);
  const tileRy = lerp(-13, 0, settleP);
  const tileScale = lerp(1.22, 1, settleP);

  // 掐断第 2、3 拍时短暂透显白色线描骨架，暗示“写实即将退成线描”
  const ghostSketchOp =
    cut && beat >= 2 ? (beat === 3 ? 0.55 : 0.32) : 0;

  // 上方“0.5s → × 10,000”钟表时间标尺（穿入后向右上角 HUD 收敛交棒）
  const rulerOp =
    ramp(t, tVoice, 0.45) * (1 - ramp(t, tPierce - 0.05, 0.55));
  const stretchP = ease(clamp01((t - tSlowShow) / Math.max(0.8, tPierce - tSlowShow)));
  const slowCardOp =
    ramp(t, tSlowShow, 0.4) * (1 - ramp(t, tPierce - 0.05, 0.5));
  const rulerHalfW = lerp(96, 560, stretchP);
  const rulerShiftX = lerp(0, 220, ramp(t, tPierce - 0.25, 0.65));
  const rulerShiftY = lerp(0, -86, ramp(t, tPierce - 0.25, 0.65));

  // 右上角 HUD 第一行 0.5s 浮出（复用 kit 的 Hud，裁剪仅显第一行，与 S05 像素级无缝衔接）
  const hudOp = ramp(t, tHudIn, 0.5) * win(t, 0, D + 1, 0.01, 0.4);

  // 穿过后纯黑空间内的极简水平坐标基线（预告 S05 34 格横轴）
  const axisP = ramp(t, tPierce + 0.35, 0.75);
  const labelOp = ramp(t, tPierce + 0.45, 0.55);

  return (
    <>
      {/* 1. 写实牌桌层：斜上方非匀速推进并穿过 5m（穿完彻底退出，露出外层 Ground 纯黑空间） */}
      {realOp > 0.004 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            opacity: realOp,
          }}
        >
          <Seq
            dir="draft_act1"
            prefix="ACT1_"
            t={10}
            n={360}
            style={{
              transformOrigin: `${REAL_5M_X}px ${REAL_5M_Y}px`,
              transform: `perspective(1200px) translate3d(${tx}px, ${ty}px, 0) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${sc})`,
              filter: `grayscale(${(realDesat * 0.85).toFixed(3)}) brightness(${realBright.toFixed(3)}) contrast(${lerp(1, 1.18, realDesat).toFixed(3)})`,
            }}
          />
          {/* 轻度暗角压暗外围，确保上方时间标尺与底部字幕区克制清晰 */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: C.bg,
              opacity: lerp(0.18, 0.55, p),
            }}
          />
        </div>
      )}

      {/* 2. 斜上方切入对焦框 + 斜向辅助引导线 */}
      {reticleOp > 0.005 && (
        <svg
          width={W}
          height={H}
          style={{position: 'absolute', inset: 0, opacity: reticleOp}}
        >
          {/* 从右上方切入视线的极细引导虚线 */}
          <line
            x1={reticleCx + reticleW * 0.5 + 14}
            y1={reticleCy - reticleH * 0.5 - 14}
            x2={reticleCx + reticleW * 0.5 + 160}
            y2={reticleCy - reticleH * 0.5 - 135}
            stroke={C.line}
            strokeWidth={1.2}
            strokeDasharray="6 6"
            opacity={0.7}
          />
          {/* 四角 L 形机械卡扣 */}
          {[
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ].map(([sx, sy], idx) => {
            const x = reticleCx + sx * (reticleW / 2);
            const y = reticleCy + sy * (reticleH / 2);
            return (
              <path
                key={idx}
                d={`M ${x - sx * cornerLen} ${y} L ${x} ${y} L ${x} ${y - sy * cornerLen}`}
                fill="none"
                stroke={cut ? C.ivory : C.line}
                strokeWidth={cut ? 2.4 : 1.6}
              />
            );
          })}
          {/* 掐断第 2、3 拍短暂透显的白色线描轮廓预告 */}
          {ghostSketchOp > 0.01 && (
            <rect
              x={reticleCx - reticleW * 0.44}
              y={reticleCy - reticleH * 0.44}
              width={reticleW * 0.88}
              height={reticleH * 0.88}
              rx={reticleW * 0.1}
              fill="none"
              stroke={C.ivory}
              strokeWidth={2}
              opacity={ghostSketchOp}
            />
          )}
        </svg>
      )}

      {/* 3. 穿过牌面瞬间：6 层透视牌框顺斜上方视差掠过镜头，完成写实 → 纯黑内部空间切换 */}
      {portalP > 0.005 && portalP < 0.995 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            pointerEvents: 'none',
          }}
        >
          {PORTAL_RINGS.map((idx) => {
            const local = clamp01((portalP - idx * 0.075) / 0.55);
            if (local <= 0.005 || local >= 0.995) return null;
            const ringScale = lerp(0.58, 4.6, local * local);
            const ringOp = Math.sin(local * Math.PI) * 0.48;
            const offX = lerp(-26, 130, local * local);
            const offY = lerp(20, -95, local * local);
            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: FINAL_X - TILE_W / 2,
                  top: FINAL_Y - TILE_H / 2,
                  width: TILE_W,
                  height: TILE_H,
                  borderRadius: TILE_R,
                  border: `1.5px solid ${idx === 0 ? C.ivory : C.line}`,
                  opacity: ringOp,
                  transform: `perspective(1000px) translate3d(${offX}px, ${offY}px, 0) rotateX(${lerp(14, 4, local)}deg) rotateY(${lerp(-12, -3, local)}deg) scale(${ringScale})`,
                }}
              />
            );
          })}
        </div>
      )}

      {/* 4. 钟表时间拉伸标尺：0.5s → × 10,000（位于画面上方安全区，不与 5m 冲突） */}
      {rulerOp > 0.005 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: rulerOp,
            transform: `translate3d(${rulerShiftX}px, ${rulerShiftY}px, 0)`,
            pointerEvents: 'none',
          }}
        >
          {/* 顶部数字卡：0.5s 与 × 10,000（字号 >= 40px，手机端可读） */}
          <Txt
            x={960 - rulerHalfW * 0.52}
            y={142}
            size={48}
            mono
            color={C.ivory}
            weight={600}
            o={1}
          >
            0.5s
          </Txt>
          <Txt
            x={960 + Math.max(195, rulerHalfW * 0.52)}
            y={142}
            size={48}
            mono
            color={C.ivory}
            weight={600}
            o={slowCardOp}
          >
            放慢 10,000 倍
          </Txt>

          {/* 横向精密表盘标尺 */}
          <svg width={W} height={260} style={{position: 'absolute', left: 0, top: 80}}>
            <line
              x1={960 - rulerHalfW}
              y1={126}
              x2={960 + rulerHalfW}
              y2={126}
              stroke={cut ? C.ivory : C.line}
              strokeWidth={cut ? 2.2 : 1.5}
            />
            {/* 两端卡尺竖线 */}
            <line
              x1={960 - rulerHalfW}
              y1={112}
              x2={960 - rulerHalfW}
              y2={140}
              stroke={C.ivory}
              strokeWidth={2}
            />
            <line
              x1={960 + rulerHalfW}
              y1={112}
              x2={960 + rulerHalfW}
              y2={140}
              stroke={C.ivory}
              strokeWidth={2}
            />
            {/* 随放慢拉伸展开的细密刻度 */}
            {RULER_TICKS.map((k) => {
              const x = 960 + (k / 12) * rulerHalfW;
              const major = k % 4 === 0;
              const tickH = major ? 12 : 6;
              return (
                <line
                  key={k}
                  x1={x}
                  y1={126 - tickH}
                  x2={x}
                  y2={126 + tickH}
                  stroke={major ? C.ivory : C.dim}
                  strokeWidth={major ? 1.6 : 1}
                  opacity={major ? 0.85 : 0.55 * clamp01(stretchP * 1.4)}
                />
              );
            })}
            {/* 节拍游标（随每次钟表掐断格进一拍） */}
            <polygon
              points={`${960 + lerp(-rulerHalfW * 0.65, rulerHalfW * 0.65, p)},106 ${960 + lerp(-rulerHalfW * 0.65, rulerHalfW * 0.65, p) - 6},94 ${960 + lerp(-rulerHalfW * 0.65, rulerHalfW * 0.65, p) + 6},94`}
              fill={C.ivory}
              opacity={0.9}
            />
          </svg>
        </div>
      )}

      {/* 5. 穿过后纯黑空间内的极简坐标轴（左→右铺开，预告 S05 34 格横轴） */}
      {axisP > 0.005 && (
        <svg
          width={W}
          height={H}
          style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
        >
          <line
            x1={FINAL_X - 480 * axisP}
            y1={648}
            x2={FINAL_X + 480 * axisP}
            y2={648}
            stroke={C.line}
            strokeWidth={1.4}
            opacity={0.55 * axisP}
          />
          {/* 中央垂直基准刻度 */}
          <line
            x1={FINAL_X}
            y1={636}
            x2={FINAL_X}
            y2={660}
            stroke={C.ivory}
            strokeWidth={1.8}
            opacity={0.85 * axisP}
          />
          {[-4, -3, -2, -1, 1, 2, 3, 4].map((k) => {
            const x = FINAL_X + k * 105;
            const visible = clamp01((axisP * 480 - Math.abs(k) * 105 + 40) / 60);
            if (visible <= 0.01) return null;
            return (
              <line
                key={k}
                x1={x}
                y1={642}
                x2={x}
                y2={654}
                stroke={C.dim}
                strokeWidth={1.2}
                opacity={0.75 * visible}
              />
            );
          })}
        </svg>
      )}

      {/* 6. 主视觉核心：写实花纹退成的白色线描 5m 扁平图标 */}
      {(traceP > 0.005 || tileOp > 0.005) && (
        <div
          style={{
            position: 'absolute',
            left: FINAL_X,
            top: FINAL_Y,
            width: 0,
            height: 0,
            transform: `perspective(1200px) rotateX(${tileRx}deg) rotateY(${tileRy}deg) scale(${tileScale})`,
          }}
        >
          {/* 扁平线描 5m 牌 */}
          {tileOp > 0.005 && (
            <FlatTile
              code="5m"
              x={0}
              y={0}
              w={TILE_W}
              o={tileOp}
              edge={C.ivory}
              glow={0}
            />
          )}

          {/* 描边外框：穿入瞬间由纯白细线闭环勾勒，凸显“退成白色线描”质感 */}
          <svg
            width={TILE_W + 24}
            height={TILE_H + 24}
            style={{
              position: 'absolute',
              left: -(TILE_W + 24) / 2,
              top: -(TILE_H + 24) / 2,
              overflow: 'visible',
              pointerEvents: 'none',
            }}
          >
            <rect
              x={12}
              y={12}
              width={TILE_W}
              height={TILE_H}
              rx={TILE_R}
              fill="none"
              stroke={C.ivory}
              strokeWidth={2.4}
              strokeDasharray={TILE_PERIM}
              strokeDashoffset={TILE_PERIM * (1 - traceP)}
              opacity={traceP * (1 - tileOp * 0.45)}
            />
          </svg>
        </div>
      )}

      {/* 7. 线描 5m 下方克制标牌（正文 >= 24px，y = 702 远在字幕区之上） */}
      {labelOp > 0.005 && (
        <div
          style={{
            position: 'absolute',
            left: FINAL_X - 240,
            top: 686,
            width: 480,
            textAlign: 'center',
            opacity: labelOp,
            fontFamily: SANS,
            fontSize: 26,
            color: C.ivory,
            letterSpacing: '.1em',
          }}
        >
          <span style={{fontFamily: SANS, marginRight: 14}}>五万</span>
          <span style={{color: C.dim}}>内部空间</span>
        </div>
      )}

      {/* 8. 右上角浮出 HUD 第一行 0.5s（复用 kit 的 Hud，裁剪仅保留第一行，S05 起无缝展开流程条） */}
      {hudOp > 0.005 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: W,
            height: 91,
            overflow: 'hidden',
            pointerEvents: 'none',
          }}
        >
          <Hud stage={1} step={-1} o={hudOp} clock="0.5s" />
        </div>
      )}
    </>
  );
};
