// Background service worker - Main entry point
// Handles extension lifecycle, tab tracking, message routing, and settings

const DEBUG = true;
function debugLog(...args) { if (DEBUG) console.log(...args); }
function debugError(...args) { if (DEBUG) console.error(...args); }

// ============================================
// SETTINGS MANAGEMENT
// ============================================

const SETTINGS_KEY = 'pabSettings';
const DEFAULT_SETTINGS = {
  extensionMode: 'popup',
  popupDisplayMode: 'view',
};

const POPUP_PATH = 'src/ui/popup.html';

/**
 * Load settings and apply popup behavior based on extensionMode
 */
function applyExtensionMode() {
  chrome.storage.local.get(SETTINGS_KEY, (result) => {
    const stored = result[SETTINGS_KEY];
    const settings = { ...DEFAULT_SETTINGS, ...(stored || {}) };

    if (settings.extensionMode === 'download') {
      // No popup - onClicked will fire
      chrome.action.setPopup({ popup: '' });
      debugLog('[PAB Background] Extension mode: download (popup disabled)');
    } else {
      // Show popup on icon click
      chrome.action.setPopup({ popup: POPUP_PATH });
      debugLog('[PAB Background] Extension mode: popup (popup enabled)');
    }
  });
}

// Apply settings on service worker startup
applyExtensionMode();

// Listen for settings changes to update popup behavior dynamically
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes[SETTINGS_KEY]) {
    debugLog('[PAB Background] Settings changed, reapplying extension mode');
    applyExtensionMode();
  }
});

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

/**
 * Scrape data and trigger download (for extensionMode = 'download')
 * Shows progress notification on the page
 * @param {number} tabId - The active tab ID
 */
async function scrapeAndDownload(tabId) {
  try {
    // Show progress overlay on the page
    await chrome.scripting.executeScript({
      target: { tabId },
      func: injectProgressOverlay
    });

    // Update badge to show progress
    chrome.action.setBadgeText({ text: '⏳', tabId });
    chrome.action.setBadgeBackgroundColor({ color: '#2196F3', tabId });

    // Inject xlsx library first
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['src/utils/xlsx-js-style.full.min.js']
    });

    // Update progress
    await chrome.scripting.executeScript({
      target: { tabId },
      func: updateProgress,
      args: ['scraping', 'Scraping data...']
    });

    // Content script is already loaded by manifest.json on *.ac.uk/* pages
    // No need to inject it again — just send the message

    // Trigger scrape + export via message
    chrome.tabs.sendMessage(tabId, { action: 'scrapeAndExport' }, (response) => {
      if (chrome.runtime.lastError) {
        // Content script not loaded — inject it and retry
        debugLog('[PAB Background] Content script not loaded, injecting and retrying...');
        chrome.scripting.executeScript({
          target: { tabId },
          files: ['src/utils/xlsx-js-style.full.min.js', 'src/content/content.js']
        }, () => {
          chrome.tabs.sendMessage(tabId, { action: 'scrapeAndExport' }, (retryResponse) => {
            handleScrapeExportResponse(tabId, retryResponse);
          });
        });
        return;
      }
      handleScrapeExportResponse(tabId, response);
    });
  } catch (error) {
    debugError('[PAB Background] Error in scrapeAndDownload:', error);
    chrome.action.setBadgeText({ text: '❌', tabId });
    chrome.action.setBadgeBackgroundColor({ color: '#f44336', tabId });
    chrome.scripting.executeScript({
      target: { tabId },
      func: updateProgress,
      args: ['error', 'Error: ' + error.message]
    }).catch(() => {});
    setTimeout(() => {
      chrome.action.setBadgeText({ text: '', tabId });
    }, 5000);
  }
}

/**
 * Handle scrapeAndExport response — update progress overlay and badge
 */
function handleScrapeExportResponse(tabId, response) {
  if (response && response.success) {
    chrome.scripting.executeScript({
      target: { tabId },
      func: updateProgress,
      args: ['done', 'Download complete: ' + (response.fileName || 'file.xlsx')]
    });
    chrome.action.setBadgeText({ text: '✅', tabId });
    chrome.action.setBadgeBackgroundColor({ color: '#4CAF50', tabId });
    debugLog('[PAB Background] Scrape and export complete');
  } else {
    const errorMsg = response?.error || 'Unknown error';
    chrome.scripting.executeScript({
      target: { tabId },
      func: updateProgress,
      args: ['error', 'Error: ' + errorMsg]
    });
    chrome.action.setBadgeText({ text: '❌', tabId });
    chrome.action.setBadgeBackgroundColor({ color: '#f44336', tabId });
    debugError('[PAB Background] Scrape and export failed:', errorMsg);
  }

  // Clear badge after 5 seconds
  setTimeout(() => {
    chrome.action.setBadgeText({ text: '', tabId });
  }, 5000);
}

