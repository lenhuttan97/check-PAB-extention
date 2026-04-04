# Code Review Report - PAB Excel Exporter

**Date:** 2026-04-01  
**Reviewer:** AI Code Reviewer  
**Scope:** Full codebase review

---

## Summary

| Severity | Count |
|----------|-------|
| Critical | 2 |
| High | 4 |
| Medium | 7 |
| Low | 5 |

---

## CRITICAL

### 1. Duplicate message listener — code bị lặp gây undefined behavior

**File:** `src/content/content.js:590-693`

Lines 590-661 define `chrome.runtime.onMessage.addListener` xử lý `getTabId`, `download`, `scrapeData`, `exportToExcel`. Nhưng lines 662-693 là **bản sao gần như y hệt** của handler `exportToExcel` nằm **ngoài** listener đầu tiên, tạo thành code rác.

```javascript
// Line 661: listener đầu tiên kết thúc
});

// Line 662-693: DUPLICATE code — không nằm trong listener nào
        return true;    // orphan code
    }

    if (message.action === 'exportToExcel') {  // duplicate handler
        ...
    }
});
```

**Impact:** Code orphan từ line 662 sẽ gây `SyntaxError` hoặc runtime error vì `message`, `sendResponse` không có trong scope.

**Fix:** Xóa toàn bộ lines 662-693.

---

### 2. Undeclared variable `currentTabId` trong content script

**File:** `src/content/content.js:594`

```javascript
currentTabId = tabs[0].id;  // Không được khai báo bằng let/const/var
```

Biến `currentTabId` được gán giá trị nhưng chưa bao giờ được khai báo trong scope của content script. Trong strict mode (hoặc module), đây sẽ throw `ReferenceError`.

**Fix:** Thêm `let currentTabId = null;` ở đầu IIFE (line 2).

---

## HIGH

### 3. XSS vulnerability — thiếu escapeHtml trong popup table rendering

**File:** `src/popup/popup.js:178-183`

```javascript
// KHÔNG dùng escapeHtml — vulnerable!
html += `<td>${student.name || ''}</td>`;
html += `<td>${student.student_id || ''}</td>`;
html += `<td>${student.programme || ''}</td>`;
html += `<td>${student.stage_info || ''}</td>`;
html += `<td>${student.outcome || ''}</td>`;
html += `<td>${student.classification || ''}</td>`;
```

Trong khi cùng function, stage data (lines 188-191) lại **có** dùng `escapeHtml()`. Nếu dữ liệu student chứa `<script>` hoặc HTML entities, popup sẽ bị XSS.

**Fix:** Bọc tất cả bằng `escapeHtml()`:
```javascript
html += `<td>${escapeHtml(student.name || '')}</td>`;
// ... tương tự cho tất cả fields
```

---

### 4. `host_permissions: ["<all_urls>"]` quá rộng

**File:** `manifest.json:13-14`

```json
"host_permissions": ["<all_urls>"]
```

Extension chỉ cần hoạt động trên trang PAB cụ thể, nhưng lại yêu cầu quyền truy cập **mọi URL**. Vi phạm nguyên tắc least privilege, tăng surface area cho tấn công.

**Fix:** Giới hạn domain cụ thể:
```json
"host_permissions": [
  "https://pab.example.com/*"
]
```

---

### 5. Content scripts inject trên mọi trang

**File:** `manifest.json:35`

```json
"matches": ["<all_urls>"]
```

Content script (bao gồm cả thư viện XLSX ~500KB) được inject vào **mọi trang web** người dùng truy cập. Không cần thiết và ảnh hưởng performance.

**Fix:**
```json
"matches": ["https://pab.example.com/*"]
```

---

### 6. `web_accessible_resources` expose cho mọi trang

**File:** `manifest.json:17-19`

```json
"web_accessible_resources": [{
  "resources": ["src/utils/xlsx-js-style.full.min.js"],
  "matches": ["<all_urls>"]
}]
```

Bất kỳ trang web nào cũng có thể truy cập file JS của extension. Nếu attacker biết URL, họ có thể load thư viện này.

**Fix:** Giới hạn matches hoặc xóa nếu không cần thiết (content_scripts đã auto-inject).

---

## MEDIUM

### 7. Dead/orphan code trong popup.js

**File:** `src/popup/popup.js:7-37`

Lines 7-37 chứa logic `buildSchema` nhưng **không có function declaration** bọc ngoài. Đoạn code này nằm lơ lửng giữa `escapeHtml` function (kết thúc line 6) và `buildSimpleRows` function (bắt đầu line 39). Đây là orphan code sẽ gây error.

