// S03 迷雾点题：特写停一拍 → 拉高到正俯视；到顶后静态对照：暖白=看得见，冷灰雾=看不见（v5.1 #8 删信息波）
import React from 'react';
import {Seq} from './_real';
import {ph, C, Txt, Pill, ramp, win, cue, shotDur, REAL} from '../kit';
export const S03: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S03');
  // v4：Blender 升镜（序列 0.8s→4.2s）对齐到“拉远一点看”开口前 0.2s 起升
  const rise0 = ph('S03', '拉远') - .2; const off = Math.round((.8 - rise0) * 30); const top = rise0 + 3.4 + .2;
  const fog = ramp(t, top, 1.2);
  const drift = (k: number) => 30 * Math.sin(t * .35 + k * 1.7);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: win(t, -1, D, .3, .5)}}>
      <Seq dir="draft_real/S03" prefix="REAL_S03_" t={t} n={491} offset={off} />
      {/* 看不见的区域（坐标来自 Blender 投影 rt_draft/pts/S03）：三家手牌 + 牌山 → 冷灰雾；我方手牌、牌河、宝牌指示保持清晰 */}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: fog}}>
        <defs><filter id="fog3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14" /></filter></defs>
        <g filter="url(#fog3)" fill="#2c3138">
          {/* 对家手牌 */}<rect x={680 + drift(0) * .3} y={30} width={560} height={66} rx={20} opacity={.86} />
          {/* 上家手牌 */}<rect x={462} y={225 + drift(1) * .3} width={70} height={566} rx={20} opacity={.86} />
          {/* 下家手牌 */}<rect x={1388} y={225 + drift(2) * .3} width={70} height={566} rx={20} opacity={.86} />
          {/* 牌山（对家一侧 + 下家一侧） */}<rect x={935} y={110} width={385} height={60} rx={18} opacity={.8} />
          <rect x={1300} y={150} width={70} height={500} rx={18} opacity={.8} />
        </g>
      </svg>
      <Pill x={1660} y={716} color={C.ivory} size={20} o={win(t, top + 1.0, D, .5, .4)}>暖白 = 看得见</Pill>
      <Pill x={960} y={210} color="#AEB6C0" size={20} o={win(t, top + 1.6, D, .5, .4)}>冷灰 = 看不见</Pill>
      <Txt x={960} y={520} size={110} color={C.ivory} o={win(t, ph('S03', '换作是人') + .3, ph('S03', '拉远') + .8, .3, .5) * .85}>?</Txt>
      <div style={{position: 'absolute', left: 1490, top: 778, width: 340, height: 64, borderRadius: 8, background: 'rgba(7,8,11,.72)', opacity: ramp(t, top + 1.5, .6)}} />
      <Txt x={1660} y={812} size={34} mono o={ramp(t, top + 1.5, .6)}>{`${REAL.scenario.visible_tiles_count} / ${REAL.scenario.total_tiles} 可见`}</Txt>
    </div>
  );
};