/**
 * Inject progress overlay into the page
 */
function injectProgressOverlay() {
  // Remove existing overlay if any
  const existing = document.getElementById('pab-progress-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'pab-progress-overlay';
  overlay.innerHTML = `
    <div class="pab-progress-card">
      <div class="pab-progress-header">
        <span class="pab-progress-icon">⏳</span>
        <span class="pab-progress-title">PAB Excel Exporter</span>
      </div>
      <div class="pab-progress-body">
        <div class="pab-progress-status" id="pab-status">Preparing...</div>
        <div class="pab-progress-bar">
          <div class="pab-progress-fill" id="pab-fill"></div>
        </div>
      </div>
    </div>
  `;

  const style = document.createElement('style');
  style.textContent = `
    #pab-progress-overlay {
      position: fixed; top: 16px; right: 16px; z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .pab-progress-card {
      background: #fff; border-radius: 12px; padding: 16px; min-width: 280px;
      box-shadow: 0 4px 24px rgba(0,0,0,0.15); border: 1px solid #e0e0e0;
    }
    .pab-progress-header {
      display: flex; align-items: center; gap: 8px; margin-bottom: 12px;
    }
    .pab-progress-icon { font-size: 20px; }
    .pab-progress-title { font-weight: 600; font-size: 14px; color: #1F3864; }
    .pab-progress-status { font-size: 13px; color: #555; margin-bottom: 8px; }
    .pab-progress-bar {
      height: 6px; background: #e0e0e0; border-radius: 3px; overflow: hidden;
    }
    .pab-progress-fill {
      height: 100%; width: 0%; background: #2196F3; border-radius: 3px;
      transition: width 0.3s ease, background 0.3s ease;
    }
    .pab-progress-fill.done { background: #4CAF50; width: 100%; }
    .pab-progress-fill.error { background: #f44336; width: 100%; }
    .pab-progress-fill.scraping { width: 33%; }
    .pab-progress-fill.downloading { width: 66%; }
  `;

  document.head.appendChild(style);
  document.body.appendChild(overlay);
}

/**
 * Update progress overlay
 */
function updateProgress(state, message) {
  const statusEl = document.getElementById('pab-status');
  const fillEl = document.getElementById('pab-fill');
  const iconEl = document.querySelector('.pab-progress-icon');

  if (statusEl) statusEl.textContent = message;
  if (fillEl) {
    fillEl.className = 'pab-progress-fill';
    if (state === 'done') fillEl.classList.add('done');
    else if (state === 'error') fillEl.classList.add('error');
    else if (state === 'scraping') fillEl.classList.add('scraping');
    else if (state === 'downloading') fillEl.classList.add('downloading');
  }
  if (iconEl) {
    if (state === 'done') iconEl.textContent = '✅';
    else if (state === 'error') iconEl.textContent = '❌';
    else if (state === 'downloading') iconEl.textContent = '📥';
    else iconEl.textContent = '⏳';
  }

  // Auto-remove after 5 seconds when done or error
  if (state === 'done' || state === 'error') {
    setTimeout(() => {
      const overlay = document.getElementById('pab-progress-overlay');
      if (overlay) overlay.remove();
    }, 5000);
  }
}

chrome.action.onClicked.addListener(async (tab) => {
  currentTabId = tab.id;

  // Check extension mode to determine behavior
  chrome.storage.local.get(SETTINGS_KEY, (result) => {
    const stored = result[SETTINGS_KEY];
    const settings = { ...DEFAULT_SETTINGS, ...(stored || {}) };

    if (settings.extensionMode === 'download') {
      // Download mode: scrape and export immediately
      scrapeAndDownload(tab.id);
    } else {
      // Popup mode: inject scripts for when popup opens
      // (popup will trigger scrape/export via its own buttons)
      scrapeAndDownload(tab.id);
    }
  });
});

console.log('[PAB Background] Service worker loaded');
