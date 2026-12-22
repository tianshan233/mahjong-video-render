// S25 标题：MahjongCopilot-NG 居中字高 80，下方 ZC211 · M00 字高 28、50% 灰；停留后淡出到黑
import React from 'react';
import {C, Txt, ramp, shotDur} from '../kit';

export const S25: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S25');
  const inT = ramp(t, .3, 1.0), inS = ramp(t, .9, .8);
  const out = 1 - ramp(t, D - 1.4, 1.2);
  const lineW = 420 * ramp(t, .6, 1.2);
  return (
    <>
      <div style={{position: 'absolute', inset: 0, background: '#000'}} />
      <Txt x={960} y={500} size={80} mono color={C.ivory} o={inT * out} ls=".04em">MahjongCopilot-NG</Txt>
      <div style={{position: 'absolute', left: 960 - lineW / 2, top: 566, width: lineW, height: 1.2, background: C.line, opacity: .6 * out}} />
      <Txt x={960} y={610} size={28} mono color="rgba(237,230,214,.5)" o={inS * out}>ZC211 · M00</Txt>
    </>
  );
};
