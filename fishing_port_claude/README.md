# 太阳雨中的小渔港堤岸 · Claude 版（`fishing_port_claude`）· Three.js 微缩场景

一个用 Three.js 制作的三渲二（卡通渲染）微缩渔港模型：正方形底座上约一半是灰白色混凝土 L 形码头，另一半是港湾水域；包含渔协仓库（半拉起卷帘门与可见室内）、候船室（落地玻璃与可见室内）、泊位里的四艘白色渔船/游钓船（驾驶舱内部完整可见）、防波堤与红白灯塔、长满绿树的山坡民家、水下剖面（海床、旧轮胎、锚链、海草、鱼群），以及太阳雨天气下的全部细微动态（阵风、薄云、雨势、彩虹、海鸥、港猫、出港渔船与航迹）。

**在线试玩：<https://selieri596.github.io/sunshower-fishing-port/fishing_port_claude/>**  
**两版对照入口：<https://selieri596.github.io/sunshower-fishing-port/>**  
**GitHub 目录：<https://github.com/Selieri596/sunshower-fishing-port/tree/main/fishing_port_claude>**

![总览](preview.jpg)

## 运行

### 方式一：直接双击（推荐）

直接双击根目录的 `index.html`，即可在浏览器中完整运行（无需服务器、无需联网、无需构建）。

`index.html` 加载的是打包后的普通脚本 `js/app.bundle.js`（内联 Three.js r187 与全部场景模块），因此 `file://` 协议下也能正常工作；所有模型、贴图均由代码在运行时生成，不依赖外部文件请求。

### 方式二：本地静态服务器

以作品目录为根启动任意本地静态服务器也可以：

```bash
python -m http.server 8787
# 或
node tools/serve.mjs
# 或双击 preview.cmd（自动启动服务器并打开浏览器）
```

然后打开 `http://127.0.0.1:8787/index.html`。

### 操作

- 鼠标左键拖拽：旋转视角
- 鼠标右键拖拽：平移
- 滚轮：缩放

页面没有任何 UI 元素；场景内的告示牌、黑板、时刻表等文字均为场景物体本身的贴图细节。

## 交互与动效

- 水面：色块化（posterized）平面反射、海浪起伏、雨滴同心涟漪、阳光粼光、岸边浪花与消波块泡沫。
- 天气：细雨/稍密缓慢起伏；雨势转弱时海面上空浮现极淡的彩虹；薄云掠过太阳时整体光线变暗，天色变暗时防波堤灯塔会亮起并旋转光束。
- 阵风：伴随海面细碎波纹推进，依次吹动山坡树冠、小旗、晾晒渔网、浮球绳串与风向袋，雨丝随之更斜。
- 生命：海鸥群盘旋滑翔，并会停在系船柱、船顶或水面；镜头靠近时停歇的海鸥扑翅飞走；港猫平时趴在倒扣舢板下避雨，雨疏时沿堤岸走动（每趟路线不同），镜头靠近会抬头看镜头，雨大前跑回避雨处；水下鱼群在镜头靠近时散开、之后重新聚拢。
- 船只：泊位里的船随波轻轻摇晃，缆绳时紧时松；最外侧泊位的白色渔船会定时解缆出港，绕过防波堤兜一圈再回到原泊位，拖出白色航迹并晃动沿途的浮标与船只。
- 细节：伞沿、船舷、灯罩与卷帘门边不时滴水；仓库、候船室与船舱内可见随雨势忽明忽暗的灯光、光柱与顶棚水面反光。

## 视频导出接口

页面暴露固定接口 `window.videoExport`：

```js
window.videoExport.runs                          // ['tour']
await window.videoExport.begin(runId, { fps })   // 回到片段起始状态，返回 { frames }（总帧数）
await window.videoExport.frame(i)                // i 从 0 起依次调用；完成时第 i 帧已完整显示
window.videoExport.end()                         // 恢复正常交互观看
```

- `tour` 为内置一分钟（62.5 秒）镜头组：远景推入 → 沿堤岸横移 → 系船柱海鸥特写 → 乐器硬箱/透明雨伞/水洼 → 舢板下港猫特写 → 阵风中的渔网/浮球/风向袋 → 驾驶舱内部特写 → 渔协仓库室内 → 候船室玻璃横移 → 底座侧壁与水下剖面 → 灯塔与消波块 → 跟随出港渔船拉高远景。
- `frame(i)` 对应作品内部时刻 `i / fps`，完全由内部时间驱动，不依赖真实时间；`begin` 会重置所有有状态的动态（猫、停歇的海鸥等），相同 `fps` 下逐帧结果可复现。支持 3 fps 预览与 60 fps 导出，时长与速度不随帧率变化；分辨率随窗口大小自适应（最高 3840×2160）。

## 目录结构

```
index.html          入口页面（加载打包后的普通脚本，可直接双击打开）
js/app.bundle.js    打包产物（Three.js + 全部场景模块，IIFE 普通脚本）
js/*.js             场景源码模块（ES Module 源码；由 js/main.js 入口打包生成 app.bundle.js）
js/main.js          启动、灯光、场景装配、交互循环、videoExport 接口
js/core.js          调色板、确定性随机、卡通材质与基础几何工具
js/tex.js           全部程序化 Canvas 贴图（混凝土、木板、瓦片、告示牌、黑板、时刻表…）
js/world.js         底座、码头与岸壁、台阶/滑道、防波堤、灯塔、山坡民家、海床与水下遗物
js/props.js         系船柱/缆绳、灯柱/电线、鱼箱、晾网架、浮球串、绞盘吊杆、雨伞、舢板、地面标线等
js/buildings.js     渔协仓库与候船室（含室内陈设、光柱、水面反光）
js/boats.js         四艘船的船体、驾驶舱与完整舱内陈设、系泊缆绳
js/water.js         天空、港湾水面反射着色器、水体剖面、水洼、雨丝、彩虹、薄雾、海草
js/life.js          鱼群、海鸥、港猫、浮标、出港渔船与航迹、滴水、远处防波堤与远船
js/wind.js, sim.js  阵风模型、天气曲线（雨势/云量）与逐帧动态调度
js/tour.js          tour 镜头组时间线与相机采样
js/pipeline.js      渲染管线：平面反射、卡通主渲染、法线/深度描边、泛光与高调调色合成
vendor/three/       Three.js r187 本地副本（MIT License，供源码与打包使用）
tools/serve.mjs     可选的本地静态服务器（双击 index.html 时不需要）
preview.cmd         可选：启动本地服务器并打开浏览器
```

### 修改源码后重新打包

`index.html` 直接加载 `js/app.bundle.js`；如果改动了 `js/` 下的源码或 `vendor/three/`，需要重新生成 bundle：

```bash
npx esbuild js/main.js --bundle --format=iife --target=es2020 --outfile=js/app.bundle.js \
  --alias:three=./vendor/three/three.module.js \
  --alias:three/addons/controls/OrbitControls.js=./vendor/three/addons/controls/OrbitControls.js
```
