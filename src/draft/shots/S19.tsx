// S19 落子：从抽象退回写实牌桌（反向穿越），東 打进牌河
import React from 'react';
import {Seq} from './_real';
import {C, FlatTile, Txt, ramp, win, shotDur, clamp01} from '../kit';
export const S19: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S19');
  const k = clamp01(t / .9); const ks = k < .45 ? k : k < .52 ? .45 : k; // 节拍处掐断 2 帧（与 S04 对称）
  const sz = 2600 * (1 - ks) + 60;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: win(t, -1, D, .3, .3)}}>
      <div style={{opacity: ramp(t, .55, .4)}}><Seq dir="draft_real/S19" prefix="REAL_S19_" t={t} n={183} /></div>
      <div style={{opacity: 1 - ramp(t, .55, .35)}}><FlatTile code="5m" x={960} y={540} w={sz} edge={C.ivory} /></div>
      <Txt x={1824} y={80} size={22} mono color={C.hud} align="right" o={win(t, 0, .9, .1, .3)}>{'0.5s'}</Txt>
    </div>
  );
};
