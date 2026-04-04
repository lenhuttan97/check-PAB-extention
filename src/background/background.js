chrome.runtime.onInstalled.addListener(() => {
  console.log('PAB Excel Exporter installed');
});

chrome.runtime.onSuspend.addListener(() => {
  chrome.storage.local.remove('pabData', () => {
    console.log('Data cleared on extension suspend');
  });
});

let currentTabId = null;

chrome.tabs.onActivated.addListener(async (activeInfo) => {
  currentTabId = activeInfo.tabId;
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active) {
    currentTabId = tabId;
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getTabId') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        currentTabId = tabs[0].id;
        sendResponse({ tabId: tabs[0].id });
      } else {
        sendResponse({ tabId: null });
      }
    });
    return true;
  }

  if (message.action === 'download') {
    chrome.downloads.download({
      url: message.url,
      filename: message.filename,
      saveAs: true
    }, (downloadId) => {
      if (chrome.runtime.lastError) {
        console.error('Download error:', chrome.runtime.lastError);
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
      } else {
        console.log('Download started:', downloadId);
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
