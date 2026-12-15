# AGENTS.md：给 AI 助手的项目交接文档

> 新对话开始时先完整读一遍本文件。最后更新：2026-12-16（北京时间）。
> 用户：euforia。交流用**中文**，回复要简洁。

---

## 1. 项目是什么
**B站一键跳转**：B 站油猴脚本。按 **Z** 快进 88 秒（跳片头片尾），3 秒内再按 **Z** 撤回，并弹出提示。

- 本机项目：`D:\ai\my-bili-skip`（Windows），分支 `main`
- GitHub：**公开**仓库 `261du/my-bili-skip`，用 GitHub Desktop 提交和推送。仓库必须保持公开，否则自动更新链接会失效
- 前身是「B站 Z键魔法快进」v3.x（`@namespace https://euforia.moe/`），改名后版本号从 1.0 重新开始

## 2. 文件
```
my-bili-skip.user.js   脚本本体，全部逻辑和样式都在这一个文件里
README.md              功能、安装（三条线路）、配置说明
LICENSE                MIT
.gitattributes         统一 LF 换行
AGENTS.md              本文件
```
没有构建步骤和依赖，直接编辑 `.user.js`。

## 3. 脚本结构（从上到下）
1. **元数据头**：`@name` + `@namespace` 决定 Tampermonkey 是否认作同一个脚本，**不要随便改**
2. **防重复注入**：`window.__biliJump`
3. **`CONFIG`**：`SKIP_SECONDS`、`UNDO_TIME`、`MESSAGE_TIME`、播放器选择器、可编辑元素选择器
4. **`MESSAGES`**：`skip` / `undo` / `end` 三种提示的文案和图标，返回 `{ type, icon, title, desc, countdown }`
5. **样式**：一个 `<style>`，所有选择器都以 `#bili-jump-toast` 开头，类名前缀 `bj-`，动画名前缀 `bj`
6. **弹窗**：`showMessage()`，节点在创建时缓存进 `ui`
7. **全屏适配**：`getLayerRoot()` + `attachPopup()`，每次显示前重新挂载
8. **工具函数**：`formatTime`、`formatDuration`、`findVideo`
9. **撤回状态**：`undo` 对象 + `isUndoable` / `clearUndo`
10. **操作**：`doSkip`、`doUndo`
11. **键盘监听**：捕获阶段 `keydown`，`shouldIgnore` 过滤后分发

## 4. 关键约定（改代码前必看）
1. **弹窗风格参考 my-bgm**（`D:\ai\bgm\my-bgm\app\globals.css`）：主色 `#f4859a`，渐变 `--accent → --accent-2 → --accent-3`（粉 → 蓝 → 紫），缓动 `cubic-bezier(.2,.8,.2,1)`，卡片半透明白底 + `blur(14px)`，圆角 18px。改样式时保持这套设计。
2. **提示类型用 `data-type` 区分颜色**：skip 粉、undo 蓝、end 灰。新增类型要同时加 `MESSAGES` 条目和对应的 CSS。
3. **倒计时时长只看 `CONFIG.UNDO_TIME`**：通过 CSS 变量 `--undo` 传进样式，不要在 CSS 里写死秒数。
4. **`desc` 用 `innerHTML`**，只为渲染 `<kbd>`。文案只能是脚本里写死的内容；任何外部内容（视频标题等）必须用 `textContent`。
5. **全屏**：原生 `<video>` 全屏盖不住普通元素，所以跳过；B 站网页全屏靠播放器 class 里的 `fullscreen` / `webscreen` 识别。B 站改版导致失效时，先查 `CONFIG.PLAYER_SELECTORS`。
6. **按键过滤**：带修饰键、长按、输入法组合中、焦点在输入框里，都不触发。
7. **文案不要出现"翻墙"之类的字眼**，说"国内网络也能正常使用"这类说法。

## 5. 发布与更新
- `@updateURL` / `@downloadURL` 走 **jsDelivr**：`https://cdn.jsdelivr.net/gh/261du/my-bili-skip@main/my-bili-skip.user.js`
- **每次发版必须先提高 `@version`**，否则 Tampermonkey 检测不到更新
- jsDelivr 有缓存，推送后访问一次 `https://purge.jsdelivr.net/gh/261du/my-bili-skip@main/my-bili-skip.user.js` 立即刷新
- README 里的备用线路：ghfast（公益站，可能失效）、GitHub raw 直连
- 文件名和分支名改了的话，元数据头和 README 里的链接都要一起改

## 6. 每次改完代码
给出 GitHub Desktop 提交信息：一行 **Summary**（Conventional Commits，如 `fix: ...`），加 **Description** 列出要点。

## 7. 测试清单
目前没有自动测试，改完在 B 站手动过一遍：
- [ ] 普通模式：Z 快进、3 秒内再按撤回、超时后再按是新的快进
- [ ] 全屏、网页全屏下弹窗可见
- [ ] 切换分P / 换视频后仍正常
- [ ] 视频末尾按 Z 显示"已经到结尾了"
- [ ] 在评论框、弹幕框输入 z 不触发
- [ ] 窄窗口（≤480px）下弹窗不溢出

## 8. 待办 / 想法
- 还没在 B 站实际跑过 v1.0，需要按上面清单验证
- 可考虑：自定义快捷键、按住 Shift+Z 后退、番剧页面（`/bangumi/play/`）专门适配
