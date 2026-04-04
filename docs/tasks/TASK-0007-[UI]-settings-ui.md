# TASK-0007-[UI] - Settings UI for PAB Excel Exporter

## Overview
| ID | Task | Status | Priority | Phase |
|----|------|--------|----------|-------|
| TASK-0007-[UI] | Settings UI | pending | medium | UI Enhancement |

## Description

Add a Settings panel to the Chrome extension popup that allows users to configure extension behavior. The Settings UI will be accessible via a gear icon button in the popup toolbar and will open as an overlay/modal within the popup (not a separate page) to respect Chrome extension popup size constraints.

Currently, several behaviors are hardcoded:
- `DEBUG = true` in `popup.js` — no way to disable console logging
- Export always clears storage after export — no toggle
- No control over which sheets to include in export
- No custom filename pattern options
- No auto-scrape on page load option

This task adds a user-facing Settings UI to control all of these.

---

## Context

- **Related Feature**: FT-0001 - Extension Mode Settings
- **Type**: enhancement
- **Related Tasks**: TASK-0001 (popup rewrite), TASK-0003 (load full data)
- **Related Files**:
  - `src/ui/popup.html` — Add settings button + settings panel HTML
  - `src/ui/popup.js` — Add settings load/save/apply logic
  - `src/ui/css/popup.css` — Add settings panel styles
  - `src/core/constants.js` — Add settings default constants
  - `manifest.json` — May need `storage` permission (already present)

---

## Technical Specification

### UI Design Decision: Modal Overlay in Popup

**Rationale**: Chrome extension popups have a maximum size of ~800x600px. The current popup already uses most of the available width (400px body). Opening a separate options page would require users to navigate away from the popup context. A modal overlay within the popup keeps everything in one place and provides immediate feedback.

### Settings Panel Layout

```
┌─────────────────────────────────────────┐
│  PAB Excel Exporter              [⚙️]  │  ← Gear icon in header
├─────────────────────────────────────────┤
│                                         │
│  [Main popup content — info bar,       │
│   table preview, action buttons]        │
│                                         │
└─────────────────────────────────────────┘

When gear icon clicked → overlay appears:

┌─────────────────────────────────────────┐
│  ⚙️ Settings                      [✕]  │  ← Close button
├─────────────────────────────────────────┤
│                                         │
│  Debug Mode                             │
│  ┌─────────────────────────────────┐   │
│  │ [●] Enable console logging      │   │
│  └─────────────────────────────────┘   │
│                                         │
│  Auto-Scrape on Page Load               │
│  ┌─────────────────────────────────┐   │
│  │ [○] Automatically scrape when   │   │
│  │      PAB page opens             │   │
│  └─────────────────────────────────┘   │
│                                         │
│  Export Format                          │
│  ┌─────────────────────────────────┐   │
│  │ [●] Student & Stages only       │   │
│  │ [○] Student & Courses only      │   │
│  │ [○] Combined (all sheets)       │   │
│  └─────────────────────────────────┘   │
│                                         │
│  File Naming Pattern                    │
│  ┌─────────────────────────────────┐   │
│  │ [Default] pab_{code}_{date}     │   │
│  │ [Custom]  {code}_{cohort}_{date}│   │
│  └─────────────────────────────────┘   │
│                                         │
│  Clear Data After Export                │
│  ┌─────────────────────────────────┐   │
│  │ [●] Auto-clear storage after    │   │
│  │       export completes          │   │
│  └─────────────────────────────────┘   │
│                                         │
│  ─────────────────────────────────────  │
│  Version: 1.0.0                         │
│                                         │
│  [Reset to Defaults]                    │
│                                         │
└─────────────────────────────────────────┘
```

### HTML Structure

Add to `src/ui/popup.html`:

