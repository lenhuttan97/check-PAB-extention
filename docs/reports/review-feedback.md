# Code Review Report - PAB Excel Exporter Chrome Extension

**Review Date:** April 1, 2026  
**Reviewer:** Senior Code Reviewer  
**Project:** Chrome Extension for PAB Data Export

---

## Executive Summary

This review covers 6 files totaling ~1,455 lines of code. The codebase has a clear purpose but contains several security, code quality, and maintainability issues that should be addressed.

---

## CRITICAL Issues

### manifest.json:12-19 — Overly Broad Permissions
```json
"host_permissions": ["<all_urls>"],
"web_accessible_resources": [{
  "resources": ["src/utils/xlsx-js-style.full.min.js"],
  "matches": ["<all_urls]"]
}]
```
**Issue:** The extension has access to ALL URLs and exposes the xlsx library to all websites. This is a significant security risk.

**Recommendation:** Restrict to specific PAB domain if known:
```json
"host_permissions": ["https://*.pab.edu/*"],
"web_accessible_resources": [{
  "resources": ["src/utils/xlsx-js-style.full.min.js"],
  "matches": ["https://*.pab.edu/*"]
}]
```

---

### src/background/background.js:36-50 & src/content/content.js:604-618 — Duplicate Download Handlers
**Issue:** Both background.js and content.js have handlers for the 'download' action. This creates confusion and potential race conditions.

**Recommendation:** Remove duplicate handlers in content.js (lines 604-618) since background.js already handles downloads properly.

---

### src/content/content.js:621-631 — No Data Validation Before Storage
```javascript
if (message.action === 'scrapeData') {
    const data = extractAllData();
    chrome.storage.local.set({ pabData: data }, () => { ... });
}
```
**Issue:** No validation that the scraped data is valid PAB data. Empty or malformed data gets saved to storage.

**Recommendation:** Add validation:
```javascript
if (message.action === 'scrapeData') {
    const data = extractAllData();
    if (!data || !data.students || data.students.length === 0) {
        sendResponse({ success: false, error: 'no_data' });
        return;
    }
    // ... rest of code
}
```

---

## WARNING Issues

### src/background/background.js:11-21 — Unreliable Tab Tracking
```javascript
let currentTabId = null;

chrome.tabs.onActivated.addListener(async (activeInfo) => {
  currentTabId = activeInfo.tabId;
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active) {
    currentTabId = tabId;
  }
});
```
**Issue:** `currentTabId` is tracked passively and may become stale. There's no guarantee it's accurate when a message is received.

**Recommendation:** Remove the global `currentTabId` tracking and always query the active tab when needed:
```javascript
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'scrapeData' || message.action === 'exportToExcel') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, message, (response) => {
          sendResponse(response);
        });
      } else {
        sendResponse({ success: false, error: 'No active tab' });
      }
    });
    return true;
  }
});
```

---

### src/popup/popup.js:149-154 — Potential XSS in generateStudentStagesSheet
```javascript
// Thông tin sinh viên
html += `<td>${student.name || ''}</td>`;
html += `<td>${student.student_id || ''}</td>`;
html += `<td>${student.programme || ''}</td>`;
html += `<td>${student.stage_info || ''}</td>`;
html += `<td>${student.outcome || ''}</td>`;
html += `<td>${student.classification || ''}</td>`;
```
**Issue:** Unlike other places in popup.js that use `escapeHtml()`, this function doesn't escape HTML in student info fields.

**Recommendation:** Use consistent escaping:
```javascript
html += `<td>${escapeHtml(student.name || '')}</td>`;
// ... apply to all fields
```

---

### src/content/content.js:170-171 — Magic Numbers in buildHeaders
```javascript
const STAGE_COLORS = ['2E75B6', '1F6B4E', '7B3F9E', 'C55A11', '4BACC6'];
const COURSE_COLORS = ['4472C4', '70AD47', 'ED7D31', 'FFC000', 'FF0000', '7030A0', '00B0F0', 'FF66CC', '92D050', 'FF0066'];
```
**Issue:** Hardcoded color values without explanation. If website theme changes, these colors may not match.

**Recommendation:** Either document why these colors are chosen or make them configurable.

---

### src/popup/popup.js:440-457 — exportToExcel Uses Stale Data
```javascript
function exportToExcel() {
    if (!currentData) {
        alert('Không có dữ liệu để export');
        return;
    }
    chrome.runtime.sendMessage({ action: 'getTabId' }, (response) => {
        chrome.tabs.sendMessage(response.tabId, { action: 'exportToExcel' }, ...);
    });
}
```
**Issue:** The function checks `currentData` but doesn't use it - it always re-scrapes from the tab. The check is misleading.

**Recommendation:** Either remove the check or use the stored data directly.

---

### src/content/content.js:1-3 — IIFE Without Strict Mode
```javascript
(function() {
let currentTabId = null;
const NAME_ID_REGEX = /(.*?)\s*\[(\d+)\]/;
```
**Issue:** Not using strict mode. This can lead to accidental global variable creation and other issues.

**Recommendation:** Add 'use strict' at the top:
```javascript
(function() {
    'use strict';
    // ... code
})();
```

---

## SUGGESTION Issues

### Code Duplication

1. **background.js:23-67 and content.js:591-662** — Duplicate message handling logic
2. **popup.js rebuilds schema logic** — Functions like `generateStudentCoursesSheet` duplicate logic from `content.js:buildSchema`

**Recommendation:** Consider extracting common logic into shared utility files.

---

### Error Handling Inconsistency

- **background.js** — No global error handling for uncaught exceptions
- **content.js** — Errors are logged but not surfaced to user
- **popup.js** — Uses `alert()` for errors which is poor UX

**Recommendation:** Implement consistent error handling with user-friendly messages and logging.

---

### Missing Input Validation

- **content.js:537** — `chrome.storage.local.set()` callback doesn't verify success
- **popup.js:397** — No error handling if storage is unavailable

**Recommendation:** Add proper validation and error handling for all storage operations.

---

### Performance Concern

**content.js:165-186** — Nested loops for extracting student data could be slow for large datasets:
```javascript
for (let i = 1; i < tables.length; i++) {
    // Multiple DOM queries per iteration
}
```

**Recommendation:** Consider caching DOM queries or using more efficient selectors.

---

### UI/UX Issues (popup.css)

1. **Line 6-7:** Fixed width `900px` may be too wide for some popup containers
2. **Line 81-86:** Using both `overflow-x: auto` and `overflow-y: auto` separately is non-standard

**Recommendation:** Use shorthand: `overflow: auto;`

---

## Code Quality Summary

| Category | Status |
|----------|--------|
| Security | Needs Improvement (broad permissions) |
| Error Handling | Needs Improvement (inconsistent) |
| Code Duplication | Needs Improvement |
| Input Validation | Needs Improvement |
| Performance | Acceptable |
| Documentation | Minimal |

---

## Resolution

- [ ] **manifest.json** — Restrict host_permissions and web_accessible_resources
- [ ] **background.js** — Remove duplicate download handler, fix tab tracking
- [ ] **content.js** — Add strict mode, fix XSS in popup.js, validate data before storage
- [ ] **popup.js** — Fix XSS in generateStudentStagesSheet, improve error handling

**Re-review needed:** Yes - after critical and warning issues are addressed

---

## Positive Notes

1. Good use of IIFE to avoid global scope pollution
2. XSS protection via `escapeHtml()` is implemented in most places
3. Proper use of Chrome storage API for data persistence
4. Well-organized Excel generation with multiple sheets
5. Good separation of concerns between background, content, and popup scripts