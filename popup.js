document.addEventListener('DOMContentLoaded', function() {
    const swapIntervalInput = document.getElementById('swapInterval');
    const saveBtn = document.getElementById('saveBtn');
    const resetBtn = document.getElementById('resetBtn');
    const statusDiv = document.getElementById('status');
    const savedIndicator = document.getElementById('savedIndicator');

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
        swapIntervalInput.value = items.swapInterval;
    });

    function updateStatus() {
        browser.tabs.query({active: true, currentWindow: true}).then(function(tabs) {
            const currentTab = tabs[0];
            
            if (currentTab.url && currentTab.url.includes('kick.com')) {
                browser.tabs.sendMessage(currentTab.id, {action: 'getTheaterStatus'})
                    .then(function(response) {
                        if (response && response.isTheaterMode) {
                            statusDiv.textContent = '🎭 Theater mode: Active (Swapping enabled)';
                            statusDiv.className = 'status active';
                        } else {
                            statusDiv.textContent = '🎭 Theater mode: Inactive (Waiting...)';
                            statusDiv.className = 'status inactive';
                        }
                    })
                    .catch(function(error) {
                        statusDiv.textContent = '📺 On Kick.com (Loading...)';
                        statusDiv.className = 'status inactive';
                    });
            } else {
                statusDiv.textContent = '❌ Not on Kick.com';
                statusDiv.className = 'status inactive';
            }
        });
    }

    updateStatus();
    const statusInterval = setInterval(updateStatus, 1000);

    function showSavedIndicator() {
        savedIndicator.classList.add('show');
        setTimeout(() => {
            savedIndicator.classList.remove('show');
        }, 2000);
    }

    saveBtn.addEventListener('click', function() {
        const swapInterval = parseFloat(swapIntervalInput.value);
        
        if (swapInterval < 0.1 || swapInterval > 60) {
            alert('Please enter a value between 0.1 and 60 minutes');
            return;
        }

        const saveToStorage = async () => {
            try {
                await browser.storage.sync.set({ swapInterval: swapInterval });
                return true;
            } catch (syncError) {
                try {
                    await browser.storage.local.set({ swapInterval: swapInterval });
                    return true;
                } catch (localError) {
                    throw localError;
                }
            }
        };
        
        saveToStorage().then(function() {
            browser.tabs.query({url: "*://kick.com/*"}).then(function(tabs) {
                tabs.forEach(function(tab, index) {
                    browser.tabs.sendMessage(tab.id, {
                        action: 'updateSettings',
                        swapInterval: swapInterval
                    }).then(function(response) {}).catch(function(error) {});
                });
            });
            
            showSavedIndicator();
        }).catch(function(error) {});
    });

    resetBtn.addEventListener('click', function() {
        swapIntervalInput.value = 5;
        
        browser.storage.sync.set({
            swapInterval: 5
        }).then(function() {
            browser.tabs.query({url: "*://kick.com/*"}).then(function(tabs) {
                tabs.forEach(function(tab) {
                    browser.tabs.sendMessage(tab.id, {
                        action: 'updateSettings',
                        swapInterval: 5
                    }).catch(() => {});
                });
            });
            
            showSavedIndicator();
        });
    });

    let saveTimeout;
    swapIntervalInput.addEventListener('input', function() {
        clearTimeout(saveTimeout);
        saveTimeout = setTimeout(() => {
            saveBtn.click();
        }, 1000);
    });

    window.addEventListener('beforeunload', function() {
        clearInterval(statusInterval);
    });
});