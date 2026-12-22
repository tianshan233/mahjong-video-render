import React from 'react';
import {ALL34, C, Hud, Txt, lerp, ph, phEnd, ramp, shotDur, win} from '../kit';
import {Canvas, DoubleTag, ROW0_Y, Table, TableTitle, X0, breath, xOf} from './_stage';

export const S06: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S06');
  const rows = ['对面的人打过哪些牌','谁喊了立直，说自己差一张就能赢','打到第几轮'];
  const starts = rows.map((_,i) => ph('S06', '再加一排@'+(i+1)));
  const stack = ph('S06','一排接一排拼下去');
  const fold = ramp(t,stack,ph('S06','一切')-stack);
  const dense = ramp(t,stack,ph('S06','一千零一十二行')-stack);
  const title = ph('S06','一千零一十二行'), total = ph('S06','总共');
  return <>
    <Hud stage={1} step={1} o={win(t, 0, D + 1, 0.4, 0.4)} />
    <DoubleTag o={1-ramp(t,starts[0]-.4,.5)}/>
    <Txt x={X0} y={ROW0_Y-64} size={28} align="left" o={win(t,ph('S06','你的手牌')-.45,stack+.4)}>你的手牌</Txt>
    <Canvas>
      <Table density={dense} light={breath(t)}/>
      {rows.map((row,j) => <g key={row} opacity={1-fold}>
        {ALL34.map((c,i) => {
          const h=lerp(44,6,fold), p=ramp(t,starts[j]+i*.024,.28);
          return <rect key={c} x={xOf(i)-20} y={ROW0_Y+lerp(92+j*107,28+j*8,fold)} width={40} height={h*p}
            rx={4} stroke={C.glassEdge} strokeWidth={2} fill={C.glass} opacity={p}/>;
        })}
      </g>)}
    </Canvas>
    {rows.map((row,j) => <Txt key={row} x={X0} y={ROW0_Y+58+j*107} size={26} align="left"
      o={win(t,starts[j],stack+.18,.3,.24)}>{row}</Txt>)}
    <TableTitle o={ramp(t,title-.25,.6)} total={ramp(t,total,phEnd('S06','三万四千多个数')-total)} light={breath(D-t)}/>
  </>;
};
