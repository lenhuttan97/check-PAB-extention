# Feature: Extension Mode Settings

## Overview
| ID | Name | Status | Priority |
|----|------|--------|----------|
| FT-0001 | Extension Mode Settings | pending | high |

## Description
Add a configuration feature to allow users to choose what happens when clicking the extension icon.

## Requirements

### Option 1: Download Immediately
- **Behavior**: When clicking extension icon, immediately download Excel file
- **Data source**: Current scraped data from page or stored data
- **Output**: Excel file (.xlsx) - same as current export functionality
- **Filename convention**: `grades_YYYY-MM-DD.xlsx`

### Option 2: View Mode (Default/Current)
- **Behavior**: Open popup with DataTable showing data
- **Features**: 
  - Pagination
  - Column sorting
  - Search/filter
  - Column width adjustment
- **UI**: Same as current popup behavior

### Option 3: Search/Filter Mode (Future)
- **Behavior**: User enters search criteria (Cohort Code, Programme, Banner ID, Student Name)
- **Output**: Display filtered results in a table with summary info-bar
- **Status**: Not in Phase 1 - for future implementation

## UI/UX Design

### Settings Interface
- Location: Inside popup (settings gear icon or dropdown)
- Options:
  - [ ] Download immediately
  - [x] View in popup (default)

### Storage
- Use `chrome.storage.local` to persist user preference
- Key: `extensionMode`
- Values: `download` | `popup`

## Technical Implementation

### Files to Modify
1. `src/popup/popup.html` - Add settings UI
2. `src/popup/popup.js` - Add settings logic
3. `src/background/background.js` - Handle mode-based actions

### Flow

```
User clicks extension icon
    │
    ▼
Check stored 'extensionMode' setting
    │
    ├──► If 'download' → Scrape data → Download Excel file
    │
    └──► If 'popup' → Open popup with DataTable
```

## Dependencies
- chrome.storage API
- SheetJS (xlsx) for Excel export
- DataTables for table display

## Acceptance Criteria

| ID | Criteria | Test Method |
|----|----------|-------------|
| AC1 | User can select "Download immediately" mode | Select option, click icon |
| AC2 | User can select "View in popup" mode | Select option, click icon |
| AC3 | Setting persists across browser sessions | Close browser, reopen, verify |
| AC4 | Download mode downloads correct Excel file | Click icon, verify file content |
| AC5 | Popup mode shows DataTable correctly | Click icon, verify table |

## Related Documents
- [REQUIREMENTS.md](../requirements/REQUIREMENTS.md)
- [Content Script Logic](../requirements/REQUIREMENTS.md#content-script---scrape-dữ-liệu-sinh-viên)

## Notes
- Option 3 (Search/Filter mode) is for future phase
- Default mode should be "View in popup" to maintain current behavior