(() => {
    'use strict';

    // Only stable player/chat hooks are required; their wrappers may change.
    const PLAYER = '#video-player, #injected-channel-player, [data-testid="video-player"]';
    const CHAT = '#channel-chatroom';
    const THEATRE = '[data-theatre="true"], [data-theater="true"], [data-theatre-mode="true"], [data-theater-mode="true"]';
    const STYLE_ID = 'kick-layout-swapper-addon-styles';
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
        [data-koc-order="first"] { order: -1 !important; }
        [data-koc-order="last"] { order: 1 !important; }
        [data-koc-direction="rtl"] { direction: rtl !important; }
        [data-koc-direction="ltr"] { direction: ltr !important; }

        [data-koc-chat],
        [data-koc-chat] #chatroom-messages,
        [data-koc-chat] .bg-surface-lowest,
        [data-koc-chat] .bg-surface-bg-lowest,
        [data-koc-chat] .bg-surface-bg-default,
        [data-koc-chat] .flex.flex-col.overflow-hidden {
            background-color: #000 !important;
        }
        [data-koc-chat] #chatroom-header,
        [data-koc-chat] [data-chat-entry="header"],
        [data-koc-chat] [data-testid="chatroom-header"],
        [data-koc-chat] #chatroom-footer,
        [data-koc-chat] [data-testid="chatroom-footer"],
        [data-koc-chat] #chat-input-wrapper,
        [data-koc-chat] [data-testid="chat-input"] {
            display: none !important;
        }
        /* Extra static chat UI in the updated Kick layout.
           The absolute paths are fallbacks for the two inspected controls;
           never hide the chat itself, the message list, or their ancestors. */
        :is([data-koc-chat], [data-koc-chat-pane]) :is(
            .col-span-full,
            button[class~="next:flex"],
            html > body > div:nth-of-type(2) > div:nth-of-type(4) > div:nth-of-type(2) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(2) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1),
            html > body > div:nth-of-type(2) > div:nth-of-type(4) > div:nth-of-type(2) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(2) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(2) > div:nth-of-type(1) > button:nth-of-type(1)
        ):not(#channel-chatroom, #chatroom-messages, :has(#channel-chatroom, #chatroom-messages), #chatroom-messages *) {
            display: none !important;
        }
        [data-koc-chat], [data-koc-chat] * {
            scrollbar-width: none !important;
        }
        [data-koc-chat]::-webkit-scrollbar,
        [data-koc-chat] *::-webkit-scrollbar { display: none !important; }
    `;
    (document.head || document.documentElement).appendChild(style);

    let intervalMinutes = 5;
    let layout = null;
    let styledChat = null;
    let swapped = false;
    let isTheaterMode = false;
    let nextSwap = 0;
    let lastUrl = location.href;
    let settingsRevision = 0;

    function visible(element) {
        const rect = element.getBoundingClientRect();
        const css = getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 &&
            css.display !== 'none' && css.visibility !== 'hidden';
    }

    function theatreActive(player, chat) {
        if (document.fullscreenElement) return false;
        if (player.closest(THEATRE) || chat.closest(THEATRE)) return true;

        // Some layouts expose the state on the player button instead.
        const button = document.querySelector(
            '[data-testid="video-player-theatre-mode"], [data-testid="video-player-theater-mode"]'
        );
        if (!button) return false;
        const label = [button.getAttribute('aria-label'), button.title].join(' ');
        return button.getAttribute('aria-pressed') === 'true' ||
            /(?:exit|leave|disable|close)\s+(?:theatre|theater)\s+mode/i.test(label);
    }

    function branchUnder(element, parent) {
        while (element && element.parentElement !== parent) element = element.parentElement;
        return element;
    }

    function findLayout(player, chat) {
        // Find the closest shared horizontal flex/grid container, not the
        // immediate chat parent. Never move React-owned DOM nodes.
        for (let parent = chat.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
            if (!parent.contains(player)) continue;
            const videoPane = branchUnder(player, parent);
            const chatPane = branchUnder(chat, parent);
            if (!videoPane || !chatPane || videoPane === chatPane) continue;

            const css = getComputedStyle(parent);
            const flex = /^(inline-)?flex$/.test(css.display) && /^row/.test(css.flexDirection);
            const grid = /^(inline-)?grid$/.test(css.display);
            if (!flex && !grid) continue;

            // Do not reorder navigation, channel info or other visible panes.
            const children = [...parent.children].filter(child => {
                const childCss = getComputedStyle(child);
                return childCss.position !== 'absolute' && childCss.position !== 'fixed' && visible(child);
            });
            if (children.length !== 2 || !children.includes(videoPane) || !children.includes(chatPane)) continue;

            const v = videoPane.getBoundingClientRect();
            const c = chatPane.getBoundingClientRect();
            const sideBySide = (v.right <= c.left + 2 || c.right <= v.left + 2) &&
                Math.min(v.bottom, c.bottom) - Math.max(v.top, c.top) > 0;
            if (!sideBySide) continue;

            return { parent, videoPane, chatPane, kind: flex ? 'flex' : 'grid' };
        }
        return null;
    }

    function restoreOrder() {
        if (layout) {
            for (const element of [layout.parent, layout.videoPane, layout.chatPane]) {
                element.removeAttribute('data-koc-order');
                element.removeAttribute('data-koc-direction');
            }
        }
        swapped = false;
    }

    function setChatStyle(chat) {
        if (styledChat === chat) return;
        if (styledChat) styledChat.removeAttribute('data-koc-chat');
        styledChat = chat;
        if (chat) chat.setAttribute('data-koc-chat', '');
    }

    function resetLayout() {
        if (layout) layout.chatPane.removeAttribute('data-koc-chat-pane');
        restoreOrder();
        layout = null;
        nextSwap = 0;
    }

    function stop() {
        resetLayout();
        setChatStyle(null);
        isTheaterMode = false;
    }

    function toggleSwap() {
        if (!layout) return;
        if (swapped) {
            restoreOrder();
        } else {
            const { parent, videoPane, chatPane, kind } = layout;
            if (kind === 'flex') {
                const videoOrder = Number(getComputedStyle(videoPane).order);
                const chatOrder = Number(getComputedStyle(chatPane).order);
                const videoFirst = videoOrder < chatOrder ||
                    (videoOrder === chatOrder && [...parent.children].indexOf(videoPane) < [...parent.children].indexOf(chatPane));
                videoPane.setAttribute('data-koc-order', videoFirst ? 'last' : 'first');
                chatPane.setAttribute('data-koc-order', videoFirst ? 'first' : 'last');
            } else {
                // Mirroring grid tracks also preserves their unequal widths.
                const direction = getComputedStyle(parent).direction;
                const videoDirection = getComputedStyle(videoPane).direction;
                const chatDirection = getComputedStyle(chatPane).direction;
                parent.setAttribute('data-koc-direction', direction === 'rtl' ? 'ltr' : 'rtl');
                videoPane.setAttribute('data-koc-direction', videoDirection);
                chatPane.setAttribute('data-koc-direction', chatDirection);
            }
            swapped = true;
        }
        nextSwap = Date.now() + intervalMinutes * 60 * 1000;
    }

    function reconcile() {
        if (location.href !== lastUrl) {
            lastUrl = location.href;
            stop();
        }

        const player = [...document.querySelectorAll(PLAYER)].find(visible);
        const chat = document.querySelector(CHAT);
        if (!player || !chat || !theatreActive(player, chat)) {
            stop();
            return;
        }

        isTheaterMode = true;
        setChatStyle(chat);
        const found = findLayout(player, chat);
        if (!found) {
            resetLayout();
            return;
        }

        if (!layout || found.parent !== layout.parent || found.videoPane !== layout.videoPane ||
            found.chatPane !== layout.chatPane || found.kind !== layout.kind) {
            resetLayout();
            layout = found;
            layout.chatPane.setAttribute('data-koc-chat-pane', '');
            toggleSwap();
        } else if (Date.now() >= nextSwap) {
            toggleSwap();
        }
    }

    function updateSettings(value) {
        const minutes = Number(value);
        if (!Number.isFinite(minutes) || minutes < 0.1 || minutes > 60) return false;
        if (intervalMinutes !== minutes) {
            intervalMinutes = minutes;
            if (layout) nextSwap = Date.now() + minutes * 60 * 1000;
        }
        return true;
    }

    async function loadSettings() {
        const revision = settingsRevision;
        let items;
        try {
            items = await browser.storage.sync.get({ swapInterval: 5 });
        } catch {
            try {
                items = await browser.storage.local.get({ swapInterval: 5 });
            } catch {
                items = { swapInterval: 5 };
            }
        }
        if (revision === settingsRevision) updateSettings(items.swapInterval);
    }

    if (typeof browser !== 'undefined' && browser.runtime) {
        loadSettings();
        browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
            if (request.action === 'updateSettings') {
                settingsRevision++;
                sendResponse({ success: updateSettings(request.swapInterval) });
            } else if (request.action === 'getTheaterStatus') {
                reconcile();
                sendResponse({ isTheaterMode, isSwapping: layout !== null, currentInterval: intervalMinutes });
            }
        });
    }

    // One bounded polling loop handles SPA navigation, late hydration, theater
    // transitions and replaced chat/player wrappers without observing chat spam.
    reconcile();
    setInterval(reconcile, 500);
    document.addEventListener('fullscreenchange', reconcile);
    window.addEventListener('pagehide', stop);
    window.addEventListener('pageshow', reconcile);
})();
