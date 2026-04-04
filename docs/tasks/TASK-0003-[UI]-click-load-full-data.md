# TASK-0003-[UI]-Click Load Full Data

## Description

Thực hiện action click vào element để load full data với các thuộc tính:
- `aria-label="view all students as list"`
- `title="list all students"`

## Context

- **Related Feature**: FT-0001 - Extension Mode Settings
- **Phase**: UI Action
- **Type**: fix / enhancement
- **Related Files**: `src/content/content.js`

## Requirements

1. Click vào element có `aria-label="view all students as list"`
2. Hoặc click vào element có `title="list all students"`
3. Xác minh data được load đầy đủ sau khi click

---

## Technical Specification

### Element Selectors

**Primary Selector (priority 1):**
```css
[aria-label="view all students as list"]
```

**Alternative Selector (priority 2):**
```css
[title="list all students"]
```

**Fallback Selectors:**
```css
/* Generic fallback - match any link/button with relevant text */
a[href*="list"], button[onclick*="list"]
```

### Event Trigger Mechanism

#### Implementation Location
- File: `src/content/content.js` (or new helper file)
- Function: `clickLoadFullData()` or integrate into existing scrape flow

#### Trigger Sequence
```
1. Query element using primary selector
2. If not found → try alternative selector
3. If not found → try fallback selectors
4. If found → trigger click event
```

#### Event Type
```javascript
// Option 1: Native click
element.click();

// Option 2: Dispatch MouseEvent (more reliable)
element.dispatchEvent(new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    view: window
}));
```

### Wait Conditions

#### Loading State Detection
Wait for ALL of these conditions:

| Condition | How to Detect | Timeout |
|-----------|---------------|---------|
| Element visible | `element.offsetParent !== null` | - |
| Element enabled | `!element.disabled` | - |
| Data loading complete | No `.loading` class + no spinner | 5s |
| New data loaded | Student count increases | 10s |

#### Verification Checks
```javascript
// Check 1: Element exists and is visible
const element = document.querySelector('[aria-label="view all students as list"]');
if (!element || element.offsetParent === null) {
    throw new Error('Element not found or not visible');
}

// Check 2: Element is clickable (not disabled)
if (element.disabled) {
    throw new Error('Element is disabled');
}

// Check 3: After click - wait for data
const initialStudentCount = document.querySelectorAll('.studentSeparator').length;
element.click();

// Wait for data load
await new Promise(resolve => setTimeout(resolve, 2000));
const newStudentCount = document.querySelectorAll('.studentSeparator').length;

if (newStudentCount <= initialStudentCount) {
    throw new Error('Data not loaded after click');
}
```

---

## Logic Flow

```
START
  │
  ▼
Query element with aria-label="view all students as list"
  │
  ├── Found ──► Trigger click event
  │
  └── Not Found ──► Query with title="list all students"
        │
        ├── Found ──► Trigger click event
        │
        └── Not Found ──► Try fallback selectors
              │
              ├── Found ──► Trigger click event
              │
              └── Not Found ──► Throw error: "Load full data button not found"

After click:
  │
  ▼
Wait for loading state to complete (max 10s)
  │
  ▼
Verify student count increased
  │
  ├── Increased ──► SUCCESS
  │
  └── Not increased ──► FAIL (data may already be full)
```

---

## Edge Cases

### EC-001: Element Not Found
- **Scenario**: No element with specified attributes exists
- **Handling**: Log warning, try fallback, or throw descriptive error

### EC-002: Element Not Visible
- **Scenario**: Element exists but has `display: none` or `visibility: hidden`
- **Handling**: Wait for element to become visible (max 5s), then click

### EC-003: Element Disabled
- **Scenario**: Element exists but is disabled
- **Handling**: Wait until enabled, or skip if permanently disabled

### EC-004: Click Does Nothing
- **Scenario**: Click event fires but no data loads
- **Handling**: Verify student count, if same → log warning

### EC-005: Partial Load
- **Scenario**: Some students loaded but not all
- **Handling**: Check if "view all" was already clicked previously

### EC-006: Loading Spinner
- **Scenario**: Page shows loading spinner during data fetch
- **Handling**: Wait for spinner to disappear before verifying

### EC-007: Multiple Clicks
- **Scenario**: User clicks multiple times rapidly
- **Handling**: Debounce clicks, ignore if already loading

---

## Acceptance Criteria

| ID | Criteria | Test Method |
|----|----------|-------------|
| AC-1 | Element found with `aria-label="view all students as list"` | Console query |
| AC-2 | Element found with `title="list all students"` (fallback) | Console query |
| AC-3 | Click event triggers successfully | Event dispatch |
| AC-4 | Loading state detected and waited | Timeout check |
| AC-5 | Full data loaded after click | Student count verification |
| AC-6 | Error thrown if element not found | Exception handling |
| AC-7 | Works with hidden/disabled elements | Edge case test |

---

## Implementation Notes

### Related Code Reference
- Current scrape logic: `src/content/content.js` lines 164-216 (`extractAllData`)
- Student selector: `.studentSeparator`
- Loading indicator: Look for `.loading`, `.spinner`, or `[aria-busy="true"]`

### Integration Point
This task should integrate with the data scrape flow:
1. Before scraping → check if full data loaded
2. If not → click the load full data button
3. Wait for load complete → then scrape

### Logging
```javascript
console.log('[PAB Extension] Looking for load full data button...');
console.log('[PAB Extension] Clicking load full data button');
console.log('[PAB Extension] Waiting for data to load...');
console.log('[PAB Extension] Data loaded:', newCount, 'students');
```

---

## Status

