// g4 组（S18 S21 S22 S24 S25）共用小工具：不改 kit.tsx
import {subCueU} from '../kit';

/** 第 k 句里子串 sub 开始念/打出的时刻（相对本镜，秒）：按字幕同款“非空白字数 × 每字时长”估算，跟着时间轴走，不写死秒数 */
export const subCue = (id: string, k: number, sub: string, dt = 0) => subCueU(id, k, sub, dt);

/** 确定性伪随机（整数哈希 → [0,1)），用来给圆点定相位；不依赖 Math.random */
export const hash01 = (n: number) => {
  let x = (n | 0) * 374761393 + 668265263;
  x = (x ^ (x >>> 13)) * 1274126177;
  x = x ^ (x >>> 16);
  return ((x >>> 0) % 100000) / 100000;
};