```html
<!-- Settings button in header (modify existing h1 area) -->
<div class="header-row">
  <h1>PAB Excel Exporter</h1>
  <button id="btn-settings" class="btn-icon" title="Settings">⚙️</button>
</div>

<!-- Settings overlay panel -->
<div id="settings-overlay" class="settings-overlay hidden">
  <div class="settings-panel">
    <div class="settings-header">
      <h2>⚙️ Settings</h2>
      <button id="btn-close-settings" class="btn-icon btn-close" title="Close">✕</button>
    </div>

    <div class="settings-body">
      <!-- Debug Mode -->
      <div class="setting-group">
        <label class="setting-label" for="setting-debug-mode">Debug Mode</label>
        <p class="setting-description">Enable detailed console logging for troubleshooting</p>
        <label class="toggle-switch">
          <input type="checkbox" id="setting-debug-mode">
          <span class="toggle-slider"></span>
          <span class="toggle-text">Enable console logging</span>
        </label>
      </div>

      <!-- Auto-Scrape -->
      <div class="setting-group">
        <label class="setting-label" for="setting-auto-scrape">Auto-Scrape on Page Load</label>
        <p class="setting-description">Automatically scrape data when a PAB page is opened</p>
        <label class="toggle-switch">
          <input type="checkbox" id="setting-auto-scrape">
          <span class="toggle-slider"></span>
          <span class="toggle-text">Auto-scrape enabled</span>
        </label>
      </div>

      <!-- Export Format -->
      <div class="setting-group">
        <label class="setting-label">Export Format</label>
        <p class="setting-description">Choose which data to include in the exported Excel file</p>
        <div class="radio-group">
          <label class="radio-option">
            <input type="radio" name="export-format" value="student-stages" checked>
            <span>Student & Stages</span>
          </label>
          <label class="radio-option">
            <input type="radio" name="export-format" value="student-courses">
            <span>Student & Courses</span>
          </label>
          <label class="radio-option">
            <input type="radio" name="export-format" value="combined">
            <span>Combined (all sheets)</span>
          </label>
        </div>
      </div>

      <!-- File Naming Pattern -->
      <div class="setting-group">
        <label class="setting-label" for="setting-filename-pattern">File Naming Pattern</label>
        <p class="setting-description">Choose the filename format for exported files</p>
        <select id="setting-filename-pattern" class="setting-select">
          <option value="default">Default — pab_{code}_{date}</option>
          <option value="detailed">Detailed — {code}_{cohort}_{date}</option>
          <option value="minimal">Minimal — {code}</option>
        </select>
        <p class="setting-hint" id="filename-preview">Preview: pab_CSE2023_2026-04-04.xlsx</p>
      </div>

      <!-- Clear Data After Export -->
      <div class="setting-group">
        <label class="setting-label" for="setting-clear-after-export">Clear Data After Export</label>
        <p class="setting-description">Automatically remove scraped data from storage after exporting</p>
        <label class="toggle-switch">
          <input type="checkbox" id="setting-clear-after-export" checked>
          <span class="toggle-slider"></span>
          <span class="toggle-text">Clear storage after export</span>
        </label>
      </div>

      <!-- Divider -->
      <hr class="settings-divider">

      <!-- About / Version -->
      <div class="setting-group setting-about">
        <p class="about-text">PAB Excel Exporter</p>
        <p class="about-version">Version <span id="setting-version">1.0.0</span></p>
        <p class="about-manifest">Manifest V3</p>
      </div>
    </div>

    <div class="settings-footer">
      <button id="btn-reset-settings" class="btn btn-danger btn-sm">Reset to Defaults</button>
    </div>
  </div>
</div>
```

### CSS Styling

Add to `src/ui/css/popup.css`:

