# Feature: Extension Mode Settings

## Overview
| ID | Name | Status | Priority |
|----|------|--------|----------|
| FT-0001 | Extension Mode Settings | pending | high |

## Description
Add a configuration feature to allow users to choose what happens when clicking the extension icon.

---

## Requirements

### Default Setting
- **Default**: Option 2 (View Popup)
- **Rationale**: Maintains current user behavior, provides better UX for first-time users

### Option 1: Download Immediately
- **Behavior**: When clicking extension icon, immediately download Excel file
- **Data source**: Current scraped data from page or stored data
- **Output**: Excel file (.xlsx) - same as current export functionality
- **Filename convention**: `grades_YYYY-MM-DD.xlsx`

### Option 2: View Popup
- **Behavior**: Open popup with configuration for display mode
- **Sub-options** (when popup is shown):
  - **Option 2a - View Mode**: Display DataTable with data
    - Features: Pagination, Column sorting, Search/filter, Column width adjustment
    - UI: Same as current popup behavior
  - **Option 2b - Search/Filter Mode** (Future): User enters search criteria (Cohort Code, Programme, Banner ID, Student Name), display filtered results in a table with summary info-bar

---

## UI/UX Design

### Settings Interface
- Options:
  - [ ] Download immediately (Option 1)
  - [x] View popup (default) (Option 2)
    - Sub-options inside popup:
      - [x] View Mode (DataTable) - default
      - [ ] Search/Filter Mode (future)
- **Note**: Settings interface is located in **Chrome Extension Options Page** (see "Settings Location" section below)

### Storage
- Use `chrome.storage.local` to persist user preference
- Key: `extensionMode`
- Values: `download` | `popup` 
- Default: `popup` (Option 2 - View Popup)
- Key: `popupDisplayMode` (when popup is selected)
- Values: `view` | `search`
- Default: `view`

---

## Settings Location

Settings location: **Chrome Extension Options Page**

### Access Methods

1. **Right-click extension icon** → Select "Options"
2. **Chrome Extensions page**: Navigate to `chrome://extensions/`, find the extension, click **"Extension options"** link
3. **Direct URL**: Can also be accessed via the link shown on `chrome://extensions/?id=emhofkfndgefpdlnkklhekfhclnobgha`

### Implementation via manifest.json

```json
// manifest.json
{
    "options_page": "options.html"
}
```

### Options Page Structure
```
┌─────────────────────────────────────────────────┐
│  Chrome Extension Options - Grade Checker     │
├─────────────────────────────────────────────────┤
│                                                 │
│  Extension Icon Behavior:                      │
│  ────────────────────────────                   │
│  ○ Download immediately                         │
│  ● View popup (default) ← selected             │
│                                                 │
│  [Save] [Reset to Default]                     │
│                                                 │
└─────────────────────────────────────────────────┘
```

### Files to Create/Modify
1. `src/options/options.html` - Options page UI (Chrome Extension Options Page)
2. `src/options/options.js` - Options page logic
3. `manifest.json` - Add `options_page` entry
4. `src/main/background.js` - Handle mode-based actions

### Storage Keys Summary
| Key | Values | Default | Description |
|-----|--------|---------|-------------|
| `extensionMode` | `download` \| `popup` | `popup` | Primary mode when clicking extension icon |
| `popupDisplayMode` | `view` \| `search` | `view` | Display mode within popup (only when popup is selected) |

### Implementation Notes

- Settings located in **Chrome Extension Options Page** (not inline in popup)
- Access via: Right-click extension icon → "Options" or chrome://extensions/ → "Extension options"
- Settings changes should apply immediately (real-time)
- Settings persist across browser sessions
- No need for inline settings in popup

---

## Implementation Details

### Flow Diagram
```
User clicks extension icon
    │
    ▼
Check stored 'extensionMode' setting
    │
    ├──► If 'download' → Scrape data → Download Excel file
    │
    └──► If 'popup' → Open popup
              │
              ▼
        Check 'popupDisplayMode' setting
              │
              ├──► If 'view' → Show DataTable with data
              │
              └──► If 'search' → Show Search/Filter interface (future)
```

### Background Script Logic
File: `src/main/background.js`

```javascript
// On extension icon click (browserAction)
chrome.browserAction.onClicked.addListener(async (tab) => {
    const settings = await getSettings();
    
    if (settings.extensionMode === 'download') {
        // Send message to content script to scrape and download
        chrome.tabs.sendMessage(tab.id, { action: 'exportToExcel' });
    } else {
        // Open popup (default behavior)
        chrome.browserAction.openPopup();
    }
});

async function getSettings() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['extensionMode', 'popupDisplayMode'], (result) => {
            resolve({
                extensionMode: result.extensionMode || 'popup',
                popupDisplayMode: result.popupDisplayMode || 'view'
            });
        });
    });
}
```

### Popup UI Implementation
File: `src/ui/popup.html`

