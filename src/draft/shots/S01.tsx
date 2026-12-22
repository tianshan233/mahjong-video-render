// S01 杀机：ACT1 Cycles 渲染（立直棒被放进凹槽 → 拉到手牌，5m/東 交替抬起后同时停住）
import React from 'react';
import {Seq} from './_real';
import {win, shotDur} from '../kit';
export const S01: React.FC<{t: number; frame: number}> = ({t}) => (
  <div style={{position: 'absolute', inset: 0, opacity: win(t, -1, shotDur('S01'), .6, .25)}}>
    <Seq dir="draft_act1" prefix="ACT1_" t={t} n={360} />
  </div>
);