```css
/* Header row with settings button */
.header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.header-row h1 {
  margin-bottom: 0;
  flex: 1;
}

.btn-icon {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 18px;
  padding: 4px 8px;
  border-radius: 4px;
  transition: background 0.2s;
  line-height: 1;
}

.btn-icon:hover {
  background: #e5e5e5;
}

/* Settings overlay */
.settings-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: fadeIn 0.15s ease-out;
}

.settings-overlay.hidden {
  display: none;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* Settings panel */
.settings-panel {
  background: #fff;
  border-radius: 8px;
  width: 360px;
  max-height: 500px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  animation: slideUp 0.2s ease-out;
}

@keyframes slideUp {
  from { transform: translateY(10px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

.settings-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid #eee;
}

.settings-header h2 {
  font-size: 16px;
  margin: 0;
  color: #1F3864;
}

.btn-close {
  font-size: 16px;
  color: #666;
}

.btn-close:hover {
  color: #333;
  background: #f0f0f0;
}

.settings-body {
  padding: 16px;
  overflow-y: auto;
  flex: 1;
}

/* Setting groups */
.setting-group {
  margin-bottom: 20px;
}

.setting-group:last-child {
  margin-bottom: 0;
}

.setting-label {
  display: block;
  font-weight: 600;
  font-size: 13px;
  color: #333;
  margin-bottom: 4px;
}

.setting-description {
  font-size: 11px;
  color: #888;
  margin: 0 0 8px 0;
}

.setting-hint {
  font-size: 11px;
  color: #2196F3;
  margin: 4px 0 0 0;
  font-style: italic;
}

/* Toggle switch */
.toggle-switch {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  user-select: none;
}

.toggle-switch input[type="checkbox"] {
  display: none;
}

.toggle-slider {
  width: 40px;
  height: 22px;
  background: #ccc;
  border-radius: 11px;
  position: relative;
  transition: background 0.2s;
  flex-shrink: 0;
}

.toggle-slider::after {
  content: '';
  position: absolute;
  width: 18px;
  height: 18px;
  background: #fff;
  border-radius: 50%;
  top: 2px;
  left: 2px;
  transition: transform 0.2s;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
}

.toggle-switch input:checked + .toggle-slider {
  background: #4CAF50;
}

.toggle-switch input:checked + .toggle-slider::after {
  transform: translateX(18px);
}

.toggle-text {
  font-size: 12px;
  color: #555;
}

/* Radio group */
.radio-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.radio-option {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 12px;
  color: #333;
  padding: 6px 8px;
  border-radius: 4px;
  transition: background 0.15s;
}

.radio-option:hover {
  background: #f5f7fa;
}

.radio-option input[type="radio"] {
  accent-color: #2196F3;
}

/* Select dropdown */
.setting-select {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 12px;
  background: #fff;
  cursor: pointer;
}

.setting-select:focus {
  outline: none;
  border-color: #2196F3;
  box-shadow: 0 0 0 2px rgba(33, 150, 243, 0.1);
}

/* Divider */
.settings-divider {
  border: none;
  border-top: 1px solid #eee;
  margin: 16px 0;
}

/* About section */
.setting-about {
  text-align: center;
}

.about-text {
  font-weight: 600;
  font-size: 13px;
  color: #1F3864;
  margin: 0 0 2px 0;
}

.about-version {
  font-size: 12px;
  color: #666;
  margin: 0 0 2px 0;
}

.about-manifest {
  font-size: 11px;
  color: #999;
  margin: 0;
}

/* Settings footer */
.settings-footer {
  padding: 12px 16px;
  border-top: 1px solid #eee;
  display: flex;
  justify-content: flex-start;
}

.btn-sm {
  padding: 6px 12px;
  font-size: 12px;
}
```

### Storage Strategy

**Use `chrome.storage.sync`** for settings — this syncs across devices when the user is signed into Chrome with the same Google account. This is appropriate for settings because:
- Settings are small key-value pairs (well within the 100KB sync quota)
- Users expect settings to persist across devices
- Settings don't change frequently

**Use `chrome.storage.local`** for scraped data (already implemented) — this is appropriate because:
- Scraped data can be large (many students)
- Sync quota is limited (100KB)
- Data is device-specific

### Settings Schema & Defaults

