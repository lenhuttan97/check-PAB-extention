# TASK-0001-[INFRA] - Fix PAB Excel Exporter Issues

**Created:** 01/04/2026  
**Status:** completed  
**Priority:** high  
**Scope:** INFRA  

---

## Issues Fixed

| Priority | Issue | Severity | Status |
|----------|-------|----------|--------|
| P1 | Thiếu content_scripts config trong manifest.json | Cao | ✅ Fixed |
| P1 | Content script không lưu dữ liệu vào storage | Cao | ✅ Fixed |
| P1 | Popup không nhận dữ liệu từ content script | Cao | ✅ Fixed |
| P2 | Export tự chạy khi load script | TB | ✅ Fixed |
| P2 | CDN bị CSP block trong Manifest V3 | TB | ✅ Fixed |
| P3 | Thiếu semicolon | Thấp | ✅ Fixed |
| P3 | Selector mismatch với sample HTML | Thấp | ✅ Fixed |

---

## Phase 1: Fix manifest.json - Thêm content_scripts

| ID | Subtask | Description | Status |
|----|---------|-------------|--------|
| 1.1 | manifest-content-scripts | Thêm config để auto-inject content.js vào trang PAB | ✅ Done |

**Files modified:** `manifest.json`

---

## Phase 2: Kết nối Content Script với Storage & Popup

| ID | Subtask | Description | Status |
|----|---------|-------------|--------|
| 2.1 | content-save-storage | Content script lưu scraped data vào chrome.storage.local | ✅ Done |
| 2.2 | content-send-message | Content script gửi message khi scrape xong | ✅ Done |
| 2.3 | bg-handle-download | Background nhận message và trigger download | ✅ Done |
| 2.4 | popup-read-storage | Popup đọc dữ liệu từ storage thay vì jQuery DataTable | ✅ Done |

**Files modified:** `content.js`, `background.js`, `popup.js`, `popup.html`

---

## Phase 3: Fix Code Quality

| ID | Subtask | Description | Status |
|----|---------|-------------|--------|
| 3.1 | wrap-export-function | Không auto-run, wrap exportToExcel trong function | ✅ Done |
| 3.2 | add-semicolon | Sửa `i += 2` thành `i += 2;` | ✅ Done |
| 3.3 | local-libs | Viết lại popup với vanilla JS thay jQuery/DataTables | ✅ Done |

**Files modified:** `content.js`, `popup.js`, `popup.html`, `popup.css`

---

## Phase 4: Test & Verify

| ID | Subtask | Description | Status |
|----|---------|-------------|--------|
| 4.1 | test-scrape | Reload extension và test scrape trên trang PAB | ⏳ Manual |
| 4.2 | test-export | Test export Excel từ popup | ⏳ Manual |
| 4.3 | test-datatable | Test DataTable display | ⏳ Manual |

**Note:** Testing cần thực hiện thủ công trên Chrome vì:
- Sample HTML có shadow DOM components
- JSDOM không thể parse shadow DOM đúng cách
- Cần real browser environment

---

## Summary

| Phase | Tasks | Status |
|-------|-------|--------|
| Phase 1 | 1 | ✅ Complete |
| Phase 2 | 4 | ✅ Complete |
| Phase 3 | 3 | ✅ Complete |
| Phase 4 | 3 | ⏳ Manual Testing |

---

## Changes Summary

### manifest.json
- Added `content_scripts` config for auto-injection

### src/content/content.js
- Added `saveDataToStorage()` function
- Added message listener for `scrapeData` and `exportToExcel` actions
- Removed auto-run at bottom
- Fixed semicolon at line 122
- Fixed `extractStudentInfo()` to query from `separator` instead of `studentContainer` (for programme/stage_info)

### src/background/background.js
- Added `getTabId` message handler
- Added `scrapeData` and `exportToExcel` message forwarding
- Track current active tab

### src/popup/popup.js
- Complete rewrite with vanilla JS
- Reads data from `pabData` storage key
- Simple table rendering without jQuery/DataTables
- Added "Scrape Data" button

### src/popup/popup.html
- Removed CDN dependencies
- Added info bar for PAB details
- Added "Scrape Data" button

### src/popup/popup.css
- Complete rewrite for new UI
- Added styles for info bar
- Added styles for simple data table

---

## Manual Testing Instructions

1. **Load Extension:**
   - Open `chrome://extensions/`
   - Enable Developer Mode
   - Click "Load unpacked"
   - Select project folder

2. **Test Scrape:**
   - Open sample HTML file in Chrome: `samples/index.html`
   - Click extension icon
   - Click "Scrape Data" button
   - Verify data appears in table

3. **Test Export:**
   - After scraping, click "Export Excel"
   - Verify Excel file downloads with correct data

4. **Test on Real PAB Page:**
   - Navigate to actual PAB page
   - Follow same steps above
