# 砚知 · Journal

Vue 3、Vite、TypeScript、GSAP 与 Three.js 构建的中文阅读站点。采用纸白、墨色与青绿的现代东方编辑风，覆盖首页、档案、文章、登录、工作台和异常页面。

## 本地启动

需要 Node.js、相邻目录 `../inkos-blog` 的 Java 25 / Maven 后端，以及该后端配置的 MySQL、Redis。

```sh
npm install
npm run dev
```

浏览器访问 http://localhost:4173 或 http://127.0.0.1:4173。开发服务器通过 `/api` 代理到 `http://localhost:8080`，环境变量示例见 `.env.example`。可使用 `VITE_API_PROXY` 修改代理目标；`VITE_API_BASE_URL` 留空以使用同源代理。端口由 `VITE_PORT` 控制，修改后也需更新后端允许来源。

后端在 `../inkos-blog` 执行：

```sh
mvn package
java -jar inkos-admin/target/inkos-blog.jar --server.port=8080
```

修改配置后必须重启后端。开发配置明确允许两个 4173 来源，保留原有 3000、5173 来源；生产部署通过 `CORS_ALLOWED_ORIGINS` 指定逗号分隔的完整来源，未设置时不允许跨域。不要使用通配来源。数据库、Redis 和部署参数详见后端 README。

## 页面与交互

- 首页首屏立即可读，水墨荷塘渐入、轻微景深和水面层次增强氛围；每个标签页会话首次进入首页自动播放开场，刷新与站内返回不重复，支持手动重播、跳过与 Escape；减少动态模式跳过自动片头。首页语句由后端提供，支持打字轮换与暂停。
- 档案支持关键词、分类、标签、排序、分页与浏览器前进后退。搜索只有一个清除按钮，清除后保留输入焦点并同步结果。刷新时保留结果区，快速查询只接受最新响应。
- 文章页使用舒适正文宽度、清晰标题层级、代码块、图片和链接样式，支持分享反馈。
- 登录使用紧凑双栏布局，手机显示必要表单；支持密码显隐、字段错误定位和提交反馈。
- 勾选记住登录使用 localStorage，否则使用 sessionStorage。登出清除两种存储；401 清除失效会话并引导登录，403、服务故障和超时保留会话。登录请求不带旧令牌，返回目标只接受站内路径。
- 工作台支持文章新建、Markdown 编辑与净化预览、分类与标签选择、保存草稿、发布、即时更新线上文章、下线、回收及恢复为草稿；筛选和分页同步 URL。分类、标签和首页语句均可独立管理。作者仅能操作自己的文章，管理员管理全部内容，公开入口仅对公开且已发布文章显示。
- 保存失败保留输入，发布失败明确区分已保存稿件；支持 Ctrl/Cmd+S、未保存离开提示。封面采用 URL，本轮不含媒体上传、版本修订、定时发布或永久删除入口。
- 手机禁用指针视差和磁吸；离屏及后台暂停持续场景，减少动态模式使用静态展示，WebGL 失败回退到本地矢量画稿。
- 内容服务离线时的示例文章明确标注；404 不回退成示例文章。

## 后端缓存

公开内容沿用 Redis 缓存、TTL 抖动和启动预热。相同键并发回源在单进程内合并，写操作的缓存失效延迟到数据库事务提交后执行。Redis 不可用时自动回源数据库，冷却后重试。缓存不替代现有业务权限校验；本轮首屏主题新增的数据库字段通过增量脚本升级。

## 设计与资源

`src/styles.css` 是统一的宣纸 / 墨色设计系统入口（含工作台、编辑器与阅读器样式），`src/intro.css` 负责片头；`src/lib/theme.ts` 提供 Naive UI 主题覆盖与「夜读」暗色模式（localStorage 持久化）。设计规范见 `DESIGN.md`，产品边界见 `PRODUCT.md`。

荷塘使用 `public/art/` 原创矢量资源。标题字体 Noto Serif SC 在 `public/fonts/` 本地托管，按 Unicode 子集加载，附 SIL 许可；正文使用系统字体。`node scripts/vendor-fonts.mjs` 可重新获取字体，需要网络。Three.js 按需加载，当前独立块约 690 KB（gzip 177 KB）；尚未进行实体低端手机性能测量。

## 验证

启动前后端、MySQL 和 Redis 后执行：