```javascript
function escapeHtml(text) { ... }  // line 1-6
    let maxStages = 0;              // line 7 — ORPHAN, không trong function nào
    const stageCoursesMap = {};
    ...
    return { maxStages, stageSchema };  // line 36 — orphan return
}

function buildSimpleRows(students, schema) { ... }  // line 39
```

**Fix:** Xóa lines 7-37 hoặc chuyển thành function riêng nếu cần.

---

### 8. `buildFileName` không validate input

**File:** `src/content/content.js:203-206`

```javascript
function buildFileName(pabCode, boardDate) {
    const [dd, mm, yyyy] = boardDate.split('/');
    return `pab_${pabCode}_${yyyy}${mm}${dd}`;
}
```

Nếu `boardDate` là `null`, `undefined`, hoặc format khác `dd/mm/yyyy`, `split('/')` sẽ fail hoặc trả về kết quả sai.

**Fix:**
```javascript
function buildFileName(pabCode, boardDate) {
    if (!boardDate || !boardDate.includes('/')) {
        return `pab_${pabCode}_${Date.now()}`;
    }
    const [dd, mm, yyyy] = boardDate.split('/');
    return `pab_${pabCode}_${yyyy}${mm}${dd}`;
}
```

---

### 9. `console.log(data)` leak dữ liệu nhạy cảm

**File:** `src/content/content.js:559`

```javascript
function exportToExcel() {
    const data = extractAllData();
    console.log(data);  // ← Log toàn bộ dữ liệu student
```

Dữ liệu sinh viên (tên, ID, điểm) bị log ra console. Trong production, đây là privacy concern.

**Fix:** Xóa hoặc dùng `console.debug` với conditional.

---

### 10. Assessment extraction có thể truy cập undefined elements

**File:** `src/content/content.js:114-125`

```javascript
for (let i = 0; i < assessmentCells.length; i += 1) {
    const codeCell = assessmentCells[i]?.innerText?.trim() || '';
    if (!codeCell.includes('/')) continue;
    
    courseDetails.assessments.push({
        assessment_code: codeCell,
        mark: assessmentCells[i + 1]?.innerText?.trim() || '',  // có thể undefined
        gchg: assessmentCells[i + 2]?.innerText?.trim() || ''
    });
    i += 2;  // skip 3 cells
}
```

Nếu `assessmentCells.length` không chia hết cho 3, `assessmentCells[i+1]` hoặc `[i+2]` sẽ là `undefined`. Optional chaining `?.` tránh crash nhưng silently bỏ qua data corruption.

**Fix:** Thêm boundary check:
```javascript
if (i + 2 >= assessmentCells.length) break;
```

---

### 11. Background `onSuspend` không đảm bảo chạy

**File:** `src/background/background.js:5-8`

```javascript
chrome.runtime.onSuspend.addListener(() => {
  chrome.storage.local.remove('pabData', () => {
    console.log('Data cleared on extension suspend');
  });
});
```

`onSuspend` event **không được đảm bảo** sẽ fire trước khi service worker bị terminate. Dữ liệu có thể không được xóa.

**Fix:** Không rely vào `onSuspend` cho cleanup. Dùng `chrome.storage.session` nếu cần data volatile, hoặc chấp nhận data persist.

---

### 12. Duplicate message handlers giữa content và background

**File:** `src/content/content.js:603-618` và `src/background/background.js:36-51`

Cả content script và background đều xử lý `action: 'download'`. Khi content script gửi message `download`, background nhận và xử lý. Nhưng content script **cũng** có listener cho cùng action → có thể gây conflict.

**Fix:** Content script chỉ cần gửi message, không cần xử lý `download` action. Xóa handler `download` trong content script (lines 603-618).

---

### 13. `getCourseColLabels` logic không nhất quán

**File:** `src/content/content.js:258-262`

```javascript
function getCourseColLabels(assessments) {
    if (!assessments || assessments.length === 0) return ['Total'];
    if (assessments.length === 1) return ['Total'];  // ← assessment bị bỏ qua!
    return ['Total', ...assessments.map(a => a.assessment_code)];
}
```

Khi có đúng 1 assessment, function trả về `['Total']` và **bỏ qua assessment đó**. Nhưng khi có 2+ assessments, tất cả đều được hiển thị. Đây là inconsistency — assessment đầu tiên bị mất.

**Fix:**
```javascript
function getCourseColLabels(assessments) {
    if (!assessments || assessments.length === 0) return ['Total'];
    return ['Total', ...assessments.map(a => a.assessment_code)];
}
```

---

