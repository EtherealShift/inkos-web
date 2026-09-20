---
name: "砚知"
description: "以中文阅读为中心的现代东方编辑风博客"
colors:
  surface: "#f7f8f3"
  surface-raised: "#fffefa"
  surface-tint: "#e9eee6"
  ink: "#20352f"
  text-secondary: "#53665d"
  accent: "#376c5b"
  accent-hover: "#294f43"
  seal: "#a34532"
  danger: "#a12e2e"
  danger-surface: "#f8eae6"
  line: "#d6ded3"
  line-strong: "#9eafa2"
typography:
  display:
    fontFamily: "'Noto Serif SC','Songti SC','STSong',serif"
    fontSize: "clamp(40px,4.5vw,64px)"
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "-.015em"
  headline:
    fontFamily: "'Noto Serif SC','Songti SC','STSong',serif"
    fontSize: "clamp(28px,3vw,36px)"
    fontWeight: 500
    lineHeight: 1.5
  title:
    fontFamily: "'Noto Serif SC','Songti SC','STSong',serif"
    fontSize: "23px"
    fontWeight: 500
    lineHeight: 1.6
  body:
    fontFamily: "'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.7
  reading:
    fontFamily: "'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif"
    fontSize: "17px"
    lineHeight: 1.95
  label:
    fontFamily: "'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif"
    fontSize: "12px"
  workspace-label:
    fontFamily: "'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif"
    fontSize: "13px"
    lineHeight: 1.7
  workspace-input:
    fontFamily: "'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif"
    fontSize: "15px"
    lineHeight: 1.8
  workspace-mobile-title:
    fontFamily: "'Noto Serif SC','Songti SC','STSong',serif"
    fontSize: "26px"
    lineHeight: 1.5
  code:
    fontFamily: "'Cascadia Code',Consolas,monospace"
    fontSize: "14px"
    lineHeight: 1.8
rounded:
  control: "5px"
  notice: "6px"
  code: "8px"
  panel: "12px"
spacing:
  8: "8px"
  12: "12px"
  16: "16px"
  20: "20px"
  24: "24px"
  32: "32px"
  40: "40px"
  44: "44px"
  48: "48px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "white"
    rounded: "{rounded.control}"
    padding: "12px 24px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "12px 24px"
  button-text:
    backgroundColor: "transparent"
    textColor: "{colors.text-secondary}"
    padding: "0"
  input:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "12px 14px"
    width: "100%"
  navigation:
    textColor: "{colors.text-secondary}"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.control}"
    padding: "7px 14px"
  chip-active:
    backgroundColor: "{colors.ink}"
    textColor: "white"
  featured-card:
    backgroundColor: "{colors.surface-tint}"
    rounded: "{rounded.panel}"
    padding: "32px"
---

# Design System: 砚知

## Overview

**Creative North Star: "现代东方编辑风"**

砚知以清透纸白、沉静墨色与青绿构成中文阅读空间。中文衬线标题承接东方书写气质，无衬线正文与操作控件保证浏览、检索和工作台使用的清楚直接；朱砂只用于少量品牌印记。

视觉秩序由文字层级、留白、细线与浅色块建立。水墨荷塘是首页的具体表达，公开阅读与受保护工作台共享排版和控件。动效可感知但不阻塞操作：首页文字立即可读，片头只由用户手动播放，减少动态设置下保留稳定内容。

**Key Characteristics:**

- 纸白底色、墨色正文、青绿交互，少量朱砂品牌印记。
- 中文衬线标题与无衬线正文，阅读和操作层级清晰。
- 非对称首页、细线文章列表、克制圆角与平面色层。
- 动效服务氛围和状态，内容入口始终可达。

提取依据：`src/styles.css`、`src/intro.css`、现有 Vue 组件及 `index.html`。前置 token 是规范值；圆角与间距记录已实现的重复值，不表示代码中已有同名 CSS 变量。旧兼容变量仍指向现行色值，不代表旧纸书方向。

## Colors

青绿负责行动与选中反馈，纸白与墨色负责阅读；色值以 frontmatter 和根 CSS 自定义属性为准。

### Primary

- **青绿 / accent**：主按钮、链接悬停、导航下划线、阅读进度与标题局部强调。
- **深青绿 / accent-hover**：主按钮悬停及浅底标签的强调文字。

### Secondary

- **朱砂 / seal**：站标与少量题款印记，不承担常规操作的主色职责。
- **错误红 / danger**：输入错误描边与错误说明，与装饰印章语义分开。

### Neutral

