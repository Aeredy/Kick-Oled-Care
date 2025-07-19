browser.runtime.onInstalled.addListener(function(details) {
    if (details.reason === 'install') {
        browser.storage.sync.set({
            swapInterval: 5
        });
        
        browser.notifications.create({
            type: 'basic',
            iconUrl: 'icon48.png',
            title: 'Kick Layout Swapper Installed!',
            message: 'Click the addon icon to customize settings. Only works in theater mode on Kick.com'
        }).catch(() => {});
    }
});

browser.browserAction.onClicked.addListener(function(tab) {
    if (!tab.url || !tab.url.includes('kick.com')) {
        browser.notifications.create({
            type: 'basic',
            iconUrl: 'icon48.png',
            title: 'Kick Layout Swapper',
            message: 'This addon only works on Kick.com. Please navigate to a Kick stream first.'
        }).catch(() => {});
    }
});

browser.tabs.onUpdated.addListener(function(tabId, changeInfo, tab) {
    if (changeInfo.status === 'complete' && tab.url && tab.url.includes('kick.com')) {
        browser.tabs.executeScript(tabId, {
            file: 'content.js'
        }).catch(() => {});
    }
});

browser.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    return true;
});