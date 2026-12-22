# 渲染说明（给帮忙渲染的 Agent）

《一个麻将模型的诞生》草稿片，Remotion 4.0.242。请严格按下面做，不要升级依赖、不要改源码。

## 1. 准备
- Node 20+（作者本机 v24.18.0）、Git、有 GPU 的 Windows 更稳（`--gl=angle`）。Linux 请把命令里 `--gl=angle` 换成 `--gl=swangle` 或 `egl`，并告诉我们。
- 字体（缺了会走样）：`Source Han Sans CN`、`Noto Sans SC`（或微软雅黑兜底），等宽字体 `JetBrains Mono` 或 `Consolas`。
- 素材：从本仓库 Release `assets-v1` 下载 `public_assets.zip`，核对 `SHA256SUMS.txt`，解压到仓库根目录，得到 `public/`。
- `npm ci`

## 2. 试渲（30 秒，先做这个）
```
npx remotion render src/index.ts DraftA out/test30_DraftA.mp4 --frames=0-899 --codec=h264 --crf=16 --pixel-format=yuv420p --audio-codec=aac --audio-bitrate=320k --gl=angle --concurrency=50%
```

## 3. 全片（等我们通知再做）
```
npx remotion render src/index.ts DraftA out/DraftA_full.mp4 --codec=h264 --crf=16 --pixel-format=yuv420p --audio-codec=aac --audio-bitrate=320k --gl=angle
```

## 4. 自检后回传
- `ffprobe out/xxx.mp4` 应为 1920x1080、30 fps、试渲 900 帧（30.0 秒）、带音轨。
- 截第 0、300、600、899 帧的 PNG：`ffmpeg -i out/test30_DraftA.mp4 -vf "select='eq(n\,0)+eq(n\,300)+eq(n\,600)+eq(n\,899)'" -vsync 0 out/f_%d.png`
- 把 mp4、4 张 PNG、渲染日志和 `sha256sum` 结果上传到本仓库新 Release（标签 `render-test30-你的名字`），或直接发给我们。
- 有报错、缺字体、黑帧，请原样贴出日志，不要自己改代码绕过。
