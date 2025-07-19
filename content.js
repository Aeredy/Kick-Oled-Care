// Content script for Kick Layout Swapper Firefox addon
(function() {
    'use strict';

    let SWAP_INTERVAL_MINUTES = 5;
    let SWAP_INTERVAL_MS = SWAP_INTERVAL_MINUTES * 60 * 1000;

    let swapInterval = null;
    let isCurrentlySwapped = false;
    let isTheaterMode = false;
    let styleElement = null;

    function loadSettings() {
        if (typeof browser !== 'undefined' && browser.storage) {
            const loadFromStorage = async () => {
                try {
                    const items = await browser.storage.sync.get({ swapInterval: 5 });
                    return items;
                } catch (syncError) {
                    try {
                        const items = await browser.storage.local.get({ swapInterval: 5 });
                        return items;
                    } catch (localError) {
                        return { swapInterval: 5 };
                    }
                }
            };

            loadFromStorage().then(function(items) {
                updateSettings(items.swapInterval);
            });
        }
    }

    function updateSettings(newInterval) {
        SWAP_INTERVAL_MINUTES = newInterval;
        SWAP_INTERVAL_MS = SWAP_INTERVAL_MINUTES * 60 * 1000;
        
        if (swapInterval && isTheaterMode) {
            stopSwapInterval();
            startSwapInterval();
        }
    }

    function checkTheaterMode() {
        const mainElement = document.querySelector('main[data-theatre-mode-container="true"]');
        const isTheater = mainElement && mainElement.closest('[data-theatre="true"]') !== null;
        
        if (isTheater !== isTheaterMode) {
            isTheaterMode = isTheater;
            
            if (isTheaterMode) {
                startSwapInterval();
            } else {
                stopSwapInterval();
                if (isCurrentlySwapped) {
                    performSwap();
                }
            }
        }
        
        return isTheaterMode;
    }

    function createStyleElement() {
        if (styleElement) {
            styleElement.remove();
        }
        
        styleElement = document.createElement('style');
        styleElement.id = 'kick-layout-swapper-addon-styles';
        styleElement.textContent = `
            .min-h-\\[38px\\] {
                display: none !important;
            }
            
            #channel-chatroom > div:nth-child(2) > div:nth-child(1),
            #chatroom-footer {
                display: none !important;
            }
            
            #channel-chatroom,
            #channel-chatroom .bg-surface-lower,
            #channel-chatroom .flex.flex-col.overflow-hidden {
                background-color: #000000 !important;
            }
            
            #channel-chatroom,
            #channel-chatroom *,
            #channel-chatroom .overflow-y-auto,
            #channel-chatroom .overflow-auto {
                scrollbar-width: none !important;
                -ms-overflow-style: none !important;
            }
            
            #channel-chatroom::-webkit-scrollbar,
            #channel-chatroom *::-webkit-scrollbar {
                display: none !important;
            }
        `;
        
        document.head.appendChild(styleElement);
    }

    function removeStyleElement() {
        if (styleElement) {
            styleElement.remove();
            styleElement = null;
        }
    }

    function performSwap() {
        const mainContainer = document.querySelector('.bg-surface-lower.flex.lg\\:flex-1.lg\\:overflow-hidden');
        
        if (!mainContainer) {
            return false;
        }

        const videoMain = mainContainer.querySelector('main[data-theatre-mode-container="true"]');
        const chatDiv = mainContainer.querySelector('#channel-chatroom');

        if (!videoMain || !chatDiv) {
            return false;
        }

        if (isCurrentlySwapped) {
            videoMain.style.order = '1';
            chatDiv.style.order = '2';
        } else {
            videoMain.style.order = '2';
            chatDiv.style.order = '1';
        }

        isCurrentlySwapped = !isCurrentlySwapped;
        return true;
    }

    function startSwapInterval() {
        if (swapInterval) {
            clearInterval(swapInterval);
        }

        createStyleElement();
        
        setTimeout(() => {
            performSwap();
        }, 1000);

        swapInterval = setInterval(() => {
            if (checkTheaterMode()) {
                performSwap();
            }
        }, SWAP_INTERVAL_MS);
    }

    function stopSwapInterval() {
        if (swapInterval) {
            clearInterval(swapInterval);
            swapInterval = null;
        }

        removeStyleElement();
    }

    if (typeof browser !== 'undefined' && browser.runtime) {
        browser.runtime.onMessage.addListener(function(request, sender, sendResponse) {
            if (request.action === 'updateSettings') {
                updateSettings(request.swapInterval);
                sendResponse({success: true});
                return true;
            } else if (request.action === 'getTheaterStatus') {
                checkTheaterMode();
                const response = {
                    isTheaterMode: isTheaterMode,
                    isSwapping: swapInterval !== null,
                    currentInterval: SWAP_INTERVAL_MINUTES
                };
                sendResponse(response);
                return true;
            }
            
            return true;
        });
    }

    function init() {
        loadSettings();
        checkTheaterMode();
        setInterval(checkTheaterMode, 1000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    let lastUrl = location.href;
    new MutationObserver(() => {
        const url = location.href;
        if (url !== lastUrl) {
            lastUrl = url;
            isCurrentlySwapped = false;
            isTheaterMode = false;
            stopSwapInterval();
            setTimeout(init, 1000);
        }
    }).observe(document, {subtree: true, childList: true});

    window.addEventListener('beforeunload', () => {
        stopSwapInterval();
    });

})();