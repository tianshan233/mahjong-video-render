// S24 一句话：纯黑，两行暖象牙，字高 56，第二行晚 1.2s；无旁白
import React from 'react';
import {C, Txt, ramp, shotDur} from '../kit';

export const S24: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S24');
  const a = .8, b = a + 1.2;
  const out = 1 - ramp(t, D - 1.0, .9);
  // 字从略低处浮上 8px，极克制
  const l1 = ramp(t, a, 1.0), l2 = ramp(t, b, 1.0);
  return (
    <>
      <div style={{position: 'absolute', inset: 0, background: '#000', opacity: ramp(t, 0, .6)}} />
      <Txt x={960} y={470 + 8 * (1 - l1)} size={56} color={C.ivory} o={l1 * out} ls=".12em">真正的棋手，从不指望大雾散去。</Txt>
      <Txt x={960} y={570 + 8 * (1 - l2)} size={56} color={C.ivory} o={l2 * out} ls=".12em">在看不见的地方，算清代价，然后落子。</Txt>
    </>
  );
};
