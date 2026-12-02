// ==UserScript==
// @name         BNU学习空间自动刷课（1倍速稳定版）
// @namespace    bnu-study
// @version      5.1
// @match        https://spoc.bnu.edu.cn/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {

    'use strict';

    const SPEED = 1;
    const NEXT_DELAY_MS = 15000;

    let activeVideo = null;
    let videoListeners;
    let hasStarted = false;
    let pendingNext;

    function log(...args) {
        console.log('[自动刷课]', ...args);
    }

    function getVideo() {
        return document.querySelector('video');
    }

    function setSpeed(video) {

        if (!video) return;

        try {

            video.playbackRate = SPEED;
            video.defaultPlaybackRate = SPEED;

        } catch (e) {}

    }

    function autoPlay() {
        const video = activeVideo;
        if (!video || hasStarted || !video.paused || video.ended ||
            video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) return;

        video.play().catch(() => {});
    }

    function getCurrentItem() {

        return document.querySelector(
            '.leaf-item.is-active'
        );

    }

    function getAllItems() {

        return Array.from(
            document.querySelectorAll('.leaf-item')
        );

    }

    function nextVideo() {

        const current = getCurrentItem();

        if (!current) {

            log('未找到当前课程');

            return;
        }

        const items = getAllItems();

        const idx = items.indexOf(current);

        if (idx < 0) {
            return;
        }

        for (let i = idx + 1; i < items.length; i++) {

            const item = items[i];

            const text =
                item.innerText || '';

            if (text.includes('视频')) {

                log('切换到下一视频');

                item.click();

                return;
            }
        }

        log('所有视频已完成');
    }

    function cancelNext() {
        if (!pendingNext) return;
        clearTimeout(pendingNext.timer);
        pendingNext = undefined;
    }

    function finishNext() {
        const queued = pendingNext;
        if (!queued) return;

        cancelNext();
        if (queued.video !== activeVideo || !queued.video.isConnected ||
            !queued.video.ended || queued.video.currentSrc !== queued.source ||
            location.href !== queued.url) return;

        nextVideo();
    }

    function queueNext(video) {
        if (pendingNext) return;

        log('视频结束');
        pendingNext = {
            video,
            url: location.href,
            source: video.currentSrc,
            deadline: performance.now() + NEXT_DELAY_MS,
            timer: setTimeout(finishNext, NEXT_DELAY_MS),
        };
    }

    function syncPlayer() {
        const video = getVideo();
        if (video === activeVideo) return;

        videoListeners?.abort();
        cancelNext();
        activeVideo = video;
        if (!video) return;

        log('绑定视频成功');
        videoListeners = new AbortController();
        const options = { signal: videoListeners.signal };
        hasStarted = !video.paused || video.ended;

        video.addEventListener('loadstart', () => {
            cancelNext();
            hasStarted = false;
            setSpeed(video);
        }, options);

        video.addEventListener('canplay', autoPlay, options);
        video.addEventListener('playing', () => {
            cancelNext();
            hasStarted = true;
        }, options);
        video.addEventListener('ended', () => queueNext(video), options);

        setSpeed(video);
        autoPlay();
    }

    function onPageStateChange() {
        syncPlayer();
        if (pendingNext && performance.now() >= pendingNext.deadline) {
            finishNext();
        }
        autoPlay();
    }

    function createPanel() {

        if (
            document.querySelector('#study-panel')
        ) {
            return;
        }

        const div =
            document.createElement('div');

        div.id = 'study-panel';

        div.innerHTML = `
            自动刷课运行中<br>
            1倍速记录版
        `;

        div.style.cssText = `
            position:fixed;
            right:20px;
            top:80px;
            z-index:999999;
            background:#1677ff;
            color:#fff;
            padding:10px;
            border-radius:8px;
            font-size:14px;
            line-height:1.6;
        `;

        document.body.appendChild(div);
    }

    createPanel();
    syncPlayer();

    const observer = new MutationObserver(syncPlayer);
    observer.observe(document.body, { childList: true, subtree: true });
    document.addEventListener('visibilitychange', onPageStateChange);
    document.addEventListener('resume', onPageStateChange);
    window.addEventListener('pageshow', onPageStateChange);

    log('启动成功');

})();