```sh
npm run build
node scripts/verify-hero.cjs
node scripts/verify-workspace.cjs
node scripts/verify-redesign.cjs
node scripts/verify-content.cjs
node scripts/verify-auth-failures.cjs
```

浏览器脚本需要 Playwright 与 Edge，可读取 Codex 自带运行时。真实登录账号通过 `INKOS_TEST_USERNAME`、`INKOS_TEST_PASSWORD` 指定，未设置时使用开发种子账号。请仅针对开发数据库执行验收。

- `verify-redesign`：两个来源真实登录、记住登录、刷新、预览、登出；375/768/1440/1920/2478px、125% 缩放；单清除按钮、字段提示、错误密码、过期令牌；手动片头、减少动态、WebGL 回退和重复切页。
- `verify-content`：组合检索、分页与历史、快速查询竞态、空结果、离线、404、权限预览、XSS 与服务失败恢复。
- `verify-auth-failures`：非 JSON 403、503、连接失败、真实 12 秒超时均保留会话；登录排除旧令牌；限制返回路径。
- 后端执行 `mvn test`，涵盖携带 Origin 的允许/拒绝来源、登录、真实 Redis 命中与 TTL、数据库回源计数、并发回源和事务提交后失效。Redis 不可用时集成测试会跳过，必须检查 skipped 数量，不能视为通过。

桌面/手机截图及回归报告在 `artifacts/redesign/`。`verify-yanzhi.cjs` 保留为新验收脚本的兼容入口。

## 工作台升级说明

后端改动位于相邻 `../inkos-blog`。已有数据库需执行 `inkos-admin/src/main/resources/db/workspace-upgrade.sql` 补齐标签、恢复权限，然后重新登录；新开发数据库已包含这些权限。升级脚本可重复执行，部署时串行执行。

默认语句独立于管理员和演示数据初始化，所有环境空表时写入；包含历史删除记录的表不会重新灌入。可设置 `inkos.content.default-quotes.enabled=false` 关闭。MySQL 命名锁保证并发启动只初始化一次。各模块预热单独报告，Redis 故障时公开读取回源 MySQL。

新增后台接口：`GET/POST/PUT /api/v1/admin/tags`、`DELETE /api/v1/admin/tags/{id}`、`PUT /api/v1/admin/articles/{id}/recycle` 与 `/restore`。文章详情增加 `tagIds`，列表增加 `visibility`。回收使用状态 4，恢复为草稿，保留历史逻辑删除接口语义。

`verify-workspace.cjs` 使用真实开发账号，验收编辑发布和分类标签语句管理；创建的临时内容在结束后清理。截图与报告位于 `artifacts/workspace/`。后端新增测试使用独立测试数据库及 Redis DB 15（可通过 `INKOS_TEST_REDIS_DB` 指定），默认语句并发测试创建并清理独立临时数据库，需要测试账号具备建库权限。

## 首屏主题轮换

首页框内的主标题和说明文字成组轮换，每组停留约 7.8 秒，标题按换行逐行揭示；进度线、上一组、下一组及暂停按钮可直接操作。鼠标停留在文字区域、离屏、后台或片头打开时暂停，减少动态时静态呈现，仍可手动选组。预先保留所有组中最高的文字区域，切换不推动下方按钮。

在工作台 → 首页语句填写“首屏标题”（80 字以内）和“首屏说明”（240 字以内），支持换行；两项必须成组填写，也可同时留空，只保留下方随笔打字语句。两处内容来自同一个 `/api/v1/public/quotes?limit=8` 请求，沿用启停和排序。没有已配置的主题时使用三组内置主题，接口失败也可阅读首屏。

已有数据库部署新后端前，串行执行 `inkos-admin/src/main/resources/db/hero-copy-upgrade.sql`，添加字段并补齐五条未修改默认语句的主题。dev/test 启动自动执行；生产环境须手动执行。重复运行保留自定义与显式清空的内容，不恢复删除记录。新版语句使用独立 Redis 键格式，旧缓存不会遮住新字段。

`verify-hero.cjs` 验证真实 API 的成组自动轮换、键盘和暂停控制、片头/离屏暂停、减少动态、慢接口/空数据/失败回退、长文字及 HTML 转义，以及工作台编辑回显与公开缓存更新；截图和实际报告在 `artifacts/hero/`。
