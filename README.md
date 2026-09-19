# 砚知 · 荷塘听墨

Vue 3 + Vite + TypeScript 博客前端。保留现有文章、归档、分类、标签与登录 API，视觉统一为宣纸、松烟墨、荷叶绿与朱砂印章。

## 运行

```sh
npm install
npm run dev
npm run build
```

本地地址 `http://localhost:4173`。开发代理默认连接 `http://localhost:8080`，可用 `.env` 的 `VITE_API_PROXY` 或 `VITE_API_BASE_URL` 配置。内容服务离线时显示明确标注的示例文章。

## 体验

- 首页首次进入播放约 5.35 秒片头：雾化荷塘 → 墨滴入水 → 涟漪与墨晕 → 斜对角显露「砚知」→ 首页。支持按钮跳过、Escape、会话记忆和「重看开场」。
- 片头结束后启动逐字输入，标点停顿、删除轮换、闪烁竖线和暂停/继续。为最长文句预留空间，避免轮换导致跳动。
- Three.js 透视相机渲染三层原创水墨矢量画稿，配合流动雾层、荷叶轻摆和指针景深；文章页沿用同一视觉。
- 精选文章卡片轻微 3D 倾斜、按钮磁吸、局部阅读入场动画。
- 移动端降低像素比并禁用悬停视差；离屏与后台暂停场景；减少动态模式静态展示；无 WebGL 时显示原始矢量画稿。

## 文件

- `src/components/PondScene.vue`：荷塘场景、回退与 GPU 资源释放。
- `src/components/IntroSequence.vue`：GSAP 开场时间轴、焦点与滚动恢复。
- `src/components/TypewriterQuote.vue`：输入状态机。
- `src/yanzhi.css`：主题、布局与响应式样式。
- `scripts/create-pond-art.mjs`：原创矢量画稿生成器，输出到 `public/art/`，没有外部图片依赖。
- `src/components/BookStage.vue`：保留的旧场景，目前不参与页面渲染。

## 验收

运行开发服务器后执行 `node scripts/verify-yanzhi.cjs`，需要 Playwright 和本机 Edge（可读取 Codex 自带 Playwright）。脚本覆盖片头、跳过/重播、文字暂停/继续、响应式、减少动态、文章导航、WebGL 回退。结果和截图在 `artifacts/`。

字体使用 Google Fonts 的 Noto Serif SC / IBM Plex 字体，并提供系统字体回退。尚未进行实体低端手机 GPU 性能测试；Three.js 动态加载块约 690 KB（gzip 177 KB），基础页面和静态画稿可以独立呈现。
