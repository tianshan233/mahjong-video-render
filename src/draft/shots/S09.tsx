import React from 'react';
import {C, Hud, Pill, REAL, Txt, clamp01, lerp, ph, ramp, shotDur, win} from '../kit';
import {CAP, Canvas, Counter, STEP, Tower, X0, ZOOM, breath, screenX, xOf} from './_stage';

const L: string[] = REAL.action_labels_46;
const MASK: boolean[] = REAL.mask_46;
const Q: number[] = REAL.q_m00_46;
const hOf = (q: number) => lerp(70, 330, clamp01((q + 2.2) / 2.0));
const masked = L.map((_, i) => i).filter((i) => !MASK[i]);
const base = 633, below = 717;
// 先恢复原来的 37 槽，再将 34 + 3 + 9 作为同一个坐标系缩放。
const slot = (1920-2*X0)/51;
const target = (i:number) => X0 + slot*(i<34 ? (xOf(i)-X0)/STEP : i+4.5+Number(i>=37));
const groups = [['打牌 × 34',0,33],['红五 × 3',34,36],['立直、吃、碰等 × 9',37,45]] as const;
export const S09: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S09');
  const start=ph('S09','最顶上一层'), wide=ph('S09','会给出'), score=ph('S09','四十六个分数');
  const expand=ramp(t,start,wide-start), fit=ramp(t,wide,score-wide);
  const tMask = ph('S09', '规则不允许的') - .2;
  const fallen=Math.min(masked.length,Math.max(0,Math.floor((t-tMask)/.12)));
  const settle=tMask+masked.length*.12;
  const emphasis=ph('S09','只剩十四个');
  const focus=t<ph('S09','要不要立直') ? 0 : t<ph('S09','或者吃') ? 1 : 2;
  return <>
    <Hud stage={1} step={4} o={win(t, 0, D + 1, 0.4, 0.4)} />
    <Canvas>
      <Tower fade={1-expand} sink={70*expand}/>
      <path d={`M${X0} ${base+2}H${1920-X0}`} stroke={C.line} strokeWidth={2} opacity={fit}/>
      {L.map((c,i) => {
        const x=i<34 ? lerp(lerp(screenX(xOf(i)),xOf(i),expand),target(i),fit) : target(i);
        const rise=ramp(t,score+i*.016,.55);
        const fall=MASK[i]?0:clamp01((t-tMask-masked.indexOf(i)*.12)/.12);
        const width=lerp(lerp(40*ZOOM,40,expand),24,fit);
        const h=lerp(lerp(lerp(16*ZOOM,26,expand),hOf(Q[i]),rise),5,fall);
        const y=lerp(lerp(CAP+8*ZOOM,base,expand),below,fall**2);
        const legal=MASK[i] && t>=tMask;
        const color=fall>0 ? C.red : legal ? C.teal : C.ivory;
        const group=i<37 ? 0 : i===37 ? 1 : 2;
        const highlight=group===focus ? win(t,ph('S09','打哪张牌'),tMask) : 0;
        const alpha=legal ? (c==='E' ?.82+.18*breath(t-emphasis):.55) : .23+.38*highlight;
        return <rect key={c} x={x-width/2} y={y-h} width={width} height={h} rx={3*expand}
          opacity={i<34 ? ramp(expand,0,.05) : ramp(fit,.93,.07)} fill={color} fillOpacity={fall>0?.85:lerp(1,alpha,rise)} stroke={color} strokeWidth={2*rise}/>;
      })}
    </Canvas>
    <Counter o={1-expand}/>
    <Txt x={960} y={204} size={74} mono o={ramp(t,score,.4)}>{L.length-fallen}</Txt>
    <Txt x={960} y={270} size={30} o={ramp(t,score,.4)}>{t<settle?'种打法':'种打法可以选'}</Txt>
    {groups.map(([name,a,b]) => <Pill key={a} x={(target(a)+target(b))/2} y={base+49} color={C.ivory} size={24} o={win(t,score,tMask,.45,.22)}>{name}</Pill>)}
    <Txt x={X0} y={786} align="left" size={28} o={ramp(t,tMask,.4)}><span style={{color:C.red}}>红线</span>：这一步不能走，记为 −10,000 分</Txt>
    <Txt x={1920-X0} y={786} size={22} align="right" o={.72*ramp(t,score,.4)}>AI 给每种打法打的分，柱子越高，分越高</Txt>
    {['E','5m'].map((c,j) => <Pill key={c} x={target(L.indexOf(c))} y={base+40} color={C.ivory} size={26}
      o={ramp(t,settle+.25+j*.32,.42)}>{j===0?'打东风':'打五万'}</Pill>)}
  </>;
};
