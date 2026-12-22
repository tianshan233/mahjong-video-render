import React from 'react';
import {ALL34, clamp01, IvoryTile, HAND14, Hud, Txt, lerp, ph, phEnd, ramp, shotDur, win} from '../kit';
import {Canvas, DoubleTag, HandRow, ROW0_Y, breath, east, xOf} from './_stage';

const slots = HAND14.map(c => ALL34.indexOf(c));
export const S05: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S05');
  const axis = ph('S05','三十四种牌'), grid = ph('S05','摆出一排');
  const fly = ph('S05','你手里有哪张牌'), end = phEnd('S05','亮起来');
  // 提牌比原来的起飞早 4 帧，落点仍对齐旁白。用时间单独控制交接，避免重复缓动。
  const elapsed = slots.map((_,i) => t - fly - i*(end-fly-.54)/(slots.length-1));
  const values = ALL34.map((_,i) => slots.reduce((v,j,k) => v + (j===i ? ramp(elapsed[k],.39,.15) : 0),0));
  const labels = win(t,axis-.4,end+.68,.4,.6);
  return <>
    <Hud stage={1} step={0} o={win(t, 0, D + 1, 0.4, 0.4)} />
    <Canvas><HandRow values={values} reveal={34*ramp(t,grid,phEnd('S05','三十四个格子')-grid)} light={breath(D-t)}/></Canvas>
    {ALL34.map((code,i) => <IvoryTile key={code} code={code} x={xOf(i)} y={476} w={40} indexTile o={labels*ramp(t,axis+i*.047,.3)}/>)}
    {['万','筒','索','字牌'].map((s,i) => <Txt key={s} x={(xOf(i*9)+xOf(Math.min(33,i*9+8)))/2} y={548} size={32} o={labels*.95}>{s}</Txt>)}
    <Txt x={960} y={680} size={48} o={win(t,grid,fly+.15)}>每种牌占一个格子</Txt>
    {HAND14.map((code,k) => {
      const dt = elapsed[k], lift = ramp(dt,-4/30,4/30);
      const u = clamp01(dt/.54);
      const drop = u*u*(3-2*u);
      const drift = drop + .6*drop*(1-drop);
      return <IvoryTile key={k} code={code} x={lerp(960+(k-6.5)*102,xOf(slots[k]),drift)} y={lerp(222-12*lift,ROW0_Y,drop)}
        w={lerp(94+2*lift,34,drop)} o={ramp(t+.55,k*.035,.45)*(1-ramp(dt,.39,.15))}/>;
    })}
    <Txt x={960} y={680} size={42} o={win(t,fly+.45,end+.55)}>有几张，就填几</Txt>
      <DoubleTag o={ramp(values[east],1.7,.3)}/>
  </>;
};