- **纸白 / surface**：页面与固定导航底色。
- **浅纸白 / surface-raised**：输入框、预览面板与局部信息表面。
- **浅青纸色 / surface-tint**：精选文章、登录插画区、文章标题区与轻量状态块。
- **墨色 / ink**：正文、标题、选中分类与深色宣言区。
- **次要墨色 / text-secondary**：摘要、日期和辅助说明。
- **细线 / line** 与 **控件线 / line-strong**：内容分隔与输入边界。

**The 品牌用色 Rule.** 常规交互使用青绿；朱砂保留给少量品牌印记。

## Typography

**Display Font:** Noto Serif SC，回退 Songti SC / STSong；中文字体通过本地字体样式表加载。
**Body Font:** Segoe UI、PingFang SC、Microsoft YaHei。
**Label/Mono Font:** 标签沿用正文字体，Cascadia Code / Consolas 用于代码。

标题保持中等字重和宽松中文行距。首页大标题使用 display，分节标题使用 headline，普通文章条目使用 title，正文使用 body；字号角色以 frontmatter 为准。

- 首页手机标题为 `clamp(34px,7.5vw,48px)`；档案标题桌面为 `clamp(34px,4vw,48px)`，手机为（34px）。
- 精选文章标题桌面（30px）、手机（25px）；普通条目手机（21px）。
- 阅读正文采用 reading，手机降至（16px），行高保持（1.95）；文章摘要最大（72ch）。
- 登录主标题桌面（32px）、手机（30px）；元信息通常为（12px）。日期与统计使用等宽数字。

**The 阅读层级 Rule.** 中文衬线承担标题与少量引文；正文、输入与操作文字保持无衬线可读性。

## Layout

主容器最大（1200px），桌面左右各留（40px）；不超过（780px）时左右各留（20px）。固定页头桌面高（80px）、手机高（72px），正文与进度条相应避让。次级断点（1100px）缩减首页插画和登录栏间距。

首页以（1.05fr / 1fr）两栏形成文字与荷塘的不对称关系，桌面首段最小高度（640px）；手机改为文字在上、插画在下，入口紧接标题。精选区桌面两栏、手机一栏，分类从四列变两列。阅读分节上下留白桌面（72px）、手机（44px）。

登录采用紧凑两栏，最大宽度（1100px），表单最大（420px）；手机隐藏装饰叙事栏，外层最大（440px），保留完整表单。档案先呈现搜索、排序、筛选，再呈现数量与结果；手机工具栏纵排、筛选换行。工作台桌面将标题、状态、时间和入口分列，手机每条内部重新分行，预览位于列表下方。

文章桌面使用（150px）侧栏和最大（760px）阅读栏，间隔（40px）；手机改为单栏。代码与表格局部横向滚动，长标题可断行，不扩大整个页面。

## Elevation & Depth

常规界面没有卡片投影，以浅色层、细线、留白与文字对比区分层级。精选文章与登录插画使用浅青纸色，工作台预览使用浅纸白与细线边框。

首页荷塘以矢量分层、轻微视差、水纹与雾层构成景深；WebGL 不可用时保留同组 SVG。片头墨滴投影（`0 12px 13px #263d3430`）与标题文字阴影（`2px 4px 1px #263d3408`）仅属于开场片头，不构成面板阴影体系。

**The 平面层级 Rule.** 常规信息表面依靠色层与细线建立边界；荷塘与片头的景深留在装饰场景中。

## Shapes

输入、按钮、分页与筛选使用 control 轻圆角；通知使用 notice，代码块使用 code，精选文章、登录插画与预览面板使用 panel。常规文章保持直线分隔。

圆形用于荷塘背景、水纹和加载指示；品牌印章保持窄矩形与轻微旋转。图标使用细线描边，伴随文字提示方向与操作。

## Components

### Buttons

主按钮青绿底白字，次按钮透明底和控件线描边，文字按钮用于返回、分享和片头入口。标准按钮最小高度（48px），字级（14px）、字重（500）；文字与图标按钮的交互区域通常不小于（44px）。

主按钮悬停转深青绿，次按钮悬停加入浅青纸色和青绿边框；按下移动（1px）。禁用透明度（.55），使用不可用指针。键盘焦点为青绿（2px）轮廓与（4px）偏移。首页磁吸按钮增加轻微跟随与扫光，减少动态时关闭这些位移效果。

### Inputs / Fields

浅纸白背景、控件线描边、最小高度（48px），可见标签位于输入上方。搜索清除操作有（44px）点击区域，搜索聚焦采用青绿边框和淡青绿外圈。错误同时使用描边与文字；密码字段提供显示切换。

### Navigation

