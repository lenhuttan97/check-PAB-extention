(function() {
'use strict';
console.log('[PAB Extension] Content script loaded');

// ============================================
// MAIN WORKFLOW - MESSAGE HANDLERS
// ============================================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'scrapeData') {
    clickLoadFullData().then((loadResult) => {
      debugLog('[PAB Content][LoadFullData] Result:', JSON.stringify(loadResult));
      const data = extractAllData();
      chrome.storage.local.set({ pabData: data }, () => {
        if (chrome.runtime.lastError) {
          sendResponse({ success: false, error: chrome.runtime.lastError.message });
        } else {
          debugLog('Data scraped:', data.total_students, 'students');
          sendResponse({ success: true, data, loadFullData: loadResult });
        }
      });
    }).catch((err) => {
      debugError('[PAB Content][LoadFullData] Unexpected error:', err);
      const data = extractAllData();
      chrome.storage.local.set({ pabData: data }, () => {
        if (chrome.runtime.lastError) {
          sendResponse({ success: false, error: chrome.runtime.lastError.message });
        } else {
          sendResponse({ success: true, data });
        }
      });
    });
    return true;
  }

  if (message.action === 'exportToExcel') {
    debugLog('[PAB Content] exportToExcel called');

    // Read data from storage (already scraped by scrapeData action)
    chrome.storage.local.get(['pabData'], (result) => {
      const data = result.pabData;

      if (!data || !data.students || data.students.length === 0) {
        debugError('[PAB Content] exportToExcel - no data in storage');
        sendResponse({ success: false, error: 'no_data' });
        return;
      }

      debugLog('[PAB Content] Loaded data from storage, students:', data.students.length);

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

      debugLog('[PAB Content] Sending download message to background, filename:', fileName);
      chrome.runtime.sendMessage({
        action: 'download',
        url: url,
        filename: `${fileName}.xlsx`
      }, (response) => {
        debugLog('[PAB Content] download response:', response);
        if (chrome.runtime.lastError) {
          debugError('[PAB Content] download error:', chrome.runtime.lastError);
          sendResponse({ success: false, error: chrome.runtime.lastError.message });
        } else {
          clearStoredData();
          sendResponse({ success: true, fileName });
        }
      });
    });
    return true;
  }
});
})();
