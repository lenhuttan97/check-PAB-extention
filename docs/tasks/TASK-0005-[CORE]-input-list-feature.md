# TASK-0005-[CORE] - Input List Feature

## Overview
| ID | Task | Status | Priority | Phase |
|----|------|--------|----------|-------|
| TASK-0005-[CORE] | Input List Feature | pending | high | Input Processing |

## Description
Allow users to input multiple cohort codes at once in the popup, then automatically iterate through each code to scrape data.

---

## Requirements

### Core Functionality
1. **Input Area**: Textarea in popup for entering cohort codes
2. **Input Formats Supported**:
   - Newline separated: `CSE2023\nCSE2024\nCSE2025`
   - Comma separated: `CSE2023, CSE2024, CSE2025`
   - Mixed: `CSE2023,CSE2024\nCSE2025`
3. **Validation**:
   - Remove empty lines
   - Trim whitespace from each item
   - Validate format (alphanumeric + dash only)
   - Show error for invalid inputs
4. **Process Button**: "Start" button to begin processing

### User Flow
```
1. User clicks "Input List" button in popup
2. Input area appears with placeholder text
3. User enters cohort codes (one per line or comma separated)
4. User clicks "Start Processing"
5. System validates input:
   - If invalid → Show error message, highlight invalid items
   - If valid → Proceed to step 6
6. System iterates through each code:
   - Navigate to PAB page for cohort
   - Scrape student data
   - Store results
7. Show progress during processing
8. After complete → Show summary (total, success, failed)
```

---

## UI/UX Design

### Input List UI
```
┌─────────────────────────────────────────┐
│  Input List                             │
├─────────────────────────────────────────┤
│                                         │
│  Enter cohort codes (one per line      │
│  or comma separated):                  │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │ CSE2023                        │   │
│  │ CSE2024                        │   │
│  │ CSE2025                        │   │
│  │                                │   │
│  └─────────────────────────────────┘   │
│                                         │
│  Example: CSE2023, CSE2024, CSE2025    │
│                                         │
│  [Start Processing]  [Cancel]          │
│                                         │
└─────────────────────────────────────────┘
```

### Progress UI
```
┌─────────────────────────────────────────┐
│  Processing...                         │
├─────────────────────────────────────────┤
│                                         │
│  ████████████░░░░░░░░  50%             │
│                                         │
│  Processing: CSE2023 (2/4)              │
│                                         │
│  ✓ CSE2023 - 25 students                │
│  ✓ CSE2024 - 30 students                │
│  ⟳ CSE2025 - Scraping...                │
│  ○ CSE2026 - Pending                    │
│                                         │
└─────────────────────────────────────────┘
```

### Summary UI (After Complete)
```
┌─────────────────────────────────────────┐
│  Processing Complete                    │
├─────────────────────────────────────────┤
│                                         │
│  Total: 4 cohorts                       │
│  ✓ Success: 3                          │
│  ✗ Failed: 1                          │
│                                         │
│  ✓ CSE2023 - 25 students                │
│  ✓ CSE2024 - 30 students                │
│  ✗ CSE2025 - Error: Page not found      │
│  ✓ CSE2026 - 22 students                │
│                                         │
│  [View Results] [Download All]          │
│                                         │
└─────────────────────────────────────────┘
```

---

## Implementation Details

### Validation Logic
```javascript
function validateInput(input) {
    // Split by newline or comma
    const items = input
        .split(/[\n,]/)  // Split by newline or comma
        .map(item => item.trim())  // Trim whitespace
        .filter(item => item.length > 0);  // Remove empty
    
    const validPattern = /^[A-Za-z0-9-]+$/;
    const invalidItems = items.filter(item => !validPattern.test(item));
    
    return {
        isValid: invalidItems.length === 0,
        items: items,
        invalidItems: invalidItems
    };
}
```

### Iteration Logic
```javascript
async function processCohortList(cohortCodes) {
    const results = [];
    
    for (let i = 0; i < cohortCodes.length; i++) {
        const cohortCode = cohortCodes[i];
        
        try {
            // Navigate to page
            await navigateToCohort(cohortCode);
            
            // Scrape data
            const students = await scrapeStudentData();
            
            // Store result
            const result = {
                cohortCode: cohortCode,
                scrapeTime: new Date().toISOString(),
                studentCount: students.length,
                students: students,
                status: 'success'
            };
            
            await storeCohortData(result);
            results.push(result);
            
        } catch (error) {
            results.push({
                cohortCode: cohortCode,
                status: 'failed',
                error: error.message
            });
        }
        
        // Update progress
        updateProgress(i + 1, cohortCodes.length);
    }
    
    return results;
}
```

---

## Storage Schema
```javascript
// chrome.storage.local
{
    "cohortList": [
        {
            "cohortCode": "CSE2023",
            "scrapeTime": "2026-04-04T10:00:00Z",
            "studentCount": 25,
            "students": [...],
            "status": "success"
        }
    ],
    "currentProcessingIndex": 0
}
```

---

## Edge Cases

| ID | Scenario | Handling |
|----|----------|----------|
| EC-001 | Empty input | Show message "Please enter at least one cohort code" |
| EC-002 | All invalid inputs | Show error with list of invalid codes |
| EC-003 | Page not found | Mark as failed, continue with next |
| EC-004 | Network error | Retry once, then mark as failed |
| EC-005 | No data on page | Store with 0 students, mark as success |
| EC-006 | User cancels | Stop iteration, keep already stored data |

---

## Acceptance Criteria

| ID | Criteria | Test Method |
|----|----------|-------------|
| AC1 | User can enter multiple cohort codes | Enter codes, verify parsed correctly |
| AC2 | Newline and comma separation both work | Test both formats |
| AC3 | Invalid inputs are rejected with message | Enter invalid characters, verify error |
| AC4 | Progress is shown during processing | Start processing, verify progress bar |
| AC5 | Failed cohorts are marked | Force failure, verify status |
| AC6 | Data persists after completion | Complete processing, refresh, verify data |
| AC7 | User can cancel processing | Click cancel, verify stops |
| AC8 | Summary shows correct counts | Process known data, verify counts |

---

## Related Documents
- Feature Spec: @docs/features/FT-0001-extension-mode-settings.md
- TASK-0006-[CORE] - Download List Feature

---

## Dependencies
- chrome.storage API
- Content script scrape functions
- Navigation logic (before-index → index)