## LOW

### 14. Thiếu icon sizes chuẩn

**File:** `manifest.json:30-32`

```json
"icons": {
  "16": "assets/icon.png"
}
```

Chrome khuyến nghị có 16, 32, 48, 128px icons. Chỉ có 16px sẽ bị blur ở các kích thước khác.

---

### 15. Thiếu `default_popup` trong manifest

**File:** `manifest.json:21-26`

```json
"action": {
  "default_title": "Export PAB to Excel",
  "default_icon": { "16": "assets/icon.png" }
}
```

Không có `default_popup` → click icon sẽ trigger `onClicked` trong background.js thay vì mở popup.html. Nhưng popup.js và popup.html tồn tại → inconsistent UX.

**Fix:** Thêm `"default_popup": "src/popup/popup.html"` hoặc xóa popup files nếu dùng programmatic injection.

---

### 16. Mixed language comments

**File:** `src/content/content.js` (nhiều chỗ), `src/popup/popup.js` (nhiều chỗ)

Comments xen kẽ tiếng Việt và tiếng Anh:
```javascript
// Sheet 1: Student & Stages (có stage info, không có courses)
// Freeze panes: freeze 2 columns (A, B - Name, Student ID) and 2 header rows
```

Nên chọn 1 ngôn ngữ nhất quán.

---

### 17. `escapeHtml` function tạo DOM element mỗi lần gọi

**File:** `src/popup/popup.js:1-6`

```javascript
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = String(text);
    return div.innerHTML;
}
```

Mỗi lần gọi `escapeHtml()` tạo 1 DOM element mới. Khi render table lớn (74+ students × nhiều fields), tạo hàng trăm elements không cần thiết.

**Fix:** Dùng string replacement thay vì DOM:
```javascript
function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
```

---

### 18. Không có error handling cho XLSX operations

**File:** `src/content/content.js:569`

```javascript
const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'base64', cellStyles: true });
```

Nếu `XLSX` chưa load (CDN fail, script load order), sẽ throw `ReferenceError`. Không có try-catch.

**Fix:** Bọc trong try-catch và kiểm tra `typeof XLSX !== 'undefined'`.

---

## Accessibility (Popup UI)

| Issue | Location | Description |
|-------|----------|-------------|
| Thiếu `aria-label` cho buttons | `popup.html:34-37` | Buttons không có aria-label |
| Table thiếu `caption` | `popup.js:147` | `<table>` không có `<caption>` |
| Tab buttons thiếu `role="tab"` | `popup.js:85-87` | Tab pattern thiếu ARIA roles |
| Không có focus management | `popup.js:97-104` | Tab switch không move focus |
| Color contrast | `popup.css:103` | White text trên `#2E75B6` — borderline |

---

## Recommendations Priority

