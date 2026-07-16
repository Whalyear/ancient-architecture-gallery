# 古风建筑互动图鉴

一个以中国传统建筑为主题的移动端互动网页。项目将 Figma 设计稿、建筑切图、Canvas 文字物理效果与 Web Audio API 结合，让建筑下方的介绍文字成为可以触摸、拨动和聆听的“字缕”。

在线体验：[ancient-architecture-gallery.vercel.app](https://ancient-architecture-gallery.vercel.app)

## 项目亮点

- 四组建筑主题：天坛、故宫、滕王阁、徽派建筑
- 移动端优先的 9:16 画面，桌面端居中展示
- 使用设计稿切图还原建筑、导航、分割线和独立投影
- Canvas 绘制贴合建筑底部轮廓的文字字缕
- 鼠标划过或手指触摸时产生带惯性的柔性摆动
- Web Audio API 实时合成风铃、古琴、木鱼和箫声
- 点击建筑打开宣纸质感的完整介绍弹窗
- 支持左右滑动、键盘方向键以及减少动态效果设置

## 交互方式

1. 点击页面顶部的建筑缩略图，或在手机上左右滑动切换建筑。
2. 将鼠标划过建筑下方的文字，或直接用手指拨动文字字缕。
3. 指针移动越快，文字摆动和声音反馈越明显。
4. 点击建筑主体查看约 300 字的建筑介绍。

声音会在第一次鼠标移动或触摸时尝试启动。部分浏览器可能会根据自己的自动播放策略延迟声音，但不会影响文字动画。

## 技术实现

- React
- TypeScript
- Vite
- Canvas 2D
- Web Audio API
- 原生 CSS

文字字缕没有使用第三方物理引擎，而是通过轻量的 Verlet Integration、距离约束、弯曲约束、重力和恢复力实现。高频指针数据保存在 Canvas 组件内部，不会在每次移动时触发 React 重渲染。

声音也不依赖外部音频文件。项目使用振荡器、白噪声、滤波器和包络实时合成不同音色，并根据指针速度和横向位置改变音量与音高。

## 本地运行

需要 Node.js 18 或更高版本。

```bash
npm install
npm run dev
```

打开终端输出的本地地址即可预览。

生产构建：

```bash
npm run build
npm run preview
```

## 项目结构

```text
src/
├── App.tsx          # 建筑数据、页面切换、导航和介绍弹窗
├── TextCurtain.tsx  # 字缕物理模拟、Canvas 绘制与声音合成
├── main.tsx         # React 入口
└── styles.css       # 页面布局、纸张质感和响应式样式

public/assets/
├── *.png            # 建筑主体与导航切图
├── *-shadow.svg     # 建筑投影
├── paper.jpg        # 宣纸背景
├── divider-line.svg # 正文分割线
└── nanxi-youmosong.ttf
```

## 设计说明

项目根据以下 Figma 设计稿实现：

[古风建筑 Figma 设计稿](https://www.figma.com/design/xuIRasaSJEoyaQgz3j92QD/%E5%8F%A4%E9%A3%8E%E5%BB%BA%E7%AD%91?node-id=0-1)

整体采用暖米色宣纸背景、深棕色文字和克制的水墨质感。标题使用“南西油墨宋”，正文与字缕使用宋体风格，尽量保留传统建筑画册的安静与留白。

## 部署

项目可以直接部署到 Vercel：

```bash
npx vercel --prod
```

Vite 的生产构建产物位于 `dist/`，该目录不会提交到 GitHub。

## 素材说明

本项目主要用于 Vibe Coding、交互设计与前端技术展示。建筑切图、字体和设计素材请根据各自来源与授权范围使用；如需用于商业项目，请单独确认素材许可。

