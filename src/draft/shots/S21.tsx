// S21 时间给的答案（分镜 v5.1 §十 #3：圆点单色明暗闪烁，不表达输赢）
// 上：牌桌缩成一个点 → 圆点铺满（示意密度）；下：长条抖动累积 → 定格成 40k 卷标尺（真数，只放同卷两个数）
import React from 'react';
import {ph, C, Txt, Corner, Ruler, rx, ramp, win, shotDur, clamp01, lerp, MONO} from '../kit';
import {subCue, hash01} from './_g4';

const COLS = 64, ROWS = 15, GX = 22, GY = 22;
const DX0 = 960 - (COLS - 1) * GX / 2, DY0 = 170;
const DCX = 960, DCY = DY0 + (ROWS - 1) * GY / 2;
// 标尺：40k KEY4 卷，只有 3×START 与 M00
const RX0 = 520, RX1 = 1400, RY = 720, LO = 2.475, HI = 2.505;
const V_BASE = 2.50000, V_M00 = 2.48735;

export const S21: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S21');
  const tFill = 1.0;                                 // 牌桌缩成点后开始铺
  const t40k = ph('S21', '四万局');
  const tCalm = ph('S21', '正是这一次次');
  const tWin = ph('S21', '让它稳稳赢过');
  // 牌桌缩成一个点
  const shrink = ramp(t, .2, .9);
  const tableS = lerp(260, 7, shrink);
  const tableO = 1 - ramp(t, 1.1, .3);

  const dots: React.ReactNode[] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const id = r * COLS + c; const x = DX0 + c * GX, y = DY0 + r * GY;
    const d = Math.hypot((x - DCX) / 1.0, (y - DCY) * 2.2);
    const born = tFill + d / 260 + hash01(id) * .5;   // 由中心向外扩散出现
    if (t < born) continue;
    // 每个点出现时闪一下，之后按各自节奏偶尔明暗闪烁（单色，只表达“一局结束”）
    const per = 1.6 + hash01(id + 7777) * 2.4, ph = hash01(id + 31337) * per;
    const since = t - born;
    const k = since < .35 ? 1 - since / .35 : 0;
    const cyc = ((since + ph) % per) / per;
    const flick = cyc < .08 ? 1 - cyc / .08 : 0;
    const lvl = .16 + .18 * hash01(id + 99) + .55 * Math.max(k, flick * (1 - ramp(t, tWin, 1.2) * .6));
    dots.push(<div key={id} style={{position: 'absolute', left: x - 3.5, top: y - 3.5, width: 7, height: 7, borderRadius: 7,
      background: C.ivory, opacity: clamp01(lvl)}} />);
  }

  // 底部长条：随圆点增加慢慢累积，末端抖动衰减，最后停在 M00 的位置（示意过程；不显示中间读数）
  const grow = ramp(t, 2.0, 3.2);
  const settle = ramp(t, t40k, tWin - t40k);
  const amp = (1 - settle) * 70;
  const jit = amp * (Math.sin(t * 5.1) * .6 + Math.sin(t * 8.3 + 1.3) * .4);
  const xEnd = rx(V_M00, RX0, RX1, LO, HI);
  const barEnd = lerp(RX0, xEnd + jit, grow);
  const rulerO = ramp(t, t40k, .6);
  const lock = ramp(t, tWin, .5);
  const xBase = rx(V_BASE, RX0, RX1, LO, HI);

  return (
    <>
      {/* 牌桌 → 一个点 */}
      <div style={{position: 'absolute', left: DCX - tableS / 2, top: DCY - tableS / 2, width: tableS, height: tableS, opacity: tableO,
        border: `1.4px solid ${C.line}`, borderRadius: lerp(8, 7, shrink), background: shrink > .9 ? C.ivory : 'rgba(210,218,228,.04)'}}>
        {shrink < .7 && [0, 1, 2, 3].map((s) => (
          <div key={s} style={{position: 'absolute', left: '50%', top: '50%', width: tableS * .56, height: tableS * .07,
            transform: `translate(-50%,-50%) rotate(${s * 90}deg) translateY(${tableS * .38}px)`,
            background: s === 0 ? 'rgba(237,230,214,.5)' : C.grey, borderRadius: 2, opacity: 1 - shrink / .7}} />
        ))}
      </div>
      {dots}
      <Txt x={DX0 + (COLS - 1) * GX} y={DY0 + ROWS * GY + 18} size={21} align="right" color="rgba(200,205,212,.62)" o={ramp(t, 2.2, .6)}>{''}</Txt>

      {/* 累积长条 */}
      <div style={{position: 'absolute', left: RX0, top: RY - 40, width: Math.max(0, barEnd - RX0), height: 14, borderRadius: 2,
        background: `linear-gradient(90deg, rgba(210,218,228,.10), ${lock > 0 ? `rgba(63,193,176,${.25 + .35 * lock})` : 'rgba(210,218,228,.28)'})`,
        border: `1.2px solid ${lock > 0 ? C.teal : C.glassEdge}`, opacity: ramp(t, 2.0, .5)}} />
      {/* 标尺 */}
      <Ruler x0={RX0} x1={RX1} y={RY} lo={LO} hi={HI} ticks={[2.48, 2.49, 2.50]} fmt={(v) => v.toFixed(2)} o={rulerO} note="轴从 2.475 起（已截断）" />
      <Txt x={RX0} y={RY - 92} size={26} align="left" color={C.ivory} o={rulerO}>{'平均名次：越小越好  ←'}</Txt>
      {/* 3×START 基线（虚线） */}
      <div style={{position: 'absolute', left: xBase - 1, top: RY - 70, width: 0, height: 80, borderLeft: `1.6px dashed ${C.ivory}`, opacity: rulerO * .75}} />
      <Txt x={xBase + 14} y={RY - 58} size={26} align="left" color={C.ivory} o={rulerO}>
        {'起点那一版  '}<span style={{fontFamily: MONO}}>2.50000</span>
      </Txt>
      {/* M00 定格 */}
      <div style={{position: 'absolute', left: xEnd - 7, top: RY - 7, width: 14, height: 14, borderRadius: 14, background: C.teal, opacity: lock}} />
      <Txt x={xEnd} y={RY + 76} size={44} mono color={C.teal} weight={600} o={lock}>{'M00 2.48735'}</Txt>

      {/* 字卡 */}
      <Txt x={1560} y={RY - 40} size={40} mono color={C.ivory} o={ramp(t, t40k, .5)} align="left">{'40,000 局'}</Txt>
      <Txt x={1560} y={RY + 14} size={30} mono color={C.ivory} o={ramp(t, tWin + .5, .5)} align="left">{'p = 0.0063'}</Txt>

      <Corner text="每桌都是一个新版 AI，对上三个最初版的 AI" o={rulerO * win(t, 0, D + 1)} />
    </>
  );
};
