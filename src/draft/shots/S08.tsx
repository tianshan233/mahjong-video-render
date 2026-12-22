import React from 'react';
import {C, Hud, Txt, clamp01, lerp, ph, phEnd, ramp, shotDur, win} from '../kit';
import {BASE, BOTTOM, Canvas, Counter, FIRST, PITCH, STEP, TOP, Tower, WindowFrame, X0, ZOOM, breath, screenX, xOf} from './_stage';

const views = [
  {k:4, label:'两张牌的关系', phrase:'两张牌的关系', col:20, half:1.5*STEP, depth:TOP+48},
  {k:16, label:'一整副手牌', phrase:'一整副手牌', col:15, half:960-X0, depth:TOP+48},
  {k:34, label:'整张牌桌的局势', phrase:'整张牌桌的局势', col:15, half:960-X0, depth:BOTTOM},
];
export const S08: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S08');
  const one=ph('S08','就是一层'), jump=ph('S08','扫出来的结果');
  const scan=ph('S08','再交给'), third=ph('S08','接着扫'), stack=ph('S08','一层叠一层');
  const full=phEnd('S08','四十层'), end=phEnd('S08','整张牌桌的局势');
  const lift=ramp(t,jump,scan-jump), zoom=ramp(t,third-.45,full-third+.45);
  const p=clamp01((t-scan)/(third-scan)), q=clamp01((t-third)/(stack-third));
  const build=clamp01((t-stack)/(full-stack));
  const level=1+p+q+37*build**2.6;
  const scale=lerp(1,ZOOM,zoom), pitch=lerp(64,PITCH,zoom);
  const source=Math.min(39,Math.floor(level));
  const y=lerp(FIRST,BASE,zoom)-(source-1)*pitch*scale;
  const half=lerp(22,8,zoom)*scale;
  const cursor=lerp(xOf(32),screenX(X0+STEP*(Math.max(1.5,Math.min(35.5,37*(level-source)))),scale),lift);
  const cap=ramp(t,end-.14,Math.min(.7,D-end));
  return <>
    <Hud stage={1} step={3} o={win(t, 0, D + 1, 0.4, 0.4)} />
    <Canvas>
      <Tower zoom={zoom} level={level} cap={cap} light={breath(D-t)}/>
      <g transform={`translate(${cursor} 0) scale(${scale} 1)`}>
        <WindowFrame x={0} top={lerp(TOP,y-half,lift)} bottom={lerp(BOTTOM,y+half,lift)} o={1-ramp(t,full-.08,.15)}/>
      </g>
    </Canvas>
    {[1,2].map(k => <Txt key={k} x={X0} y={k===1 ? FIRST-60 : 114} align="left" size={30}
      o={k===1?win(t,one,scan+.15):win(t,third-.36,stack+.1,.25,.35)}>第 {k} 层</Txt>)}
    <Counter y={lerp(766,231,ramp(zoom,.8,.2))} level={level} o={ramp(t,one,.35)}/>
    {views.map(({k,label,phrase,col,half:width,depth},j) => {
      const appear=ph('S08',phrase)-.38;
      const next=j<2 ? ph('S08',views[j+1].phrase)-.38 : end;
      const strength=ramp(t,appear,.35)*(1-.85*ramp(t,next,.35))*(1-cap);
      const apex=screenX(xOf(col)), ay=BASE-(k-1)*PITCH*ZOOM;
      const mid=j===0?apex:960, w=width*ZOOM, by=BASE+(depth-FIRST)*ZOOM;
      return <React.Fragment key={k}>
        <Canvas><g opacity={strength}>
          <path d={`M${apex-10} ${ay}H${apex+10}L${mid+w} ${by}H${mid-w}Z`} fill={C.ivory} fillOpacity={.19} stroke={C.ivory} strokeWidth={2.5}/>
          <path d={`M490 ${ay}H${apex}`} stroke={C.ivory} strokeDasharray="5 6" strokeWidth={2}/>
          <rect x={apex-10} y={ay-5} width={20} height={10} fill={C.ivory}/>
        </g></Canvas>
        <Txt x={462} y={ay} size={32} align="right" o={strength}>{label}</Txt>
      </React.Fragment>;
    })}
  </>;
};