品牌标记、文字导航与少量辅助说明构成固定页头；滚动或打开菜单时出现底部细线。当前页与悬停链接使用青绿和从左展开的下划线。手机用明确菜单按钮展开纵向导航，路由切换或 Escape 关闭菜单。提供跳到主要内容链接。

### Chips

筛选为透明底轻圆角按钮，悬停加入浅青纸色；选中分类为墨底白字，选中标签为浅青纸色、深青绿文字与控件线边框。桌面最小高度（42px），手机（44px）。状态标签以文字表达发布状态。

### Cards / Containers

普通文章以顶部细线分隔，依次呈现分类日期、衬线标题、摘要和作者统计。精选文章使用浅青纸色与圆角，桌面内边距（32px）、手机（24px），保留更大标题和留白。标题悬停变青绿，箭头轻微移向右上。

### Reading and workspace

正文保持阅读行距，链接带下划线，引用用单侧青绿细线，顶部细进度条提示位置。工作台标题可展开预览，预览沿用正文排版。加载、空结果、服务异常和错误提示均有明确文字与适当操作入口。

### Pond and session intro

荷塘不承载关键文字，首页标题与链接直接呈现。场景在不可见、页面隐藏或片头打开时暂停持续动画，减少动态时保持稳定画面。每个标签页会话首次进入首页触发墨滴、水纹和砚知文字片头；“播放开场”可重播，按钮或 Escape 可跳过，退出恢复原焦点。首页语句在片头结束后打字轮换，可暂停；减少动态时静态呈现。

常规状态过渡（160ms），位移与页面过渡（240ms），缓动为 `cubic-bezier(.16,1,.3,1)`。首页 GSAP 入场采用轻位移和淡入，在自动片头结束或跳过后启动；减少动态时省略入场与跟随，CSS 状态过渡缩短至（100ms）。

## Do's and Don'ts

### Do:

- **Do** 使用纸白、墨色与青绿组织内容和交互，朱砂只作少量品牌强调。
- **Do** 保持中文衬线标题、无衬线正文与独立代码字体的分工。
- **Do** 保持手机两侧（20px）留白、清楚的标签、焦点与操作区域。
- **Do** 让首页内容与开场并行加载，开场片头可跳过，减少动态时仍可完成全部操作。
- **Do** 以细线、浅色块和阅读宽度区分文章与工作台信息层级。

### Don't:

- **Don't** 恢复旧纸书折页场景、陶土色主操作或暗色粒子首页。
- **Don't** 在同一标签页会话内反复自动播放片头；数据加载不依赖片头结束。
- **Don't** 将荷塘景深与片头投影扩展为全站浮起卡片样式。
- **Don't** 只靠颜色表达错误或状态，或让装饰画面承担必读信息。

## 内容工作台

工作台桌面采用 210px 侧栏与内容主栏，最大沿用 page-width；手机将导航放在内容上方。侧栏提供文章、分类、标签、语句入口，按权限显示。表格改为上下两层文章行：标题与状态，更新时间与操作；信息密度让位于可读性。

Markdown 编辑页桌面双栏、手机编辑/预览切换，底部固定于滚动容器的保存操作区。分类标签语句使用页内表单，成功、失败、空态均就近反馈；回收和删除前说明操作对象与结果。已发布文章按钮明确标为“保存并更新线上”。

首页语句保留完整占位高度，光标、标点停顿与擦除轮换呼应“落墨”；离屏、后台、片头开启时暂停。面板使用 240ms 轻位移展开，操作状态反馈为 160ms，减少动态时省略。

## 首屏主题与微交互

主标题和说明采用同一组主题、同一次过渡：旧组 220ms 轻移淡出，新组标题 640ms 从左揭示，第二行延迟 70ms，说明在 120ms 后淡入。每组停留约 7.8 秒，减少动态时停止自动播放和揭示动画。所有文字组在同一网格单元中测量，隐藏副本与标题使用相同字体、字重及换行规则，保证切换高度稳定。

控制区由细进度线、组序号、上/下一组和暂停构成。手机箭头保持 44px 操作宽度，进度线至少 24px 宽和 44px 高。控制与阅读内容分开，鼠标停在文字上暂停，离屏及后台停止帧循环。

荷塘增加一笔青绿水线入场，精选文章以浅青背景和边角线条响应悬停，分类的细线从左展开，工作台的行与操作图标使用短促反馈。补充浅青层次色 #e8efe5、#e8eee4、#e0e9dd；半透明青绿只用于装饰水线及低强度阴影，不承载文字对比。主题编辑器用纸白预览块即时呈现换行，无需额外框架。

移动端轮换标题使用 32–48px 流体字级，维持长文案的边界与两侧留白。
