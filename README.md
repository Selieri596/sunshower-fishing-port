# 太阳雨中的小渔港堤岸 · 双版本对照

同一道「太阳雨中的小渔港堤岸」题目，两个各自独立完成的 Three.js 三渲二微缩渔港。
两版都能在浏览器里直接拖拽、旋转、缩放，探索整座 \(24\times24\) 的底座：
L 形码头、四艘渔船、半拉卷帘门的渔协仓库、落地玻璃候船室、山坡民家、红白灯塔、
切开的底座海床、太阳雨、云影、风、彩虹、灯塔光束、港猫、海鸥与出港渔船。

**两版共用同一个 GitHub 仓库、同一个 GitHub Pages 站点，用子目录名与页面标题加后缀区分：**
`fishing_port_claude`（Claude 版）与 `fishing_port_deepseek`（DeepSeek 版）。

## 在线访问

| 入口 | 地址 | 说明 |
|---|---|---|
| **对照首页** | <https://selieri596.github.io/sunshower-fishing-port/> | 带两张预览图的入口页，任选一版进入；也可直接双击仓库根目录 `index.html` 在本地打开 |
| **Claude 版** | <https://selieri596.github.io/sunshower-fishing-port/fishing_port_claude/> | `fishing_port_claude/` 目录，Three.js r187 |
| **DeepSeek 版** | <https://selieri596.github.io/sunshower-fishing-port/fishing_port_deepseek/> | `fishing_port_deepseek/` 目录，Three.js r160 |
| **GitHub 仓库** | <https://github.com/Selieri596/sunshower-fishing-port> | 公开仓库，`main` 分支 |

> 站点由 GitHub Pages 从 `main` 分支根目录发布，已强制 HTTPS。
> 旧的根链接现在是对照首页，不再直接进入 DeepSeek 版；DeepSeek 版的新地址见上表。

## 两版速览

| | Claude 版 | DeepSeek 版 |
|---|---|---|
| 目录 | [`fishing_port_claude/`](fishing_port_claude/) | [`fishing_port_deepseek/`](fishing_port_deepseek/) |
| 在线链接 | <https://selieri596.github.io/sunshower-fishing-port/fishing_port_claude/> | <https://selieri596.github.io/sunshower-fishing-port/fishing_port_deepseek/> |
| 画面气质 | 清透的淡蓝绿水彩感、浅色三渲二、细墨线与泛黄窗灯 | 青白高调粉彩、深青细描边、奶油金点光、色块化倒影 |
| Three.js | r187（`js/app.bundle.js` 内联，`vendor/three/` 源码副本） | r160（`js/app.js` 内联，`vendor/three/` 源码副本） |
| 源码 | `js/` 原生 ES Modules，入口 `js/main.js`，esbuild 打包成 `js/app.bundle.js` | `src/` 原生 ES Modules，入口 `src/main.js`，esbuild 打包成 `js/app.js` |
| 内置导览 | 约 62.5 秒的一分钟镜头组 | 63 秒、13 个镜头 |
| 导出接口 | `window.videoExport`（`runs: ['tour']`，`begin/frame/end`，支持 3 / 60 fps） | 同左，同样的 `videoExport` 接口 |
| 本地打开 | 双击 `fishing_port_claude/index.html` | 双击 `fishing_port_deepseek/index.html` |
| 可选服务 | 目录内 `node tools/serve.mjs` 或双击 `preview.cmd` | 目录内 `node tools/serve.mjs` |
| 详细说明 | [`fishing_port_claude/README.md`](fishing_port_claude/README.md) | [`fishing_port_deepseek/README.md`](fishing_port_deepseek/README.md) |

> **更新（仅 DeepSeek 版，Claude 版未改动）**：DeepSeek 版加入了**静态网格批处理**
> （3329 个静态网格合并为 108 个批次，总 draw calls 约 11100 → 3650）与**自动自适应画质**
> （无切换 UI；2560×1440 下描边/合成保持 2560×1440，内部渲染与倒影按帧率自动缩放/节流）。
> 在双显卡笔记本上请把浏览器设为使用独立显卡——实测 RTX 4060 约 36 fps（内部 1920×1080），
> Intel UHD 核显则约 12 fps。具体数据与设置方法见
> [`fishing_port_deepseek/README.md`](fishing_port_deepseek/README.md) 的「2560×1440 与显卡选择」。

### 预览

