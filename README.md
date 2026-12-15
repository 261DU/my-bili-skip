# B站一键跳转

一个 B 站油猴脚本：按 **Z** 键快进 88 秒（跳过片头片尾），3 秒内再按一次 **Z** 撤回。

## 功能

- **Z**：快进 88 秒，不会超过视频结尾
- 3 秒内再按 **Z**：回到跳转前的位置
- 弹窗提示，带撤回倒计时
- 支持普通、全屏、网页全屏
- 在输入框、弹幕框里打字时不会触发

## 安装

[![安装](https://img.shields.io/badge/安装-jsDelivr-f4859a)](https://cdn.jsdelivr.net/gh/261du/my-bili-skip@main/my-bili-skip.user.js)

1. 安装 [Tampermonkey](https://www.tampermonkey.net/)
2. 点下面任意一个链接，再点「安装」：

| 线路 | 链接 |
| --- | --- |
| jsDelivr（推荐，国内可用） | [安装](https://cdn.jsdelivr.net/gh/261du/my-bili-skip@main/my-bili-skip.user.js) |
| ghfast 加速 | [安装](https://ghfast.top/https://raw.githubusercontent.com/261du/my-bili-skip/main/my-bili-skip.user.js) |
| GitHub 直连 | [安装](https://raw.githubusercontent.com/261du/my-bili-skip/main/my-bili-skip.user.js) |

装好后脚本会通过 jsDelivr 自动检查更新，国内网络也能正常使用。

> jsDelivr 有缓存，新版推送后可能要过几小时才能检测到。想立刻更新，可以先打开下面的地址刷新缓存：
> `https://purge.jsdelivr.net/gh/261du/my-bili-skip@main/my-bili-skip.user.js`

> 装过旧版「B站 Z键魔法快进」的，先在 Tampermonkey 里删掉它，否则按一次 Z 会快进两次。

## 自定义

改脚本开头的 `CONFIG`：

| 项 | 默认值 | 说明 |
| --- | --- | --- |
| `SKIP_SECONDS` | `88` | 每次快进的秒数 |
| `UNDO_TIME` | `3000` | 可撤回的时间（毫秒） |
| `MESSAGE_TIME` | `1800` | 普通提示的停留时间（毫秒） |

## 许可

[MIT](LICENSE)