- [ ] Pending
- [ ] In Progress
- [x] Done
- [ ] Cancelled

---

## Implementation Notes

- **Date**: 2026-04-04
- **Commit**: `494b7f6` — `[feat] TASK-0003: add click load full data before scraping`
- **Branch**: `task/TASK-0003-click-load-full-data`
- **Changes**:
  1. `src/core/constants.js` — Added `LOAD_FULL_DATA_SELECTORS`, `LOAD_FULL_DATA_TIMEOUT`, `LOAD_FULL_DATA_POLL_INTERVAL`, `LOADING_INDICATORS`, `LOAD_FULL_DATA_DEBOUNCE_MS` constants and updated exports.
  2. `src/content/content.js` — Added load full data state variables (`loadFullDataInProgress`, `lastLoadFullDataClick`) and helper functions:
     - `findLoadFullDataElement()` — Finds the button using primary, alternative, and fallback selectors.
     - `isElementVisible()` — Checks if element is visible in the DOM.
     - `waitForElementVisible()` — Polls until element becomes visible (max 5s).
     - `waitForElementEnabled()` — Polls until element is enabled (max 5s).
     - `waitForDataLoad()` — Polls until data is loaded by monitoring `.studentSeparator` count and loading indicators.
     - `clickLoadFullData()` — Main async function with debounce, visibility, enabled checks, click dispatch, and load verification.
  3. `scrapeData` message handler — Now calls `clickLoadFullData()` before extracting data, includes `loadFullData` result in response.
  4. `exportToExcel` message handler — Same pattern: calls `clickLoadFullData()` before extraction, includes result in response.
  5. All logging uses `debugLog`/`debugError` helpers (consistent with TASK-0002).
- **Conflict Resolution**: Rebased onto latest main (TASK-0002), resolved conflicts by keeping `debugLog`/`debugError` pattern from main branch.

---

## Refactoring Notes

### Modular Architecture Refactor (2026-04-04)

**Problem**: `src/content/content.js` was 858 lines — duplicated ALL code from `src/scraper/` and `src/excel/` modular files. Those modular files were dead code (not loaded by manifest).

**Solution**: Refactored to use modular architecture — `content.js` reduced to ~100 lines (thin controller).

### Changes Made

#### 1. Fixed `src/excel/schemas.js` — `getCourseColLabels` (line 65-68)
- **Before**: Returned `['Total']` for single assessment — WRONG
- **After**: Returns `['Total', ...assessments.map(a => a.assessment_code)]` — includes single assessment

#### 2. Fixed `src/scraper/index.js` — `buildFileName` (line 13-18)
- **Before**: No pabCode validation — could produce `pab_undefined_...`
- **After**: Added `safePabCode = pabCode || 'unknown'` validation

#### 3. Updated `manifest.json` — Load modular files in correct order
- **Before**: Only loaded `xlsx-js-style.full.min.js` + `content.js`
- **After**: Loads all 14 scripts in dependency order:
  1. `xlsx-js-style.full.min.js` (library)
  2. `constants.js` (shared constants)
  3. `extractors/header.js`, `student.js`, `outcome.js`, `stage.js`, `course.js`
  4. `parser.js` (orchestrates extractors)
  5. `scraper/index.js` (buildFileName, exports)
  6. `excel/styles.js`, `schemas.js`, `worksheet.js`, `workbook.js`, `index.js`
  7. `content.js` (thin controller — message handlers + load full data)

#### 4. Rewrote `src/content/content.js` — Thin file (~100 lines)
- **Removed**: All scraper functions (now in `src/scraper/`)
- **Removed**: All Excel functions (now in `src/excel/`)
- **Removed**: Constants (now in `src/core/constants.js`)
- **Kept**: Load full data logic (UI-specific, belongs in content script)
- **Kept**: Storage helpers
- **Kept**: Message handlers (`scrapeData`, `exportToExcel`)
- **Uses**: Global functions from modular files (`extractAllData`, `buildFileName`, `buildWorkbook`)

### Architecture After Refactor

```
content.js (thin controller)
├── Load Full Data UI logic (content-script specific)
├── Storage helpers
└── Message handlers → calls:
    ├── extractAllData()    → from scraper/parser.js
    ├── buildFileName()     → from scraper/index.js
    └── buildWorkbook()     → from excel/workbook.js

scraper/ (data extraction)
├── extractors/header.js    → extractPABHeader()
├── extractors/student.js   → extractStudentInfo()
├── extractors/outcome.js   → extractOutcomeClassification()
├── extractors/stage.js     → extractStageInfo()
├── extractors/course.js    → extractCourseDetails()
├── parser.js               → extractAllData() (orchestrates extractors)
└── index.js                → buildFileName(), checkPage()

excel/ (Excel generation)
├── styles.js               → mkBorder(), headerStyle(), dataStyle(), etc.
├── schemas.js              → buildSchema(), getCourseColLabels(), etc.
├── worksheet.js            → buildWorksheet(), buildHeaders(), buildDataRows()
├── workbook.js             → buildWorkbook(), workbookToBase64()
└── index.js                → exportToExcel()

core/
└── constants.js            → STUDENT_FIELDS, STUDENT_LABELS, COLORS, etc.
```

### Verification
- Syntax check: `node -c src/content/content.js` ✅ PASSED
- All modular files use global functions (no imports/exports in browser context)
- `constants.js` has `module.exports` but constants also defined locally in content.js for backward compatibility

---

## Notes

- Có thể cần handle case element chưa visible hoặc chưa ready
- Cần xác minh loading state và data sau khi click
- Consider adding this to automatic scrape flow (before `extractAllData`)