```html
<!-- Settings Section -->
<div id="settings-panel" class="settings-panel">
    <h3>Cài đặt</h3>
    
    <!-- Extension Mode (Level 1) -->
    <div class="setting-group">
        <label>Khi click icon extension:</label>
        <select id="extension-mode">
            <option value="popup" selected>Tải popup</option>
            <option value="download">Tải file Excel ngay</option>
        </select>
    </div>
    
    <!-- Popup Display Mode (Level 2) - Shown when extensionMode = popup -->
    <div id="popup-display-mode-group" class="setting-group">
        <label>Chế độ hiển thị:</label>
        <select id="popup-display-mode">
            <option value="view" selected>Xem dữ liệu (DataTable)</option>
            <option value="search">Tìm kiếm/Lọc (tương lai)</option>
        </select>
    </div>
</div>
```

### Popup JavaScript Logic
File: `src/ui/popup.js`

```javascript
// Initialize settings UI
function initSettings() {
    loadSettings();
    bindSettingsEvents();
}

function loadSettings() {
    chrome.storage.local.get(['extensionMode', 'popupDisplayMode'], (result) => {
        document.getElementById('extension-mode').value = result.extensionMode || 'popup';
        document.getElementById('popup-display-mode').value = result.popupDisplayMode || 'view';
        updateVisibility();
    });
}

function bindSettingsEvents() {
    // Level 1: Extension Mode
    document.getElementById('extension-mode').addEventListener('change', (e) => {
        const mode = e.target.value;
        chrome.storage.local.set({ extensionMode: mode });
        updateVisibility();
    });
    
    // Level 2: Popup Display Mode
    document.getElementById('popup-display-mode').addEventListener('change', (e) => {
        const mode = e.target.value;
        chrome.storage.local.set({ popupDisplayMode: mode });
        // Update displayed content based on mode
        if (mode === 'view') {
            renderDataTable();
        } else if (mode === 'search') {
            renderSearchInterface();
        }
    });
}

function updateVisibility() {
    const extensionMode = document.getElementById('extension-mode').value;
    const popupModeGroup = document.getElementById('popup-display-mode-group');
    
    // Show Level 2 only when Level 1 = 'popup'
    if (popupModeGroup) {
        popupModeGroup.style.display = extensionMode === 'popup' ? 'block' : 'none';
    }
}
```

---

## Edge Cases

### EC-001: First-time User
- **Scenario**: No settings stored yet
- **Handling**: Use defaults (`popup` mode, `view` sub-mode)

### EC-002: Invalid Stored Value
- **Scenario**: Stored value is invalid (e.g., corrupted)
- **Handling**: Reset to defaults

### EC-003: Popup Blocked
- **Scenario**: Browser blocks popup from opening
- **Handling**: Fallback to download mode with warning

### EC-004: No Data Available
- **Scenario**: User clicks download but no scraped data
- **Handling**: Show error message, prompt to scrape first

---

## Acceptance Criteria

| ID | Criteria | Test Method |
|----|----------|-------------|
| AC1 | User can select "Download immediately" mode | Select option, click extension icon |
| AC2 | User can select "View popup" mode | Select option, click extension icon |
| AC3 | Setting persists across browser sessions | Close browser, reopen, verify |
| AC4 | Download mode downloads correct Excel file | Click icon, verify file content |
| AC5 | Popup mode opens popup correctly | Click icon, verify popup appears |
| AC6 | Inside popup, user can switch between View/Search mode | Select sub-option, verify UI changes |
| AC7 | Level 2 settings hidden when Level 1 = "download" | Toggle Level 1, verify visibility |
| AC8 | Settings saved immediately on change | Change setting, check storage |

---