| Claude 版 | DeepSeek 版 |
|---|---|
| [![Claude 版预览](fishing_port_claude/preview.jpg)](https://selieri596.github.io/sunshower-fishing-port/fishing_port_claude/) | [![DeepSeek 版预览](fishing_port_deepseek/preview_hero.jpg)](https://selieri596.github.io/sunshower-fishing-port/fishing_port_deepseek/) |

## 进入后的操作（两版一致）

- **鼠标左键拖拽 / 单指拖拽**：旋转视角
- **鼠标右键拖拽 / 双指拖动**：平移视角
- **滚轮 / 双指捏合**：缩放
- 页面没有可见的 UI 按钮或面板；招牌、黑板、时刻表、铜牌等文字都是场景里的贴图细节。
- 触屏也支持；桌面 Chrome / Edge 体验最佳，需要 WebGL2。

两版都是**纯静态、可离线**的作品：直接双击各自目录的 `index.html` 即可运行；
不发任何外部图片、字体或音频请求，所有模型、贴图、文字、动画均由代码现场生成。

## 仓库结构

```
.
├── index.html                     # 双版本对照入口页（GitHub Pages 根页面）
├── README.md                      # 本文件
├── fishing_port_claude/           # Claude 版：可独立运行的完整作品
│   ├── index.html                 #   入口：加载 ./js/app.bundle.js
│   ├── README.md                  #   Claude 版说明与构建方法
│   ├── preview.jpg                #   全景预览
│   ├── js/                        #   app.bundle.js + 场景源码（main/core/world/boats/…）
│   ├── vendor/three/              #   Three.js r187 本地副本 + LICENSE
│   ├── tools/serve.mjs            #   可选本地静态服务器
│   └── preview.cmd                #   可选：启动服务器并打开页面（Windows）
├── fishing_port_deepseek/         # DeepSeek 版：可独立运行的完整作品
│   ├── index.html                 #   入口：加载 ./js/app.js
│   ├── README.md                  #   DeepSeek 版说明与构建方法
│   ├── preview.jpg                #   16 格验收预览图
│   ├── preview_hero.jpg           #   全屏预览（对照首页使用）
│   ├── js/app.js                  #   打包后的单文件作品
│   ├── src/                       #   可维护源码（22 个 ES Modules，含 optimize.js 静态批处理）
│   ├── vendor/three/              #   Three.js r160 本地副本 + LICENSE
│   └── tools/                     #   build.mjs / serve.mjs
├── .gitignore / .gitleaks.toml    # 发布防护：凭据隔离与密钥扫描
├── .githooks/                     # 提交前密钥扫描钩子
├── AGENTS.md / .env.example       # 发布守则与占位模板
└── scratch/                       # 本地过程与验收文件（.gitignore 已忽略，不在仓库中）
```

> 本仓库只上传两个可运行的成品、对应源码/依赖与说明文档。
> 两个版本各自的 `scratch/` 验收文件、以及原始题面文档均未纳入仓库；
> 根目录仍有本地 `scratch/` 供维护者使用，克隆仓库不会包含它。

## 本地运行 / 重新构建

两版都可直接双击各自的 `index.html`（`file://`）运行；需要本地服务器时：

```bash
# Claude 版
cd fishing_port_claude
node tools/serve.mjs          # 或 Windows 下双击 preview.cmd
# → http://127.0.0.1:8787/index.html

# DeepSeek 版
cd fishing_port_deepseek
node tools/serve.mjs          # → http://127.0.0.1:8787/index.html
```

改源码后重新打包：

```bash
# Claude 版（在 fishing_port_claude/ 内）
npx esbuild js/main.js --bundle --format=iife --target=es2020 --outfile=js/app.bundle.js \
  --alias:three=./vendor/three/three.module.js \
  --alias:three/addons/controls/OrbitControls.js=./vendor/three/addons/controls/OrbitControls.js

# DeepSeek 版（在 fishing_port_deepseek/ 内）
npm install --no-save esbuild
node tools/build.mjs          # → js/app.js
```

## 视频导出接口（两版同名接口）

```js
window.videoExport.runs                          // ['tour']
await window.videoExport.begin('tour', { fps })  // 返回 { frames }
await window.videoExport.frame(i)                // i 从 0 开始，画面只由 i / fps 决定
window.videoExport.end()                         // 恢复交互与相机
```

两版都按内部时间驱动镜头，支持 3 fps 预览与 60 fps 离线逐帧导出；具体帧数、时长与细节以各自
`README.md` 为准（Claude 版 62.5 秒，DeepSeek 版 63 秒）。

## 说明与致谢

- 两个版本是**独立实现**：分别来自 Claude 与 DeepSeek 两个模型对同一道题目的作答；
  代码、材质、构图与导览均为各自独立编写，没有互相复制场景代码。
- 两版都使用 [Three.js](https://threejs.org/)（MIT License）；各自的
  `vendor/three/` 内附有原始 `LICENSE` 文件。
- 场景中的地名、船名、招牌、海报与人物化小动物（港猫、海鸥）均为虚构；无真实人物或商业标识。
- 发布前经过本机密钥扫描（gitleaks）与人工关键词检查，不包含密钥、本机绝对路径或个人信息。
