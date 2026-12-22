import React from 'react';
import {ALL34, C, IvoryTile, Hud, Pill, clamp01, lerp, ph, phEnd, ramp, shotDur, win} from '../kit';
import {Canvas, Result, Table, TableTitle, WindowFrame, breath, east, xOf} from './_stage';

const run = ALL34.indexOf('3s');
// 一个步长前半格停顿、后半格移动。以整列为中心，首尾钳在表内。
const step = (v: number) => Math.floor(v) + ramp(v%1,.46,.54);
export const S07: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S07');
  const show = ph('S07','一个小窗'), start = ph('S07','从左往右');
  const pair = ph('S07','对子'), resume = ph('S07','但小窗扫过去时');
  const move = pair-(east-run)*.12;
  const runO = win(t,ph('S07','搭子')-1.35,move,.25,.18);
  const pairO = win(t,pair-.18,resume+.4,.2,.25);
  const i = step(Math.min(run,Math.max(0,(t-start)/.12))
    + (east-run)*clamp01((t-move)/(pair-move)) + 6*clamp01((t-resume)/.72));
  const center = Math.min(32,Math.max(1,i));
  const x=lerp(xOf(Math.floor(center)),xOf(Math.ceil(center)),center%1);
  const pulse = Math.sin(Math.PI*clamp01((t-ph('S07','挨在一起'))/(phEnd('S07','特别的意义')-ph('S07','挨在一起'))));
  const tiles = win(t,start-.6,resume+1.4);
  return <>
    <Hud stage={1} step={2} o={win(t, 0, D + 1, 0.4, 0.4)} />
    <TableTitle o={1-ramp(t,show-.5,.38)} total={1-ramp(t,show-.5,.38)}/>
    <Canvas>
      <Table/>
      <Result until={i+ramp(t,start,.12)} pulse={pulse}/>
      <WindowFrame x={x} o={ramp(t,show,.35)} light={breath(D-t)}/>
    </Canvas>
    {ALL34.map((c,j) => <IvoryTile key={c} code={c} x={xOf(j)} y={702} w={40} indexTile o={(1-Math.max(runO,pairO))*tiles*(.32+.68*clamp01(2-Math.abs(j-center)))}/>)}
    {[run,east].map(j => [0,1].map(k => <IvoryTile key={`${j}-${k}`} code={ALL34[j===east?j:j+k]}
      x={xOf(j)+(k-.5)*88} y={730} w={78} o={j===east?pairO:runO}/>))}
    <Pill x={xOf(run)} y={196} color={C.ivory} size={30} o={runO}>搭子：3 和 4，再来个 2 或 5 就能连成一串</Pill>
    <Pill x={xOf(east)} y={196} color={C.ivory} size={30} o={pairO}>对子：两张一模一样的牌</Pill>
  </>;
};