```javascript
// Settings key in chrome.storage.sync
const SETTINGS_KEY = 'pabSettings';

// Default settings
const DEFAULT_SETTINGS = {
  // Debug mode — controls console logging in popup.js
  debugMode: true,

  // Auto-scrape — triggers scrape when content script loads on PAB page
  autoScrape: false,

  // Export format — which sheet(s) to include
  // Values: 'student-stages' | 'student-courses' | 'combined'
  exportFormat: 'combined',

  // File naming pattern
  // Values: 'default' | 'detailed' | 'minimal'
  filenamePattern: 'default',

  // Clear data after export — currently always clears, make it optional
  clearAfterExport: true,
};

// Settings validation — ensure all required keys exist
function validateSettings(settings) {
  const validated = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    if (settings && key in settings) {
      const value = settings[key];
      // Type-check each setting
      switch (key) {
        case 'debugMode':
        case 'autoScrape':
        case 'clearAfterExport':
          validated[key] = typeof value === 'boolean' ? value : DEFAULT_SETTINGS[key];
          break;
        case 'exportFormat':
          validated[key] = ['student-stages', 'student-courses', 'combined'].includes(value)
            ? value
            : DEFAULT_SETTINGS[key];
          break;
        case 'filenamePattern':
          validated[key] = ['default', 'detailed', 'minimal'].includes(value)
            ? value
            : DEFAULT_SETTINGS[key];
          break;
        default:
          validated[key] = DEFAULT_SETTINGS[key];
      }
    }
  }
  return validated;
}
```

### Filename Pattern Logic

```javascript
// Pattern templates
const FILENAME_PATTERNS = {
  default:  (pabCode, cohort, date) => `pab_${pabCode}_${date}.xlsx`,
  detailed: (pabCode, cohort, date) => `${pabCode}_${cohort}_${date}.xlsx`,
  minimal:  (pabCode, cohort, date) => `${pabCode}.xlsx`,
};

// Usage in export flow
function generateFilename(data, pattern) {
  const pabCode = data.pab_code || 'unknown';
  const cohort = (data.cohort_description || '').replace(/\s+/g, '_');
  const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  const formatter = FILENAME_PATTERNS[pattern] || FILENAME_PATTERNS.default;
  return formatter(pabCode, cohort, date);
}
```

---

## Logic Flow

### Settings Load/Save Flow

```
Popup Opens
    │
    ▼
Load settings from chrome.storage.sync
    │
    ├── Settings exist ──► Validate ──► Apply to UI
    │
    └── No settings ──► Use DEFAULT_SETTINGS ──► Apply to UI
    │
    ▼
User interacts with settings
    │
    ├── Toggle changed ──► Save immediately to chrome.storage.sync
    │
    ├── Radio changed ──► Save immediately to chrome.storage.sync
    │
    ├── Select changed ──► Save immediately + update filename preview
    │
    └── Reset clicked ──► Restore DEFAULT_SETTINGS ──► Save ──► Update UI
    │
    ▼
Settings applied to extension behavior:
    │
    ├── debugMode → Controls DEBUG flag in popup.js
    ├── autoScrape → Content script checks on page load
    ├── exportFormat → Passed to exportToExcel message
    ├── filenamePattern → Used when generating download filename
    └── clearAfterExport → Controls whether storage is cleared post-export
```

### Settings Apply Flow (per setting)

```
debugMode = true/false
    │
    ▼
  Controls console.log/console.error output in popup.js
  - When false: debugLog() and debugError() become no-ops
  - When true: logs appear in extension DevTools console

autoScrape = true/false
    │
    ▼
  Content script checks on document_idle
  - When true: Automatically calls extractAllData() and saves to storage
  - When false: Waits for user to click "Scrape Data" button

exportFormat = 'student-stages' | 'student-courses' | 'combined'
    │
    ▼
  Passed to content script via exportToExcel message
  - Content script generates only the selected sheet(s)
  - 'combined' = all 3 sheets (current default behavior)

filenamePattern = 'default' | 'detailed' | 'minimal'
    │
    ▼
  Used in buildFileName() or export flow
  - Generates filename based on selected pattern
  - Preview shown in settings UI updates on change

clearAfterExport = true/false
    │
    ▼
  After export completes:
  - When true: chrome.storage.local.remove('pabData')
  - When false: Data remains in storage for re-export
```

