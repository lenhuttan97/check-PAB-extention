chrome.runtime.onInstalled.addListener(() => {
  console.log('[PAB Background] PAB Excel Exporter installed');
});

chrome.runtime.onSuspend.addListener(() => {
  chrome.storage.local.remove('pabData', () => {
    console.log('[PAB Background] Data cleared on extension suspend');
  });
});

let currentTabId = null;

// Xóa data khi đóng tab PAB
chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
  if (tabId === currentTabId) {
    console.log('[PAB Background] PAB tab closed, clearing storage');
    chrome.storage.local.remove('pabData');
    currentTabId = null;
  }
});

// Track active tab
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  currentTabId = activeInfo.tabId;
  console.log('[PAB Background] Tab activated:', currentTabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active) {
    currentTabId = tabId;
    console.log('[PAB Background] Tab updated:', currentTabId);
  }
});

// Always get current active tab when queried
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getTabId') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        currentTabId = tabs[0].id;
        console.log('[PAB Background] getTabId returning:', tabs[0].id, 'URL:', tabs[0].url);
        sendResponse({ tabId: tabs[0].id, url: tabs[0].url });
      } else {
        console.log('[PAB Background] getTabId returning null - no active tab');
        sendResponse({ tabId: null });
      }
    });
    return true;
  }

  if (message.action === 'download') {
    console.log('[PAB Background] download action received, filename:', message.filename);
    chrome.downloads.download({
      url: message.url,
      filename: message.filename,
      saveAs: true
    }, (downloadId) => {
      if (chrome.runtime.lastError) {
        console.error('[PAB Background] Download error:', chrome.runtime.lastError);
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
      } else {
        console.log('[PAB Background] Download started, ID:', downloadId);
        sendResponse({ success: true, downloadId });
      }
    });
    return true;
  }

  if (message.action === 'scrapeData' || message.action === 'exportToExcel') {
    if (currentTabId) {
      chrome.tabs.sendMessage(currentTabId, message, (response) => {
        if (chrome.runtime.lastError) {
          console.error('Tab message error:', chrome.runtime.lastError);
          sendResponse({ success: false, error: chrome.runtime.lastError.message });
        } else {
          sendResponse(response);
        }
      });
    } else {
      sendResponse({ success: false, error: 'No active tab' });
    }
    return true;
  }
});

chrome.action.onClicked.addListener(async (tab) => {
  currentTabId = tab.id;
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['src/utils/xlsx-js-style.full.min.js']
    });
    
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['src/content/content.js']
    });
  } catch (error) {
    console.error('Error executing script:', error);
  }
});
