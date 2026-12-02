// ==UserScript==
// @name         BNU学习空间自动刷课（1倍速稳定版）
// @namespace    bnu-study
// @version      5.0
// @match        https://spoc.bnu.edu.cn/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {

    'use strict';

    const SPEED = 1;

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

    function autoPlay(video) {

        if (!video) return;

        if (
            video.paused &&
            !video.ended &&
            video.readyState === 4
        ) {

            video.play().catch(() => {});

        }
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

    function bindVideo(video) {

        if (!video) return;

        if (video.dataset.autobound) return;

        video.dataset.autobound = '1';

        log('绑定视频成功');

        setSpeed(video);

        video.addEventListener(
            'loadedmetadata',
            () => {

                setTimeout(() => {

                    video.play().catch(() => {});

                }, 3000);

            }
        );

        video.addEventListener(
            'ended',
            () => {

                log('视频结束');

                // 给服务器足够时间记录完成度
                setTimeout(() => {

                    nextVideo();

                }, 15000);

            }
        );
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

    let lastUrl = location.href;

    setInterval(() => {

        const video = getVideo();

        if (!video) return;

        bindVideo(video);

        setSpeed(video);

    }, 5000);

    setInterval(() => {

        const video = getVideo();

        if (!video) return;

        autoPlay(video);

    }, 10000);

    setInterval(() => {

        if (location.href !== lastUrl) {

            lastUrl = location.href;

            log('页面切换');

            setTimeout(() => {

                const video = getVideo();

                if (!video) return;

                bindVideo(video);

                setSpeed(video);

            }, 5000);
        }

    }, 2000);

    createPanel();

    log('启动成功');

})();