### Message Protocol Update

The `exportToExcel` message from popup to content script needs to include settings:

```javascript
// Current (popup.js):
chrome.tabs.sendMessage(tab.id, { action: 'exportToExcel' });

// New (popup.js):
chrome.tabs.sendMessage(tab.id, {
  action: 'exportToExcel',
  settings: {
    exportFormat: settings.exportFormat,
    filenamePattern: settings.filenamePattern,
    clearAfterExport: settings.clearAfterExport
  }
});
```

---

## Edge Cases

### EC-001: First-Time User (No Settings Stored)
- **Scenario**: User opens popup for the first time, no settings exist in `chrome.storage.sync`
- **Handling**: Load `DEFAULT_SETTINGS`, apply to UI, save to sync storage silently
- **Expected**: All toggles/radios show default values, no errors

### EC-002: Corrupted/Invalid Settings in Storage
- **Scenario**: Settings object exists but has invalid values (e.g., `exportFormat: 'invalid'`)
- **Handling**: `validateSettings()` replaces invalid values with defaults, logs warning if debug mode is on
- **Expected**: UI shows corrected values, invalid values are overwritten in storage

### EC-003: Storage Sync Quota Exceeded
- **Scenario**: `chrome.storage.sync` quota (100KB) is reached (unlikely for settings alone)
- **Handling**: Fall back to `chrome.storage.local` for settings, show subtle warning in settings panel
- **Expected**: Settings still work, user sees warning message

### EC-004: Settings Panel Opened with No Data
- **Scenario**: User opens settings popup when no PAB data has been scraped
- **Handling**: Settings panel still works normally; filename preview shows placeholder values
- **Expected**: Preview shows `pab_unknown_2026-04-04.xlsx` or similar

