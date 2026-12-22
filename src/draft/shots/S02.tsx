// S02 生死两难：左右分屏，同一张桌子的两个平行世界（Blender 两路渲染，合成层缩放拼接 + 标注）
// 牌的屏幕坐标来自 Blender 投影（rt_draft/pts/S02*/screen_pts.json）
import React from 'react';
import {Seq} from './_real';
import {ph, C, Txt, Pill, ramp, win, cue, shotDur, at} from '../kit';
const SC = .66, HX = 978, HY = 611;
const L0 = 480 - HX * SC, T0 = 560 - HY * SC;
const P = (x: number, y: number, right = false) => ({x: (right ? 960 : 0) + L0 + x * SC, y: T0 + y * SC});
const RIVER_NEW = [1077.6, 432.3], H3S = [902.8, 611.3], H4S = [1001.0, 611.3], TOIMEN_E = [1032.4, 250.6], LONE_E = [1393.4, 611.3];

const Ring: React.FC<{x: number; y: number; r: number; color: string; o: number; pulse?: number}> = ({x, y, r, color, o, pulse = 0}) => (
  <div style={{position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', opacity: o,
    border: `3px solid ${color}`, boxShadow: `0 0 ${18 + 10 * pulse}px ${color}, inset 0 0 ${14 + 8 * pulse}px ${color}88`}} />
);
const Ghost: React.FC<{x: number; y: number; label: string; o: number}> = ({x, y, label, o}) => (
  <div style={{position: 'absolute', left: x - 22, top: y - 30, width: 44, height: 60, borderRadius: 6, opacity: o,
    border: `2px dashed ${C.teal}`, background: `${C.teal}22`, color: C.teal, fontFamily: 'monospace', fontSize: 21,
    display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 16px ${C.teal}88`}}>{label}</div>
);

export const S02: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S02'); const tR = ph('S02', '要是你打出东风');
  const split = ramp(t, .1, .7);
  const lAct = 1 - .3 * ramp(t, tR - .3, .6), rAct = .7 + .3 * ramp(t, tR - .3, .6);
  const pulse = .5 + .5 * Math.sin(t * 2 * Math.PI / 1.1);
  const imgStyle = {left: L0, top: T0, width: 1920 * SC, height: 1080 * SC};
  const n = P(RIVER_NEW[0], RIVER_NEW[1]), g1 = P(H3S[0] - 98, H3S[1] - 120), g2 = P(H4S[0] + 98, H4S[1] - 120);
  const nr = P(RIVER_NEW[0], RIVER_NEW[1], true), te = P(TOIMEN_E[0], TOIMEN_E[1], true), le = P(LONE_E[0], LONE_E[1], true);
  const lineLen = Math.hypot(te.x - nr.x, te.y - nr.y), ang = Math.atan2(te.y - nr.y, te.x - nr.x);
  const lineK = ramp(t, ph('S02', '对家自己打过'), .7);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: win(t, -1, D, .3, .4)}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 958, height: 1080, overflow: 'hidden', opacity: lAct}}>
        <Seq dir="draft_real/S02L" prefix="REAL_S02L_" t={t} n={619} style={imgStyle} />
        <Ring x={n.x} y={n.y} r={34} color={C.red} o={ramp(t, ph('S02', '可桌面上'), .6)} pulse={pulse} />
        <Ghost x={g1.x} y={g1.y} label="二索" o={ramp(t, ph('S02', '听牌'), .5) * (.75 + .25 * pulse)} />
        <Ghost x={g2.x} y={g2.y} label="五索" o={ramp(t, ph('S02', '听牌'), .5) * (.75 + .25 * pulse)} />
      </div>
      <div style={{position: 'absolute', left: 962, top: 0, width: 958, height: 1080, overflow: 'hidden', opacity: split * rAct}}>
        <Seq dir="draft_real/S02R" prefix="REAL_S02R_" t={t} n={619} offset={Math.round((11.7 - tR) * 30)} style={{...imgStyle, left: L0}} />  {/* Blender 右屏动作按 v3 的 tR=11.7 渲染，这里对齐新 tR */}
      </div>
      {/* 右：東 与对家牌河里的 東 连线 = 现物 */}
      <div style={{position: 'absolute', left: nr.x, top: nr.y, width: lineLen * lineK, height: 2.5, background: C.teal, transformOrigin: '0 50%',
        transform: `rotate(${ang}rad)`, boxShadow: `0 0 10px ${C.teal}`, opacity: rAct}} />
      <Ring x={te.x} y={te.y} r={20} color={C.teal} o={ramp(t, ph('S02', '按规则绝对安全'), .4) * rAct} />
      {/* 孤零零的 東 变灰：雀头碎掉 */}
      <div style={{position: 'absolute', left: le.x - 34, top: le.y - 46, width: 68, height: 92, borderRadius: 8, background: 'rgba(20,22,26,.6)', opacity: ramp(t, ph('S02', '唯一的一对'), .8)}} />
      <div style={{position: 'absolute', left: 959, top: 0, width: 2, height: 1080, background: 'rgba(200,205,212,.35)', opacity: split}} />
      <Pill x={480} y={110} color={C.teal} size={30} o={ramp(t, ph('S02', '听牌'), .4) * lAct}>听牌</Pill>
      <Pill x={480} y={168} color={C.red} size={21} o={win(t, ph('S02', '一张都没出现过'), tR + .2, .4, .4)}>红 = 危险</Pill>
      <Pill x={1440} y={110} color={C.teal} size={30} o={ramp(t, ph('S02', '按规则绝对安全'), .4) * rAct}>安全</Pill>
      <Txt x={480} y={820} size={30} color={C.ivory} o={split}>打五万</Txt>
      <Txt x={1440} y={820} size={30} color={C.ivory} o={split}>打东风</Txt>
    </div>
  );
};
