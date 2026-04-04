# TASK-0007-[UI] - Extension Mode Settings (FT-0001)

## Overview
| ID | Task | Status | Priority | Phase |
|----|------|--------|----------|-------|
| TASK-0007-[UI] | Extension Mode Settings | ✅ Done | high | FT-0001 Implementation |

## Description

Implement FT-0001 — Extension Mode Settings. Users configure what happens when clicking the extension icon via the **Chrome Extension Options Page** (accessed via right-click icon → Options, or chrome://extensions/ → Extension options).

### Two Settings Implemented

1. **Extension Mode** (Level 1):
   - `popup` (default) — Click icon opens popup interface
   - `download` — Click icon triggers scrape + download immediately

2. **Popup Display Mode** (Level 2, only shown when popup mode selected):
   - `view` (default) — Show DataTable with scraped data
   - `search` — Search/Filter interface (future placeholder)

---

## Context

- **Related Feature**: FT-0001 - Extension Mode Settings
- **Type**: enhancement
- **Related Tasks**: TASK-0003 (load full data), TASK-0004 (course type column)
- **Related Files**:
  - `src/options/options.html` — Options page UI
  - `src/options/options.js` — Options page logic
  - `src/options/options.css` — Options page styling
  - `src/main/background.js` — Handle mode-based actions
  - `src/content/content.js` — scrapeAndExport handler
  - `manifest.json` — Added `options_page` entry

---

## Technical Specification

### Settings Location: Chrome Extension Options Page

Accessed via:
1. Right-click extension icon → Select "Options"
2. Chrome Extensions page → "Extension options" link

### Storage

- Use `chrome.storage.local` to persist user preference
- Key: `pabSettings`
- Values:
  ```javascript
  {
    extensionMode: 'popup',       // 'popup' | 'download'
    popupDisplayMode: 'view',     // 'view' | 'search'
  }
  ```

### Implementation via manifest.json

```json
{
  "options_page": "src/options/options.html"
}
```

---

## Implementation Notes

### Files Created

| File | Description |
|------|-------------|
| `src/options/options.html` | Options page with radio card UI for both settings |
| `src/options/options.css` | Clean card-based styling |
| `src/options/options.js` | Settings load/save/validation with chrome.storage.local |

### Files Modified

| File | Changes |
|------|---------|
| `manifest.json` | Added `"options_page": "src/options/options.html"` |
| `src/main/background.js` | Added `applyExtensionMode()`, `scrapeAndDownload()`, `handleScrapeExportResponse()`, progress overlay functions |
| `src/content/content.js` | Refactored — extracted `scrapeAndSave()` and `buildAndDownload()` helpers, added `scrapeAndExport` handler |

### How It Works

**extensionMode behavior:**
- `popup` (default) → `chrome.action.setPopup({ popup: 'src/ui/popup.html' })` — icon click opens popup
- `download` → `chrome.action.setPopup({ popup: '' })` — icon click triggers scrape + download via `onClicked`

**scrapeAndDownload flow (download mode):**
1. Inject progress overlay into page
2. Send `scrapeAndExport` message to content script (already loaded by manifest)
3. If content script not loaded → inject + retry once
4. Update progress overlay and extension badge based on response

**content.js refactoring:**
- `scrapeAndSave(loadFullData)` — scrape data → save to storage
- `buildAndDownload(data, clearAfter, sendResponse)` — build Excel → download → optional clear
- Eliminated 3 duplicate code blocks, reduced from 173 → 107 lines (-38%)

### Progress Overlay

Visual card overlay on page showing real-time progress:
- Steps: Preparing → Scraping → Downloading → Complete/Error
- Extension badge shows status emoji (⏳/✅/❌)
- Auto-removes after 5 seconds

---

## Flow Diagram

```
User clicks extension icon
    │
    ▼
Check stored 'extensionMode' setting
    │
    ├──► If 'download' → scrapeAndDownload()
    │       │
    │       ├── Inject progress overlay
    │       ├── Send scrapeAndExport message
    │       │     ├── Success → Update progress to done
    │       │     └── Fail → Inject content.js + retry
    │       └── Clear badge after 5s
    │
    └──► If 'popup' → Open popup (default behavior)
```

---

## Edge Cases

### EC-001: First-Time User (No Settings Stored)
- **Scenario**: No settings exist in chrome.storage.local
- **Handling**: Use defaults (`popup` mode, `view` sub-mode)
- **Expected**: Options page shows default radio selections

### EC-002: Invalid Stored Value
- **Scenario**: Stored value is invalid (e.g., `extensionMode: 'invalid'`)
- **Handling**: `validateSettings()` replaces invalid values with defaults
- **Expected**: Options page shows corrected values

### EC-003: Content Script Not Loaded
- **Scenario**: User clicks icon in download mode but content script not loaded
- **Handling**: Inject xlsx lib + content.js, retry message once
- **Expected**: Download completes after retry

### EC-004: Duplicate Download Prevention
- **Scenario**: manifest already loads content.js on *.ac.uk/* pages
- **Handling**: Do NOT inject content.js in scrapeAndDownload() unless retry needed
- **Expected**: Only one download triggered per icon click

### EC-005: Settings Change Mid-Session
- **Scenario**: User changes extensionMode from popup to download
- **Handling**: `chrome.storage.onChanged` listener calls `applyExtensionMode()` immediately
- **Expected**: Next icon click uses new mode, no reload needed

---

## Acceptance Criteria

| ID | Criteria | Test Method | Status |
|----|----------|-------------|--------|
| AC-1 | Options page accessible via right-click icon → Options | Manual test | ✅ |
| AC-2 | User can select "Download immediately" mode | Select option, verify storage | ✅ |
| AC-3 | User can select "View popup" mode | Select option, verify storage | ✅ |
| AC-4 | Setting persists across browser sessions | Close browser, reopen, verify | ✅ |
| AC-5 | Download mode triggers scrape + download on icon click | Click icon, verify file downloaded | ✅ |
| AC-6 | Popup mode opens popup correctly | Click icon, verify popup appears | ✅ |
| AC-7 | Progress overlay shows during download | Visual inspection | ✅ |
| AC-8 | Settings saved immediately on change | Change setting, check storage | ✅ |
| AC-9 | No duplicate downloads on icon click | Click icon once, verify single download | ✅ |

---

## File Changes Summary

| File | Change Type | Description |
|------|-------------|-------------|
| `src/options/options.html` | Create | Options page UI with radio cards |
| `src/options/options.css` | Create | Clean card-based styling |
| `src/options/options.js` | Create | Settings load/save/validation logic |
| `manifest.json` | Modify | Added `options_page` entry |
| `src/main/background.js` | Modify | Added extension mode handling, scrapeAndDownload, progress overlay |
| `src/content/content.js` | Modify | Refactored — extracted helpers, added scrapeAndExport handler |
| `docs/tasks/TASK-0007-[UI]-settings-ui.md` | Modify | Updated to reflect actual implementation |

---

## PR

- **PR #8**: https://github.com/lenhuttan97/check-PAB-extention/pull/8
- **Branch**: `task/TASK-0007-settings-ui`
- **Commits**: 2
  - `946ab58` — [feat] TASK-0007: implement extension mode settings with progress overlay
  - `66e3250` — [fix] TASK-0007: fix duplicate download + refactor content.js

---

## Status

- [ ] Pending
- [ ] In Progress
- [x] Done
- [ ] Cancelled

---

## Notes

- Settings located in Chrome Extension Options Page (not inline in popup)
- Settings changes apply immediately via `chrome.storage.onChanged` listener
- Progress overlay injected via `chrome.scripting.executeScript({ func: ... })`
- content.js refactored to eliminate duplicate code — 38% reduction in lines
- Fixed critical bug: duplicate content.js injection causing multiple downloads