| Priority | Action |
|----------|--------|
| **Ngay** | Fix duplicate code (#1), XSS (#3), undeclared variable (#2) |
| **Sớm** | Giới hạn permissions (#4, #5, #6), xóa dead code (#7) |
| **Trước release** | Fix data leak (#9), input validation (#8), edge cases (#10, #12, #13) |
| **Nice to have** | Icon sizes (#14), accessibility, code style (#16) |

---

## Additional Issues - Review April 2026 (Updated)

### New Critical Issues Found

### 19. Duplicate Download Handler

**File:** `src/background/background.js:36-50` & `src/content/content.js:604-618`

Both background.js and content.js implement the same download handler. This causes:
- Duplicate code maintenance
- Confusing architecture
- The download actually happens in content.js, making background.js's handler unreachable

```javascript
// background.js:36-50 - This handler is never called
if (message.action === 'download') {
  chrome.downloads.download({...});
}

// content.js:604-618 - The actual handler that gets called
if (message.action === 'download') {
  chrome.downloads.download({...});
}
```

**Fix:** Remove download handler from `background.js` (lines 36-50).

---

### 20. Missing Error Handling - Storage Operations

**Files:** `content.js:537, 547-555`, `popup.js:397-438`

Storage operations don't properly handle errors:

```javascript
// ❌ Current: No error handling
chrome.storage.local.set({ pabData: data }, () => {
  console.log('Data saved');
});
```

**Fix:** Add error callbacks and logging:
```javascript
chrome.storage.local.set({ pabData: data }, (error) => {
  if (error) {
    console.error('Storage error:', error);
  }
});
```

---

### New Warning Issues Found

### 21. No Input Validation - DOM Queries

**Files:** `content.js:6-9, 15-26`, etc.

DOM queries use optional chaining but don't handle missing elements gracefully. The scraper will fail silently if page structure changes.

```javascript
// ❌ Returns empty values silently - hard to debug
const pabCode = document.querySelector('[title="Cohort"]')?.innerText?.trim() || '';
```

**Fix:** Add validation and logging:
```javascript
function safeQuery(selector, parent = document) {
  const el = parent.querySelector(selector);
  if (!el) console.warn(`Element not found: ${selector}`);
  return el;
}
```

---

### 22. Memory Leak - Event Listeners Not Cleaned Up

**File:** `popup.js:68-75`

Event listeners are added to dynamically created elements but never removed:

```javascript
// Each time renderTable() is called, new listeners are added
container.querySelectorAll('.tab-btn').forEach(button => {
  button.addEventListener('click', ...);
});
```

**Fix:** Use event delegation on container, or cleanup before re-render.

---

### 23. Hardcoded Colors - No Design System

**Files:** `content.js:285-286`, `popup.css:103`

Colors are hardcoded throughout:

```javascript
const STAGE_COLORS = ['2E75B6', '1F6B4E', '7B3F9E', 'C55A11', '4BACC6'];
```

**Fix:** Create a centralized color constants file or use CSS custom properties.

---

### 24. No Loading States

**Files:** `popup.js:440-457, 464-476`

No user feedback during async operations:

```javascript
function exportToExcel() {
  // No loading indicator shown to user
  chrome.runtime.sendMessage(...);
}
```

**Fix:** Add loading spinner/button state.

---

### 25. Unreachable Code - getTabId Handler in Content

**File:** `content.js:592-602`

`getTabId` handler in content.js is never used (background.js handles it):

```javascript
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getTabId') {  // Never triggered
    // ...
  }
});
```

**Fix:** Remove dead code.

---

## Issue Summary (All Issues)

| ID | Severity | File | Description | Status |
|----|----------|------|-------------|--------|
| 1 | CRITICAL | content.js | Duplicate message listener (lines 662-693) | **FIXED** ✅ |
| 2 | CRITICAL | content.js | Undeclared variable `currentTabId` | Pending |
| 3 | HIGH | popup.js | XSS vulnerability - missing escapeHtml | Pending |
| 4 | HIGH | manifest.json | host_permissions too broad | Pending |
| 5 | HIGH | manifest.json | Content scripts inject on all URLs | Pending |
| 6 | HIGH | manifest.json | web_accessible_resources exposed | Pending |
| 7 | MEDIUM | popup.js | Dead/orphan code (lines 7-37) | Pending |
| 8 | MEDIUM | content.js | buildFileName no input validation | Pending |
| 9 | MEDIUM | content.js | console.log leaks sensitive data | Pending |
| 10 | MEDIUM | content.js | Assessment extraction undefined access | Pending |
| 11 | MEDIUM | background.js | onSuspend not reliable | Pending |
| 12 | MEDIUM | content.js + background.js | Duplicate message handlers | **FIXED** ✅ |
| 13 | MEDIUM | content.js | getCourseColLabels logic inconsistent | Pending |
| 14 | LOW | manifest.json | Missing icon sizes | Pending |
| 15 | LOW | manifest.json | Missing default_popup | Pending |
| 16 | LOW | Multiple files | Mixed language comments | Pending |
| 17 | LOW | popup.js | escapeHtml creates DOM elements | Pending |
| 18 | LOW | content.js | No error handling for XLSX operations | Pending |
| **19** | **CRITICAL** | **background.js** | **Duplicate download handler** | **FIXED** ✅ |
| **20** | **CRITICAL** | **content.js + popup.js** | **Missing error handling - storage** | Pending |
| **21** | **WARNING** | **content.js** | **No input validation - DOM queries** | Pending |
| **22** | **WARNING** | **popup.js** | **Event listeners not cleaned up** | Pending |
| **23** | **WARNING** | **content.js + popup.css** | **Hardcoded colors - no design system** | Pending |
| **24** | **WARNING** | **popup.js** | **No loading states** | Pending |
| **25** | **WARNING** | **content.js** | **Unreachable code - getTabId handler** | **FIXED** ✅ |

---

## Recommended Priority (Updated)

| Priority | Issues | Action |
|----------|--------|--------|
| **CRITICAL** | #1, #2, #3, #19, #20 | Fix immediately |
| **HIGH** | #4, #5, #6 | Fix before release |
| **MEDIUM** | #7-#13 | Fix in next sprint |
| **LOW** | #14-#18, #21-#25 | Nice to have |

---

**Document Updated:** 2026-04-02  
**Reviewer:** AI Code Reviewer |
