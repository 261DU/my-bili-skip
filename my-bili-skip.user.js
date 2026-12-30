// ==UserScript==
// @name         B站一键跳转
// @namespace    https://github.com/261du/my-bili-skip
// @version      1.1
// @description  按 Z 键快进 88 秒，3 秒内再按一次撤回，支持全屏和网页全屏
// @author       euforia
// @homepageURL  https://github.com/261du/my-bili-skip
// @supportURL   https://github.com/261du/my-bili-skip/issues
// @updateURL    https://cdn.jsdelivr.net/gh/261du/my-bili-skip@main/my-bili-skip.user.js
// @downloadURL  https://cdn.jsdelivr.net/gh/261du/my-bili-skip@main/my-bili-skip.user.js
// @match        https://www.bilibili.com/*
// @match        https://bilibili.com/*
// @grant        none
// @noframes
// @run-at       document-idle
// @license      MIT
// ==/UserScript==

(() => {
    'use strict';

    if (window.__biliJump) return;
    window.__biliJump = true;

    // ==============================
    // 配置
    // ==============================

    const CONFIG = {
        SKIP_SECONDS: 88,
        UNDO_TIME: 3000,
        MESSAGE_TIME: 1800,
        PLAYER_SELECTORS: ['.bpx-player-container', '.bilibili-player-video-wrap'],
        EDITABLE_SELECTOR: 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]',
    };

    const MESSAGES = {
        skip: actual => ({
            type: 'skip',
            icon: '»',
            title: `已跳过 ${formatDuration(actual)}`,
            desc: `${CONFIG.UNDO_TIME / 1000} 秒内再按 <kbd>Z</kbd> 撤回`,
            countdown: true,
        }),
        undo: time => ({
            type: 'undo',
            icon: '↺',
            title: '已撤回',
            desc: `回到 ${formatTime(time)}`,
        }),
        end: () => ({
            type: 'end',
            icon: '·',
            title: '已经到结尾了',
            desc: '没有更多内容可以跳过',
        }),
    };

    // ==============================
    // 样式（参考 my-bgm）
    // ==============================

    const ID = 'bili-jump-toast';

    const style = document.createElement('style');
    style.textContent = `
        #${ID} {
            --accent: #f4859a;
            --accent-2: #8ab4ff;
            --accent-3: #b9a4ff;
            --fg: #2a2d3a;
            --muted: #6b7089;
            --line: #eceef5;
            --ease: cubic-bezier(.2,.8,.2,1);
            --undo: ${CONFIG.UNDO_TIME}ms;

            position: fixed !important;
            top: clamp(60px, 11vh, 120px) !important;
            left: 50% !important;
            z-index: 2147483647 !important;
            transform: translateX(-50%);
            max-width: calc(100vw - 24px);
            opacity: 0;
            visibility: hidden;
            pointer-events: none;
            font-family: "Nunito", "PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", system-ui, sans-serif;
            color-scheme: light;
        }
        #${ID}.show { visibility: visible; animation: bjIn .32s var(--ease) forwards; }
        #${ID}.hide { visibility: visible; animation: bjOut .22s var(--ease) forwards; }

        #${ID} .bj-card {
            position: relative;
            display: flex;
            align-items: center;
            gap: 12px;
            box-sizing: border-box;
            min-width: 240px;
            padding: 12px 18px 12px 12px;
            overflow: hidden;
            border: 1px solid var(--line);
            border-radius: 18px;
            background: rgba(255,255,255,.92);
            backdrop-filter: blur(14px);
            -webkit-backdrop-filter: blur(14px);
            box-shadow: 0 10px 30px rgba(80,90,140,.14);
            color: var(--fg);
        }

        /* 渐变圆环图标（参考 .login-user） */
        #${ID} .bj-ring {
            flex: none;
            width: 42px;
            height: 42px;
            padding: 2px;
            border-radius: 50%;
            background: linear-gradient(135deg, var(--accent), var(--accent-2), var(--accent-3));
        }
        #${ID} .bj-icon {
            display: grid;
            place-items: center;
            width: 100%;
            height: 100%;
            box-sizing: border-box;
            border: 2px solid #fff;
            border-radius: 50%;
            background: #fff;
            color: var(--accent);
            font-size: 20px;
            font-weight: 700;
            line-height: 1;
        }
        #${ID}.show .bj-icon { animation: bjPop .45s var(--ease); }

        #${ID}[data-type="undo"] .bj-ring { background: linear-gradient(135deg, #4897ff, var(--accent-2), #7fd0ff); }
        #${ID}[data-type="undo"] .bj-icon { color: #3d78d8; }
        #${ID}[data-type="end"]  .bj-ring { background: linear-gradient(135deg, #c9ccd8, #e3e5ee); }
        #${ID}[data-type="end"]  .bj-icon { color: var(--muted); }

        #${ID} .bj-body  { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
        #${ID} .bj-title { font-size: 15px; font-weight: 700; color: var(--fg); white-space: nowrap; }
        #${ID} .bj-desc  { font-size: 12px; color: var(--muted); white-space: nowrap; }
        #${ID} .bj-desc:empty { display: none; }

        #${ID} kbd {
            display: inline-block;
            min-width: 16px;
            margin: 0 2px;
            padding: 0 5px;
            border: 1px solid var(--line);
            border-bottom-width: 2px;
            border-radius: 6px;
            background: #f6f7fb;
            color: var(--accent);
            font: 700 11px/16px inherit;
            text-align: center;
        }

        /* 底部倒计时条 */
        #${ID} .bj-bar {
            position: absolute;
            left: 0;
            right: 0;
            bottom: 0;
            height: 3px;
            display: none;
            background: var(--line);
        }
        #${ID} .bj-bar i {
            display: block;
            height: 100%;
            transform-origin: left;
            background: linear-gradient(90deg, var(--accent), var(--accent-2), var(--accent-3));
        }
        #${ID}.countdown .bj-bar   { display: block; }
        #${ID}.countdown .bj-bar i { animation: bjCount var(--undo) linear forwards; }

        @keyframes bjIn    { from { opacity: 0; transform: translate(-50%,-8px) scale(.96); } to { opacity: 1; transform: translate(-50%,0) scale(1); } }
        @keyframes bjOut   { from { opacity: 1; transform: translate(-50%,0) scale(1); } to { opacity: 0; transform: translate(-50%,-6px) scale(.97); } }
        @keyframes bjPop   { 0% { transform: scale(.6); } 60% { transform: scale(1.12); } 100% { transform: scale(1); } }
        @keyframes bjCount { from { transform: scaleX(1); } to { transform: scaleX(0); } }

        @media (max-width: 480px) {
            #${ID} .bj-card  { min-width: 0; padding: 10px 14px 10px 10px; gap: 10px; }
            #${ID} .bj-ring  { width: 36px; height: 36px; }
            #${ID} .bj-icon  { font-size: 17px; }
            #${ID} .bj-title { font-size: 14px; }
        }
        @media (prefers-reduced-motion: reduce) {
            #${ID}, #${ID} * { animation-duration: .01ms !important; }
        }
    `;
    (document.head || document.documentElement).appendChild(style);

    // ==============================
    // 弹窗
    // ==============================

    const popup = document.createElement('div');
    popup.id = ID;
    popup.innerHTML = `
        <div class="bj-card">
            <div class="bj-ring"><div class="bj-icon"></div></div>
            <div class="bj-body">
                <div class="bj-title"></div>
                <div class="bj-desc"></div>
            </div>
            <div class="bj-bar"><i></i></div>
        </div>
    `;

    const ui = {
        icon: popup.querySelector('.bj-icon'),
        title: popup.querySelector('.bj-title'),
        desc: popup.querySelector('.bj-desc'),
    };

    let hideTimer = null;

    // 强制重排，让同名动画能重新播放
    const reflow = el => void el.offsetWidth;

    function showMessage({ type, icon, title, desc = '', countdown = false }) {
        attachPopup();

        popup.dataset.type = type;
        ui.icon.textContent = icon;
        ui.title.textContent = title;
        ui.desc.innerHTML = desc; // 文案都写在脚本里，只用来渲染 <kbd>

        clearTimeout(hideTimer);
        popup.classList.remove('show', 'hide', 'countdown');
        reflow(popup);
        popup.classList.add('show');
        popup.classList.toggle('countdown', countdown);

        hideTimer = setTimeout(() => {
            popup.classList.replace('show', 'hide');
        }, countdown ? CONFIG.UNDO_TIME : CONFIG.MESSAGE_TIME);
    }

    // ==============================
    // 全屏适配
    // ==============================

    const hasFullscreenClass = el =>
        [...el.classList].some(name => /fullscreen|webscreen/i.test(name));

    function getLayerRoot() {
        const fs =
            document.fullscreenElement ||
            document.webkitFullscreenElement ||
            document.mozFullScreenElement ||
            document.msFullscreenElement;

        // 原生 <video> 全屏时盖不住普通元素，跳过
        if (fs && !(fs instanceof HTMLVideoElement)) return fs;

        for (const sel of CONFIG.PLAYER_SELECTORS) {
            const player = document.querySelector(sel);
            if (player && hasFullscreenClass(player)) return player;
        }

        return document.body;
    }

    // 切换视频或分P时播放器可能重建，弹窗需要重新挂载
    function attachPopup() {
        const root = getLayerRoot();
        if (popup.parentElement !== root) root.appendChild(popup);
    }

    ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange']
        .forEach(type => document.addEventListener(type, attachPopup));

    attachPopup();

    // ==============================
    // 工具函数
    // ==============================

    const pad = n => String(n).padStart(2, '0');

    function formatTime(sec) {
        sec = Math.floor(sec);
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);
        const s = sec % 60;
        return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
    }

    function formatDuration(sec) {
        sec = Math.round(sec);
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        if (m && s) return `${m} 分 ${s} 秒`;
        if (m) return `${m} 分钟`;
        return `${s} 秒`;
    }

    function isVisible(video) {
        const rect = video.getBoundingClientRect();
        const css = getComputedStyle(video);
        return rect.width > 0 && rect.height > 0 &&
            css.visibility !== 'hidden' && css.display !== 'none';
    }

    const playerSelector = CONFIG.PLAYER_SELECTORS.join(', ');

    function findVideo() {
        const videos = [...document.querySelectorAll('video')].filter(isVisible);
        return videos.find(v => v.closest(playerSelector)) ||
            videos.find(v => !v.ended && v.getBoundingClientRect().width >= 300) ||
            null;
    }

    // ==============================
    // 撤回状态
    // ==============================

    const undo = { video: null, time: 0, deadline: 0 };

    const isUndoable = (video, now) => video === undo.video && now <= undo.deadline;

    function clearUndo() {
        undo.video = null;
        undo.deadline = 0;
    }

    // ==============================
    // 操作
    // ==============================

    function doUndo(video) {
        const time = undo.time;
        video.currentTime = time;
        clearUndo();
        showMessage(MESSAGES.undo(time));
    }

    function doSkip(video, now) {
        if (!Number.isFinite(video.duration)) return;

        const start = video.currentTime;
        const target = Math.min(start + CONFIG.SKIP_SECONDS, video.duration);
        const actual = target - start;

        if (actual < 1) {
            clearUndo();
            showMessage(MESSAGES.end());
            return;
        }

        Object.assign(undo, { video, time: start, deadline: now + CONFIG.UNDO_TIME });
        video.currentTime = target;
        showMessage(MESSAGES.skip(actual));
    }

    // ==============================
    // 键盘监听
    // ==============================

    function shouldIgnore(e) {
        if (e.code !== 'KeyZ' || e.repeat || e.isComposing) return true;
        if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return true;
        return e.composedPath().some(
            node => node instanceof Element && node.matches(CONFIG.EDITABLE_SELECTOR)
        );
    }

    document.addEventListener('keydown', e => {
        if (shouldIgnore(e)) return;

        const video = findVideo();
        if (!video || !Number.isFinite(video.currentTime)) return;

        e.preventDefault();
        e.stopPropagation();

        const now = Date.now();
        isUndoable(video, now) ? doUndo(video) : doSkip(video, now);
    }, true);
})();
