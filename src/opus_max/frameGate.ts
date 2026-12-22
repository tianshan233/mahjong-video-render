// 帧同步闸门：保证 Remotion 截图前，R3F 子树已对“当前帧”完成 composer.render
import {continueRender, delayRender} from 'remotion';

let lastRendered = -1;
let pending: {frame: number; handle: number} | null = null;

export function requestFrameGate(frame: number) {
  if (lastRendered === frame) return;
  if (pending) {
    continueRender(pending.handle);
    pending = null;
  }
  pending = {frame, handle: delayRender('OpusMax composer frame ' + frame, {timeoutInMilliseconds: 60000})};
}

export function markFrameRendered(frame: number) {
  lastRendered = frame;
  if (pending && pending.frame <= frame) {
    const h = pending.handle;
    pending = null;
    // 等 GPU 提交后再放行截图
    requestAnimationFrame(() => continueRender(h));
  }
}
