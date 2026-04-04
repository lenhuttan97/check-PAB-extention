// Background service worker - Main entry point
// Handles extension lifecycle, tab tracking, and message routing

const DEBUG = true;
function debugLog(...args) { if (DEBUG) console.log(...args); }
function debugError(...args) { if (DEBUG) console.error(...args); }

// ============================================
// EXTENSION LIFECYCLE
// ============================================

// Note: onSuspend is NOT reliable - it may not fire before service worker termination.
// This is a best-effort cleanup. For critical data, use chrome.storage.session instead.
chrome.runtime.onSuspend.addListener(() => {
    chrome.storage.local.remove('pabData', () => {
        debugLog('[PAB Background] Data cleared on extension suspend (best-effort)');
    });
});

// ============================================
// TAB TRACKING
// ============================================

let currentTabId = null;

// Clear data when PAB tab is closed
chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
    if (tabId === currentTabId) {
        debugLog('[PAB Background] PAB tab closed, clearing storage');
        chrome.storage.local.remove('pabData');
        currentTabId = null;
    }
});

// Track active tab
chrome.tabs.onActivated.addListener(async (activeInfo) => {
    currentTabId = activeInfo.tabId;
    debugLog('[PAB Background] Tab activated:', currentTabId);
});

// Update on tab navigation
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' && tab.active) {
        currentTabId = tabId;
        debugLog('[PAB Background] Tab updated:', currentTabId);
    }
});

// ============================================
// MESSAGE HANDLING
// ============================================

// Import message handler
// In MV3, we define the handler inline since modules aren't supported in service workers

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    debugLog('[PAB Background] Message received:', message.action);
    
    switch (message.action) {
        case 'getTabId':
            handleGetTabId(sendResponse);
            return true;
            
        case 'download':
            handleDownload(message, sendResponse);
            return true;
            
        case 'scrapeData':
        case 'exportToExcel':
            handleForwardToContent(message, sendResponse);
            return true;
            
        default:
            console.warn('[PAB Background] Unknown action:', message.action);
            sendResponse({ success: false, error: 'unknown_action' });
            return false;
    }
});

/**
 * Get current active tab ID
 */
function handleGetTabId(sendResponse) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
            currentTabId = tabs[0].id;
            debugLog('[PAB Background] getTabId returning:', tabs[0].id, 'URL:', tabs[0].url);
            sendResponse({ tabId: tabs[0].id, url: tabs[0].url });
        } else {
            debugLog('[PAB Background] getTabId returning null - no active tab');
            sendResponse({ tabId: null });
        }
    });
}

/**
 * Handle download request
 */
function handleDownload(message, sendResponse) {
    debugLog('[PAB Background] download action received, filename:', message.filename);
    chrome.downloads.download({
        url: message.url,
        filename: message.filename,
        saveAs: true
    }, (downloadId) => {
        if (chrome.runtime.lastError) {
            debugError('[PAB Background] Download error:', chrome.runtime.lastError);
            sendResponse({ success: false, error: chrome.runtime.lastError.message });
        } else {
            debugLog('[PAB Background] Download started, ID:', downloadId);
            sendResponse({ success: true, downloadId });
        }
    });
}

/**
 * Forward message to content script
 */
function handleForwardToContent(message, sendResponse) {
    if (currentTabId) {
        chrome.tabs.sendMessage(currentTabId, message, (response) => {
            if (chrome.runtime.lastError) {
                debugError('[PAB Background] Tab message error:', chrome.runtime.lastError);
                sendResponse({ success: false, error: chrome.runtime.lastError.message });
            } else {
                sendResponse(response);
            }
        });
    } else {
        sendResponse({ success: false, error: 'No active tab' });
    }
}

// ============================================
// ACTION BUTTON CLICK
// ============================================

chrome.action.onClicked.addListener(async (tab) => {
    currentTabId = tab.id;
    try {
        // Inject xlsx library first
        await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['src/utils/xlsx-js-style.full.min.js']
        });
        
        // Then inject content script
        await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['src/content/content.js']
        });
    } catch (error) {
        debugError('[PAB Background] Error executing script:', error);
    }
});

console.log('[PAB Background] Service worker loaded');
