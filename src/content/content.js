(function() {
'use strict';
console.log('[PAB Extension] Content script loaded');

// ============================================
// WORKFLOW HELPERS
// ============================================

/**
 * Scrape data from page and save to storage
 * @param {boolean} loadFullData - Whether to click load full data first
 * @returns {Promise<{data: Object, loadResult: Object|null}>}
 */
function scrapeAndSave(loadFullData = true) {
  const scrape = loadFullData
    ? clickLoadFullData().catch((err) => {
        debugError('[PAB Content][LoadFullData] Unexpected error:', err);
        return null;
      })
    : Promise.resolve(null);

  return scrape.then((loadResult) => {
    if (loadResult) {
      debugLog('[PAB Content][LoadFullData] Result:', JSON.stringify(loadResult));
    }
    const data = extractAllData();
    return new Promise((resolve) => {
      chrome.storage.local.set({ pabData: data }, () => {
        if (chrome.runtime.lastError) {
          resolve({ success: false, error: chrome.runtime.lastError.message });
        } else {
          debugLog('[PAB Content] Data scraped:', data.total_students, 'students');
          resolve({ success: true, data, loadResult });
        }
      });
    });
  });
}

/**
 * Build Excel from data and trigger download
 * @param {Object} data - Scraped data object
 * @param {boolean} clearAfter - Whether to clear storage after download
 * @param {Function} sendResponse - Chrome message sendResponse callback
 */
function buildAndDownload(data, clearAfter, sendResponse) {
  const fileName = buildFileName(data.pab_code, data.board_date);
  const wb = buildWorkbook(data);

  let wbout;
  try {
    wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'base64', cellStyles: true });
  } catch (xlsxError) {
    debugError('[PAB Content] XLSX write error:', xlsxError);
    sendResponse({ success: false, error: 'xlsx_write_failed' });
    return;
  }

  const url = 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,' + wbout;

  debugLog('[PAB Content] Sending download, filename:', fileName);
  chrome.runtime.sendMessage({
    action: 'download',
    url: url,
    filename: `${fileName}.xlsx`
  }, (response) => {
    if (chrome.runtime.lastError) {
      debugError('[PAB Content] download error:', chrome.runtime.lastError);
      sendResponse({ success: false, error: chrome.runtime.lastError.message });
    } else {
      if (clearAfter) {
        clearStoredData();
        debugLog('[PAB Content] Data cleared after download');
      }
      sendResponse({ success: true, fileName });
    }
  });
}

// ============================================
// MAIN WORKFLOW - MESSAGE HANDLERS
// ============================================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'scrapeData') {
    scrapeAndSave(true).then((result) => {
      sendResponse(result);
    });
    return true;
  }

  if (message.action === 'scrapeAndExport') {
    debugLog('[PAB Content] scrapeAndExport called');

    scrapeAndSave(true).then((result) => {
      if (!result.success) {
        sendResponse(result);
        return;
      }

      debugLog('[PAB Content] Scrape complete, building Excel');
      buildAndDownload(result.data, true, sendResponse);
    });
    return true;
  }

  if (message.action === 'exportToExcel') {
    debugLog('[PAB Content] exportToExcel called');

    chrome.storage.local.get(['pabData'], (result) => {
      const data = result.pabData;

      if (!data || !data.students || data.students.length === 0) {
        debugError('[PAB Content] exportToExcel - no data in storage');
        sendResponse({ success: false, error: 'no_data' });
        return;
      }

      debugLog('[PAB Content] Loaded data from storage, students:', data.students.length);
      buildAndDownload(data, true, sendResponse);
    });
    return true;
  }
});
})();
