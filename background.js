// The manifest injects content.js exactly once per document.
browser.runtime.onInstalled.addListener(async ({ reason }) => {
    if (reason !== 'install') return;
    try {
        await browser.storage.sync.set({ swapInterval: 5 });
    } catch {
        await browser.storage.local.set({ swapInterval: 5 });
    }
});
