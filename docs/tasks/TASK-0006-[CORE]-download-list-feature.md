# TASK-0006-[CORE] - Download List Feature

## Overview
| ID | Task | Status | Priority | Phase |
|----|------|--------|----------|-------|
| TASK-0006-[CORE] | Download List Feature | pending | high | Export |

## Description
Provide options for users to download scraped data - either all at once or selected items individually.

---

## Requirements

### Option 1: Download All
- **Button**: "Download All" button in popup
- **Behavior**: Downloads single Excel file containing all scraped data from all cohorts
- **Filename**: `grades_all_YYYY-MM-DD.xlsx`
- **Sheet structure**: Single sheet with all records
- **Columns**: Include cohort code for each record

### Option 2: Select & Download Individual
- **UI**: Checkbox next to each cohort in list view
- **Behavior**: User selects specific cohorts using checkboxes
- **Button**: "Download Selected" button (disabled until items selected)
- **Output**: Separate Excel file for each selected item
- **Filename**: `grades_{cohort_code}_YYYY-MM-DD.xlsx`
- **Multiple selection**: Support selecting multiple items → download multiple files

### UI Layout
```
┌─────────────────────────────────────────┐
│  [Download All]  [Download Selected]  │
├─────────────────────────────────────────┤
│  ☐ CSE2023 - 25 students - Apr 4       │
│  ☑ CSE2024 - 30 students - Apr 4       │
│  ☑ CSE2025 - 18 students - Apr 4       │
│  ☐ CSE2026 - 22 students - Apr 4       │
├─────────────────────────────────────────┤
│  Selected: 2 items                      │
└─────────────────────────────────────────┘
```

---

## Excel Output Structure

### Download All - Single File
```excel
Filename: grades_all_2026-04-04.xlsx
Sheet: All Grades

| Cohort | Student ID | Student Name | Course | Grade | Course Type |
|--------|------------|--------------|--------|-------|-------------|
| CSE2023| 12345      | John Smith   | CS101  | A     | Core        |
| CSE2023| 12346      | Jane Doe     | CS101  | B     | Core        |
| CSE2024| 22345      | Bob Wilson   | CS201  | A     | Elective    |
| ...    | ...        | ...          | ...    | ...   | ...         |
```

### Download Selected - Individual Files
```excel
Filename: grades_CSE2024_2026-04-04.xlsx
Sheet: Grades

| Student ID | Student Name | Course | Grade | Course Type |
|------------|--------------|--------|-------|-------------|
| 22345      | Bob Wilson   | CS201  | A     | Elective    |
| 22346      | Alice Brown  | CS201  | B     | Elective    |
| ...        | ...          | ...    | ...   | ...         |
```

---

## Implementation Details

### Data Model
```javascript
// Each cohort's stored data
{
    cohortCode: "CSE2023",
    scrapeTime: "2026-04-04T10:00:00Z",
    studentCount: 25,
    students: [
        {
            studentId: "12345",
            studentName: "John Smith",
            courses: [
                {
                    courseCode: "CS101",
                    grade: "A",
                    courseType: "Core"
                }
            ]
        }
    ]
}
```

### Download All Function
```javascript
function downloadAll(cohortDataList) {
    // Flatten all student data
    const allRecords = [];
    
    for (const cohort of cohortDataList) {
        if (cohort.status !== 'success') continue;
        
        for (const student of cohort.students) {
            for (const course of student.courses) {
                allRecords.push({
                    cohort: cohort.cohortCode,
                    studentId: student.studentId,
                    studentName: student.studentName,
                    course: course.courseCode,
                    grade: course.grade,
                    courseType: course.courseType
                });
            }
        }
    }
    
    // Create Excel
    const worksheet = XLSX.utils.json_to_sheet(allRecords);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "All Grades");
    
    // Download
    const filename = `grades_all_${formatDate(new Date())}.xlsx`;
    XLSX.writeFile(workbook, filename);
}
```

### Download Selected Function
```javascript
function downloadSelected(cohortDataList, selectedCohortCodes) {
    for (const cohortCode of selectedCohortCodes) {
        const cohort = cohortDataList.find(c => c.cohortCode === cohortCode);
        if (!cohort || cohort.status !== 'success') continue;
        
        // Flatten student data (without cohort column)
        const records = [];
        for (const student of cohort.students) {
            for (const course of student.courses) {
                records.push({
                    studentId: student.studentId,
                    studentName: student.studentName,
                    course: course.courseCode,
                    grade: course.grade,
                    courseType: course.courseType
                });
            }
        }
        
        // Create Excel
        const worksheet = XLSX.utils.json_to_sheet(records);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Grades");
        
        // Download (browser will prompt for each)
        const filename = `grades_${cohortCode}_${formatDate(new Date())}.xlsx`;
        XLSX.writeFile(workbook, filename);
    }
}
```

### Checkbox Handling
```javascript
// Track selected items
const selectedItems = new Set();

function toggleSelection(cohortCode) {
    if (selectedItems.has(cohortCode)) {
        selectedItems.delete(cohortCode);
    } else {
        selectedItems.add(cohortCode);
    }
    updateDownloadButtonState();
}

function updateDownloadButtonState() {
    const downloadSelectedBtn = document.getElementById('download-selected');
    downloadSelectedBtn.disabled = selectedItems.size === 0;
    
    // Update selected count display
    document.getElementById('selected-count').textContent = 
        `Selected: ${selectedItems.size} items`;
}
```

---

## User Interactions

### Checkbox Interactions
| Action | Result |
|--------|--------|
| Click checkbox | Toggle selection for that item |
| Click "Select All" | Select all items |
| Click "Deselect All" | Deselect all items |

### Download Button States
| State | Download All | Download Selected |
|-------|--------------|-------------------|
| No data | Disabled | Disabled |
| Data available | Enabled | Disabled (no selection) |
| Items selected | Enabled | Enabled |

---

## Edge Cases

| ID | Scenario | Handling |
|----|----------|----------|
| EC-001 | No data scraped | Show message "No data to download" |
| EC-002 | All selected items failed | Show message "Selected items have no data" |
| EC-003 | Large dataset (>10k rows) | Show warning, process in chunks |
| EC-004 | Duplicate filenames | Add timestamp suffix |
| EC-005 | Browser blocks multiple downloads | Show message, suggest Download All instead |

---

## Acceptance Criteria

| ID | Criteria | Test Method |
|----|----------|-------------|
| AC1 | Download All creates single file with all data | Click button, verify file content |
| AC2 | Download All includes cohort column | Check Excel columns |
| AC3 | Checkboxes appear next to each cohort | Visual inspection |
| AC4 | Selecting checkbox enables Download Selected | Click checkbox, verify button |
| AC5 | Download Selected creates separate files | Select items, click, verify files |
| AC6 | Selected count updates correctly | Toggle selection, verify count |
| AC7 | Empty state shows appropriate message | No data scenario |
| AC8 | Filename follows convention | Check generated filenames |

---

## Related Documents
- Feature Spec: @docs/features/FT-0001-extension-mode-settings.md
- TASK-0005-[CORE] - Input List Feature

---

## Dependencies
- SheetJS (xlsx) library
- chrome.storage API
- Input List Feature (TASK-0005)