## Related Documents
- [REQUIREMENTS.md](../requirements/REQUIREMENTS.md)
- [Content Script Logic](../requirements/REQUIREMENTS.md#content-script---scrape-dữ-liệu-sinh-viên)
- [TASK-0003-[UI] - Click Load Full Data](../tasks/TASK-0003-[UI]-click-load-full-data.md)
- [TASK-0004-[CORE] - Add Course Type Column to Export](../tasks/TASK-0004-[CORE]-add-course-type-column.md)
- [TASK-0005-[CORE] - Input List Feature](../tasks/TASK-0005-[CORE]-input-list-feature.md)
- [TASK-0006-[CORE] - Download List Feature](../tasks/TASK-0006-[CORE]-download-list-feature.md)

---

## Dependencies
- chrome.storage API
- SheetJS (xlsx) for Excel export
- DataTables for table display

---

## Notes
- Option 2b (Search/Filter mode) is for future phase
- Default mode should be "View popup" to maintain current behavior
- Default popup sub-mode is "View Mode" (DataTable)

---

# Extension Workflow - Complete Flow

## Overview

This section describes the complete workflow from user input to data export.

### Workflow Flow
```
User opens PAB page (before-index.html)
    │
    ▼
User enters Cohort Code(s) in input field
    │
    ▼
User clicks on a cohort row (or presses Enter)
    │
    ▼
Page navigates to index.html (PAB detail page)
    │
    ▼
Content script auto-scrape data
    │
    ▼
User clicks "Load Full Data" switch (aria-label="view all students as list")
    │
    ▼
Full student data is scraped
    │
    ▼
User clicks extension icon → Opens popup
    │
    ▼
User can View Data / Input List / Download
```

---

## Input List Feature

### Description
Allow users to input multiple cohort codes at once, then automatically iterate through each cohort, scrape data, and export results.

### How It Works
1. User clicks "Input List" button in popup
2. Popup displays input area (textarea) for entering cohort codes
3. User enters codes (newline or comma separated)
4. User clicks "Start" to begin processing
5. System iterates through each code:
   - Navigate to corresponding page
   - Scrape data
   - Store results
6. After all done, show summary and option to download

### Input Methods
- **Newline separated**: Each line = one cohort code
- **Comma separated**: Each comma = one cohort code
- **Mixed**: Both newline and comma supported

### Validation
- Remove empty lines
- Trim whitespace
- Validate format (alphanumeric, dash allowed)
- Show error for invalid inputs

---

## Download List Feature

### Description
Provide options for users to download scraped data - either all at once or selected items.

### Option 1: Download All
- **Button**: "Download All" button in popup
- **Behavior**: Downloads single Excel file containing all scraped data
- **Filename**: `grades_all_YYYY-MM-DD.xlsx`
- **Sheet structure**: Single sheet with all records

### Option 2: Select & Download Individual
- **UI**: Checkbox next to each cohort in list view
- **Behavior**: User selects specific cohorts using checkboxes
- **Button**: "Download Selected" button (enabled only when items selected)
- **Output**: Separate Excel file for each selected item
- **Filename**: `grades_{cohort_code}_YYYY-MM-DD.xlsx`

### Download Options UI
```
┌─────────────────────────────────────────┐
│  [Download All]  [Download Selected] │
├─────────────────────────────────────────┤
│  ☐ Cohort 1 - 25 students             │
│  ☑ Cohort 2 - 30 students             │
│  ☐ Cohort 3 - 18 students             │
│  ☑ Cohort 4 - 22 students             │
└─────────────────────────────────────────┘
```

---

## Complete Workflow Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                      COMPLETE WORKFLOW                           │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  START                                                            │
│    │                                                             │
│    ▼                                                             │
│  ┌─────────────────┐                                            │
│  │ Input List      │ ◄── User enters cohort codes               │
│  │ (popup area)   │     (newline or comma separated)            │
│  └────────┬────────┘                                            │
│           │                                                      │
│           ▼                                                      │
│  ┌─────────────────┐                                            │
│  │ Validate Input  │ ◄── Remove empty, trim, validate           │
│  └────────┬────────┘                                            │
│           │                                                      │
│           ▼                                                      │
│  ┌─────────────────┐                                            │
│  │ Iterate List    │ ◄── For each cohort code                  │
│  │                 │                                            │
│  │  ┌───────────┐  │                                            │
│  │  │ Navigate  │  │ ◄── Go to PAB page for cohort             │
│  │  │ to page   │  │                                            │
│  │  └─────┬─────┘  │                                            │
│  │        │        │                                            │
│  │        ▼        │                                            │
│  │  ┌───────────┐  │                                            │
│  │  │ Scrape    │  │ ◄── Get student data                      │
│  │  │ Data      │  │                                            │
│  │  └─────┬─────┘  │                                            │
│  │        │        │                                            │
│  │        ▼        │                                            │
│  │  ┌───────────┐  │                                            │
│  │  │ Store     │  │ ◄── Save to chrome.storage                │
│  │  │ Results   │  │                                            │
│  │  └─────┬─────┘  │                                            │
│  └────────┼────────┘                                            │
│           │                                                      │
│           ▼                                                      │
│  ┌─────────────────┐                                            │
│  │ Process Complete│ ◄── All cohorts processed                  │
│  │ Show Summary    │     Show list with counts                  │
│  └────────┬────────┘                                            │
│           │                                                      │
│           ▼                                                      │
│  ┌─────────────────┐                                            │
│  │ Download Options│                                            │
│  │                 │                                            │
│  │ [Download All]  │ ◄── Single Excel with all data             │
│  │                 │                                            │
│  │ [ ] Item 1      │                                            │
│  │ [x] Item 2      │ ◄── Checkbox selection                   │
│  │ [ ] Item 3      │                                            │
│  │ [Download Sel.] │ ◄── Separate files for selected            │
│  └─────────────────┘                                            │
│                                                                  │
│  END                                                             │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

### Storage for Multi-Cohort Data
```javascript
// chrome.storage.local structure
{
  "cohortData": [
    {
      "cohortCode": "CSE2023",
      "scrapeTime": "2026-04-04T10:00:00Z",
      "studentCount": 25,
      "students": [...]
    },
    {
      "cohortCode": "CSE2024",
      "scrapeTime": "2026-04-04T10:02:00Z",
      "studentCount": 30,
      "students": [...]
    }
  ]
}
```

---

## File Modifications Summary

| File | Description |
|------|-------------|
| `src/ui/popup.html` | Add Input List textarea, Download buttons, Checkboxes |
| `src/ui/popup.js` | Add input processing, iterate logic, download handling |
| `src/main/content.js` | Add scrape function for single cohort |
| `src/utils/storage.js` | Add multi-cohort storage functions |
| `src/utils/exporter.js` | Add export functions (all/selected) |