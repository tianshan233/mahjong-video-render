import React from 'react';
import {ALL34, C, HAND14, MONO, Pill, Txt, clamp01, lerp} from '../kit';

export const STEP = 46, TOTAL_COLS = 37, X0 = (1920 - TOTAL_COLS * STEP) / 2;
export const colOf = (i: number) => i + Math.floor(i / 9);
export const xOf = (i: number) => X0 + (colOf(i) + .5) * STEP;
export const ROW0_Y = 394, TOP = ROW0_Y - 24, BOTTOM = TOP + 260, FIRST = 290;
export const counts = ALL34.map(c => HAND14.filter(h => h === c).length);
export const east = ALL34.indexOf('E');
export const breath = (t: number) => .5 + .5 * Math.cos(3 * t);
export const Canvas: React.FC<React.PropsWithChildren> = ({children}) => (
  <svg width={1920} height={840} style={{position: 'absolute', inset: 0}}>{children}</svg>
);

export const HandRow: React.FC<{values?: number[]; reveal?: number; digits?: number; light?: number}> =
({values = counts, reveal = 34, digits = 1, light = 1}) => <>
  {values.map((n, i) => <g key={i} opacity={clamp01(reveal - i)}>
    <rect x={xOf(i)-20} y={TOP} width={40} height={48} rx={5} fill={C.glass} stroke={C.glassEdge} strokeWidth={2}/>
    <rect x={xOf(i)-20} y={TOP} width={40} height={48} rx={5} fill={C.ivory} opacity={n * .47 * (i === east ? .85 + .15 * light : 1)}/>
    {n >= 1 && <text opacity={digits} x={xOf(i)} y={ROW0_Y+9} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={26} fill={C.bg}>{Math.floor(n)}</text>}
  </g>)}
</>;
export const DoubleTag = ({o = 1}) => <Pill x={xOf(east)} y={TOP-58} color={C.ivory} size={26} o={o}>东风×2</Pill>;

// 数字表只示意行密度，不把未提供的牌河、局况画成实测值。
export const Table = ({density = 1, digits = 1, light = 1}) => <>
  <HandRow digits={digits} light={light}/>
  <defs><pattern id="matrix" width={46} height={8} x={X0} y={TOP+52} patternUnits="userSpaceOnUse">
    <rect x={3} width={40} height={6} rx={1} fill={C.glass} stroke={C.glassEdge} strokeWidth={1}/>
  </pattern></defs>
  {[0, 9, 18, 27].map(i => <rect key={i} x={xOf(i)-23} y={TOP+52} width={(i===27?7:9)*STEP} height={208*density} fill="url(#matrix)"/>)}
</>;
export const TableTitle = ({o = 1, total = 1, light = 1}) => <>
  <Txt x={X0} y={TOP-69} align="left" size={36} o={o}>1012 行 × 34 列</Txt>
  <Txt x={1920-X0} y={TOP-73} align="right" size={76} mono weight={600} o={total*(.89+.11*light)}>34,408</Txt>
</>;

// 每次只看同花色相邻列。字牌只能靠同一格的计数形成对子。
const response = counts.map((n,i) => {
  if (n >= 2) return 1;
  if (!n) return .13;
  const adjacent = [i-1,i+1].some(j => i < 27 && Math.floor(j/9) === Math.floor(i/9) && counts[j]);
  return adjacent ? .81 : .38;
});
export const Result = ({until = 34, y = FIRST, h = 44, pulse = 0}) => <>
  {response.map((v,i) => <rect key={i} x={xOf(i)-20} y={y-h/2} width={40} height={h} rx={4}
    fill={C.ivory} fillOpacity={v > .7 ? v*(.84+.16*pulse) : v} stroke={C.glassEdge} strokeWidth={2} opacity={clamp01(until-i)}/>)}
</>;
export const WindowFrame = ({x, top = TOP, bottom = BOTTOM, o = 1, light = 1}: {x:number; top?:number; bottom?:number; o?:number; light?:number}) => (
  <g opacity={o}>
    <rect x={x-69} y={top-6} width={138} height={bottom-top+12} rx={8} fill={C.ivory} fillOpacity={.08} stroke="white" strokeWidth={4+light}/>
    <path d={`M${x-26} ${top-7}h52`} stroke="white" strokeWidth={8}/>
  </g>
);
export const ZOOM = .46, BASE = 552, PITCH = 21, CAP = BASE - 39*PITCH*ZOOM;
export const screenX = (x: number, scale = ZOOM) => 960 + (x-960)*scale;
// 同一条路径复用 39 次；四组之间仍留出一列。
const strip = ALL34.map((_,i) => `M${xOf(i)-20} -8h40v16h-40Z`).join('');
export const Tower = ({zoom = 1, level = 40, cap = 1, light = 1, fade = 1, sink = 0}) => {
  const scale = lerp(1,ZOOM,zoom), pitch = lerp(64,PITCH,zoom);
  return <g transform={`translate(960 ${lerp(FIRST,BASE,zoom)+sink}) scale(${scale}) translate(-960 0)`} opacity={fade}>
    <g transform={`translate(0 ${-FIRST})`}><Table digits={clamp01((scale-.93)/.07)} light={1}/></g>
    <Result y={0} h={lerp(44,16,zoom)}/>
    {Array.from({length:Math.ceil(level)-1},(_,i) => {
      const k=i+2, progress=clamp01(level-k+1);
      const end=progress*TOTAL_COLS*STEP;
      return <g key={k} transform={`translate(0 ${-(k-1)*pitch})`}>
        {progress<1 && <clipPath id="scan-strip"><rect x={X0} y={-9} width={end} height={18}/></clipPath>}
        <path d={strip} clipPath={progress<1?'url(#scan-strip)':undefined} fill={C.ivory}
          opacity={k===40 ? lerp(.37,.87+.13*light,cap) : .26+.13*(k%4===0?1:.4)}/>
      </g>;
    })}
  </g>;
};
export const Counter = ({level = 40, y = 231, o = 1}) => <Txt x={1480} y={y} align="left" size={38} o={o}>层 {Math.floor(level)} / 40</Txt>;