### EC-005: Rapid Settings Changes
- **Scenario**: User rapidly toggles settings on/off
- **Handling**: Each change triggers `chrome.storage.sync.set()` — Chrome handles queuing internally. No debounce needed for settings (they're small writes)
- **Expected**: Final state is correctly saved

### EC-006: Export Format Changed Mid-Session
- **Scenario**: User changes export format from 'combined' to 'student-stages' while data is loaded
- **Handling**: Setting saves immediately; next export uses new format. No re-scrape needed
- **Expected**: Next export produces only the selected sheet

### EC-007: Clear After Export Disabled, Then Re-Export
- **Scenario**: User disables clear-after-export, exports, then exports again
- **Handling**: Data remains in storage; second export uses same data
- **Expected**: Both exports succeed with identical data

### EC-008: Auto-Scrape on Non-PAB Page
- **Scenario**: Auto-scrape is enabled but user opens a non-PAB page
- **Handling**: Content script checks if page is a valid PAB page before scraping (uses existing `checkPage()` logic)
- **Expected**: No scrape attempt, no error

---

## Acceptance Criteria

| ID | Criteria | Test Method |
|----|----------|-------------|
| AC-1 | Settings gear icon appears in popup header | Visual inspection |
| AC-2 | Clicking gear icon opens settings overlay | Click test |
| AC-3 | Clicking ✕ or outside panel closes overlay | Click test |
| AC-4 | Debug mode toggle controls console output | Toggle on/off, check console |
| AC-5 | Auto-scrape toggle triggers scrape on page load | Enable, open PAB page, verify |
| AC-6 | Export format radio buttons save and apply | Select each, export, verify sheets |
| AC-7 | Filename pattern dropdown updates preview | Select each pattern, check preview text |
| AC-8 | Clear after export toggle controls storage cleanup | Disable, export, verify data remains |
| AC-9 | Reset to defaults restores all default values | Change settings, click reset, verify |
| AC-10 | Settings persist after closing and reopening popup | Change settings, close popup, reopen |
| AC-11 | Version info displays correctly from manifest.json | Visual inspection |
| AC-12 | Settings panel fits within popup dimensions | Visual inspection at 400px width |

---

## Implementation Steps

### Phase 1: Constants & Settings Schema

| ID | Subtask | File | Description |
|----|---------|------|-------------|
| 1.1 | Add settings constants | `src/core/constants.js` | Add `DEFAULT_SETTINGS`, `SETTINGS_KEY`, `FILENAME_PATTERNS` constants |
| 1.2 | Add settings helpers | `src/core/storage.js` | Add `loadSettings()`, `saveSettings()`, `resetSettings()` functions |

### Phase 2: HTML Structure

| ID | Subtask | File | Description |
|----|---------|------|-------------|
| 2.1 | Add settings button | `src/ui/popup.html` | Add gear icon button in header row |
| 2.2 | Add settings overlay | `src/ui/popup.html` | Add full settings panel HTML with all controls |

### Phase 3: CSS Styling

| ID | Subtask | File | Description |
|----|---------|------|-------------|
| 3.1 | Add header row styles | `src/ui/css/popup.css` | `.header-row`, `.btn-icon` styles |
| 3.2 | Add overlay styles | `src/ui/css/popup.css` | `.settings-overlay`, `.settings-panel` with animations |
| 3.3 | Add control styles | `src/ui/css/popup.css` | Toggle switches, radio groups, select, about section |

### Phase 4: Popup JavaScript Logic

| ID | Subtask | File | Description |
|----|---------|------|-------------|
| 4.1 | Settings open/close | `src/ui/popup.js` | Add event listeners for settings button and close button |
| 4.2 | Load settings on popup open | `src/ui/popup.js` | Call `loadSettings()` in DOMContentLoaded, apply to UI |
| 4.3 | Toggle handlers | `src/ui/popup.js` | Bind change events for debug mode, auto-scrape, clear-after-export |
| 4.4 | Radio handler | `src/ui/popup.js` | Bind change event for export format |
| 4.5 | Select handler + preview | `src/ui/popup.js` | Bind change event for filename pattern, update preview text |
| 4.6 | Reset handler | `src/ui/popup.js` | Reset all settings to defaults, save, update UI |
| 4.7 | Debug mode apply | `src/ui/popup.js` | Make `debugLog`/`debugError` respect `debugMode` setting |
| 4.8 | Version display | `src/ui/popup.js` | Read version from `chrome.runtime.getManifest()` and display |

### Phase 5: Content Script Integration

| ID | Subtask | File | Description |
|----|---------|------|-------------|
| 5.1 | Auto-scrape check | `src/content/content.js` | On load, check `autoScrape` setting, trigger scrape if enabled |
| 5.2 | Export settings passthrough | `src/content/content.js` | Read `exportFormat`, `filenamePattern`, `clearAfterExport` from message |
| 5.3 | Filename generation | `src/scraper/index.js` or `src/excel/index.js` | Update `buildFileName()` to accept pattern parameter |
| 5.4 | Conditional clear | `src/content/content.js` | Only clear storage if `clearAfterExport` is true |

### Phase 6: Testing & Verification

| ID | Subtask | Description |
|----|---------|-------------|
| 6.1 | Manual: Settings UI | Open popup, verify settings panel renders correctly |
| 6.2 | Manual: Toggle persistence | Change settings, close popup, reopen, verify values persist |
| 6.3 | Manual: Debug mode | Toggle off, verify no console output in extension DevTools |
| 6.4 | Manual: Export format | Select each format, export, verify correct sheets in Excel |
| 6.5 | Manual: Filename patterns | Select each pattern, export, verify filename matches |
| 6.6 | Manual: Clear after export | Disable, export, verify data remains in storage |
| 6.7 | Manual: Reset to defaults | Change all settings, click reset, verify defaults restored |
| 6.8 | Manual: Auto-scrape | Enable, open PAB page, verify automatic scrape |

---

## File Changes Summary

| File | Change Type | Description |
|------|-------------|-------------|
| `src/core/constants.js` | Modify | Add settings defaults, filename patterns, settings key |
| `src/core/storage.js` | Modify | Add loadSettings, saveSettings, resetSettings helpers |
| `src/ui/popup.html` | Modify | Add settings button + overlay panel HTML |
| `src/ui/css/popup.css` | Modify | Add all settings-related CSS (overlay, toggles, radios, etc.) |
| `src/ui/popup.js` | Modify | Add settings load/save/apply logic, update debugLog to respect setting |
| `src/content/content.js` | Modify | Add auto-scrape check, conditional clear after export |
| `src/scraper/index.js` | Modify | Update `buildFileName()` to accept pattern parameter |
| `src/excel/index.js` | Modify | Pass export format to workbook builder |
| `manifest.json` | No change | `storage` permission already present |

---

## Dependencies

- `chrome.storage.sync` API — for persisting settings across sessions/devices
- `chrome.storage.local` API — already used for scraped data
- `chrome.runtime.getManifest()` — for reading extension version
- Existing export flow — settings integrate into current export message protocol
- Existing content script message handlers — need to accept settings in payload

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Settings panel too tall for popup | Medium | Use `max-height: 500px` with scrollable body |
| `chrome.storage.sync` rate limiting | Low | Settings are small; writes are infrequent |
| Breaking existing export flow | High | Pass settings as optional; fall back to current behavior if missing |
| Auto-scrape causes performance issues | Medium | Only trigger on valid PAB pages; respect existing debounce logic |

---

## Status

- [ ] Pending
- [x] In Progress
- [ ] Done
- [ ] Cancelled

---

## Notes

- Settings UI uses vanilla JS only — no frameworks, consistent with existing codebase
- All settings save immediately on change (no "Save" button needed)
- Settings panel is a modal overlay, not a separate Chrome options page (FT-0001 covers the options page for extension mode behavior)
- The `DEBUG` constant in `popup.js` (line 20) should be replaced with a dynamic check against the `debugMode` setting
- Consider adding a subtle "Settings saved" toast notification for user feedback (optional, nice-to-have)
- Filename preview should update in real-time when pattern changes
- Version number should be read dynamically from `manifest.json` via `chrome.runtime.getManifest().version`

---

## Implementation Notes (2026-04-04)

### Completed Implementation: Chrome Extension Options Page

**Files Created:**
- `src/options/options.html` — Options page with radio card UI for extensionMode and popupDisplayMode
- `src/options/options.css` — Clean, card-based styling reusing popup.css color patterns
- `src/options/options.js` — Settings load/save/validation logic with chrome.storage.local

**Files Modified:**
- `manifest.json` — Added `"options_page": "src/options/options.html"`
- `src/main/background.js` — Added settings management:
  - `applyExtensionMode()` — Dynamically sets popup via `chrome.action.setPopup()` based on extensionMode
  - `chrome.storage.onChanged` listener — Reapplies popup behavior when settings change
  - `scrapeAndDownload()` — New function for download mode flow
  - Updated `chrome.action.onClicked` handler — Checks extensionMode before acting

**Settings Storage:**
- Key: `pabSettings` in `chrome.storage.local`
- Schema: `{ extensionMode: 'popup'|'download', popupDisplayMode: 'view'|'search' }`
- Defaults: `{ extensionMode: 'popup', popupDisplayMode: 'view' }`

**Behavior:**
- `extensionMode = 'popup'` (default): `chrome.action.setPopup({ popup: 'src/ui/popup.html' })` — clicking icon opens popup
- `extensionMode = 'download'`: `chrome.action.setPopup({ popup: '' })` — clicking icon fires `onClicked`, triggers scrapeAndDownload
- `popupDisplayMode`: UI-only setting saved for future popup display logic (view vs search)
- Settings changes are detected via `chrome.storage.onChanged` and popup behavior updates dynamically
- popupDisplayMode section is hidden/shown based on extensionMode selection in options page

**Remaining Work (from original task spec):**
- The original task spec also describes a Settings modal overlay within the popup (gear icon, debug mode, auto-scrape, export format, filename pattern, clear-after-export). This is a separate scope from the FT-0001 extension mode options page.
- The options page implemented here covers the FT-0001 extension mode settings only.
