// Message handler - Routes messages between background, popup, and content scripts
// Central hub for all inter-component communication

/**
 * Handle messages from popup and content scripts
 * Routes to appropriate handlers based on action type
 * @param {Object} message - Message object with action and payload
 * @param {Object} sender - Message sender info
 * @param {Function} sendResponse - Callback to send response
 * @returns {boolean} True if response is async
 */
function handleMessage(message, sender, sendResponse) {
    console.log('[Message Handler] Received message:', message.action);
    
    switch (message.action) {
        case 'getTabId':
            handleGetTabId(sendResponse);
            return true;
            
        case 'download':
            handleDownload(message, sendResponse);
            return true;
            
        case 'scrapeData':
            handleScrapeData(message, sender, sendResponse);
            return true;
            
        case 'exportToExcel':
            handleExportToExcel(message, sender, sendResponse);
            return true;
            
        case 'saveData':
            handleSaveData(message, sendResponse);
            return true;
            
        case 'loadData':
            handleLoadData(message, sendResponse);
            return true;
            
        case 'clearData':
            handleClearData(message, sendResponse);
            return true;
            
        default:
            console.warn('[Message Handler] Unknown action:', message.action);
            sendResponse({ success: false, error: 'unknown_action' });
            return false;
    }
}

/**
 * Get current active tab ID
 */
function handleGetTabId(sendResponse) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
            console.log('[Message Handler] getTabId returning:', tabs[0].id, 'URL:', tabs[0].url);
            sendResponse({ tabId: tabs[0].id, url: tabs[0].url });
        } else {
            console.log('[Message Handler] getTabId returning null - no active tab');
            sendResponse({ tabId: null });
        }
    });
}

/**
 * Handle download request
 */
function handleDownload(message, sendResponse) {
    console.log('[Message Handler] download action received, filename:', message.filename);
    chrome.downloads.download({
        url: message.url,
        filename: message.filename,
        saveAs: true
    }, (downloadId) => {
        if (chrome.runtime.lastError) {
            console.error('[Message Handler] Download error:', chrome.runtime.lastError);
            sendResponse({ success: false, error: chrome.runtime.lastError.message });
        } else {
            console.log('[Message Handler] Download started, ID:', downloadId);
            sendResponse({ success: true, downloadId });
        }
    });
}

/**
 * Handle scrape data request - forwards to content script
 */
function handleScrapeData(message, sender, sendResponse) {
    // Get current tab
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (!tabs[0] || !tabs[0].id) {
            sendResponse({ success: false, error: 'No active tab' });
            return;
        }
        
        const tabId = tabs[0].id;
        
        // Forward to content script
        chrome.tabs.sendMessage(tabId, { action: 'scrapeData' }, (response) => {
            if (chrome.runtime.lastError) {
                console.error('[Message Handler] Tab message error:', chrome.runtime.lastError);
                sendResponse({ success: false, error: chrome.runtime.lastError.message });
            } else {
                sendResponse(response);
            }
        });
    });
}

/**
 * Handle export to Excel request - forwards to content script
 */
function handleExportToExcel(message, sender, sendResponse) {
    // Get current tab
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (!tabs[0] || !tabs[0].id) {
            sendResponse({ success: false, error: 'No active tab' });
            return;
        }
        
        const tabId = tabs[0].id;
        
        // Forward to content script
        chrome.tabs.sendMessage(tabId, { action: 'exportToExcel' }, (response) => {
            if (chrome.runtime.lastError) {
                console.error('[Message Handler] Tab message error:', chrome.runtime.lastError);
                sendResponse({ success: false, error: chrome.runtime.lastError.message });
            } else {
                sendResponse(response);
            }
        });
    });
}

/**
 * Handle save data to storage request
 */
function handleSaveData(message, sendResponse) {
    chrome.storage.local.set({ pabData: message.data }, () => {
        if (chrome.runtime.lastError) {
            sendResponse({ success: false, error: chrome.runtime.lastError.message });
        } else {
            console.log('[Message Handler] Data saved:', message.data?.total_students, 'students');
            sendResponse({ success: true });
        }
    });
}

/**
 * Handle load data from storage request
 */
function handleLoadData(message, sendResponse) {
    chrome.storage.local.get(['pabData'], (result) => {
        if (chrome.runtime.lastError) {
            sendResponse({ success: false, error: chrome.runtime.lastError.message });
        } else {
            const data = result.pabData;
            console.log('[Message Handler] Data loaded:', data ? `${data.total_students} students` : 'no data');
            sendResponse({ success: true, data });
        }
    });
}

/**
 * Handle clear data from storage request
 */
function handleClearData(message, sendResponse) {
    chrome.storage.local.remove('pabData', () => {
        if (chrome.runtime.lastError) {
            sendResponse({ success: false, error: chrome.runtime.lastError.message });
        } else {
            console.log('[Message Handler] Data cleared');
            sendResponse({ success: true });
        }
    });
}

// Export for global use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        handleMessage,
    };
}
