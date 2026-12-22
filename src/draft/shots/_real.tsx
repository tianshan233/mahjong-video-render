// 写实镜头：播放 Blender 渲染的 PNG 序列（30fps），帧号 = round(t*30)，超出则停在最后一帧
import React from 'react';
import {Img, staticFile} from 'remotion';
export const Seq: React.FC<{dir: string; prefix: string; t: number; n: number; pad?: number; style?: React.CSSProperties; offset?: number}> =
  ({dir, prefix, t, n, pad = 4, style, offset = 0}) => {
    const raw = Math.round(t * 30) + offset; const f = Math.max(0, Math.min(n - 1, raw));
    // v4：序列放完后停在末帧，用极缓推镜（最多 +1.2%，3s 内）避免死帧
    const over = Math.max(0, raw - (n - 1)) / 30; const k = 1 + .012 * Math.min(1, over / 3) * (over > 0 ? 1 : 0);
    return <Img src={staticFile(`${dir}/${prefix}${String(f).padStart(pad, '0')}.jpg`)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', ...style, transform: `${style?.transform ?? ''} scale(${k})`, transformOrigin: '50% 50%'}} />;
  };
