# TASK-0004-[CORE]-Add Course Type Column to Export

## Description

Update file export để thêm giá trị từ `class="courseGridDiv"` thứ 3 vào sau cột tổng điểm trong studentCrnGrid.

## Context

- **Related Feature**: FT-0001 - Extension Mode Settings
- **Type**: enhancement
- **Related Task**: TASK-0003-[UI]
- **Related Files**: 
  - `src/content/content.js` (data extraction)
  - `src/excel/worksheet.js` (Excel generation)

---

## Technical Specification

### Data Extraction

#### Source Element Structure
```
.studentCrnGrid
  ├── .courseGridDiv (index 0) = CRN
  ├── .courseGridDiv (index 1) = Mark/Grade
  ├── .courseGridDiv (index 2) = **COURSE TYPE** ← Extract this
  └── (optional more cells)
```

#### Current Extraction Logic (content.js)
From `src/content/content.js` lines 105-123:

```javascript
const crnGrid = courseEl.querySelector(':scope > .studentCrnGrid');
if (crnGrid) {
    const cells = Array.from(crnGrid.querySelectorAll('.courseGridDiv'));
    if (cells.length >= 3) {
        courseDetails.crn = cells[0]?.innerText?.trim() || '';
        courseDetails.mark = cells[1]?.innerText?.trim() || '';
        courseDetails.grade = cells[2]?.innerText?.trim() || '';
    }
}
```

#### Required Change
Add extraction of the 3rd cell (index 2):
```javascript
// Current (3 cells):
// cells[0] = CRN
// cells[1] = Mark
// cells[2] = Grade (currently stored as 'grade')

// New requirement:
// cells[0] = CRN
// cells[1] = Mark  
// cells[2] = Grade/Type (e.g., "CC", "OE") ← This value to add as "course_type"
// cells[3] = ?? (if exists)
```

#### Add to Course Details Object
```javascript
// In extractCourseDetails function
const courseDetails = {
    code,
    term,
    level,
    credits,
    part_of_term,
    grades_not_rolled: gradesNotRolled,
    discounted,
    crn: null,
    mark: null,
    grade: null,
    course_type: null,  // NEW FIELD - add this
    assessments: []
};
```

### Excel Column Placement

#### Current Column Order
| Section | Columns |
|---------|---------|
| Student Info | Name, Student ID, Programme, Stage Info, Outcome, Classification |
| Stage Meta | Stage #, Credits, ASG, DASG |
| Course Data | (per course) Code, Total |

#### New Column Order
| Section | Columns |
|---------|---------|
| Student Info | Name, Student ID, Programme, Stage Info, Outcome, Classification |
| Stage Meta | Stage #, Credits, ASG, DASG |
| Course Data | (per course) Code, **Course Type**, Total |

#### Placement Details
- **Column Name**: "Course Type" or "Type"
- **Position**: Immediately after "Total" column for each course
- **Example**:
  ```
  | CS101 | CC | Total | ← CC is course type
  | CS102 | OE | Total | ← OE is course type
  ```

### Expected Values
Based on typical PAB data:
| Value | Description |
|-------|-------------|
| `CC` | Continuous Assessment |
| `OE` | Online Exam |
| `EX` | Exam |
| `PA` | Practical |
| (empty) | Not specified |

---

## Implementation Logic

### Step 1: Update Data Extraction
File: `src/content/content.js`

```javascript
function extractCourseDetails(courseEl) {
    // ... existing code ...
    
    const crnGrid = courseEl.querySelector(':scope > .studentCrnGrid');
    if (crnGrid) {
        const cells = Array.from(crnGrid.querySelectorAll('.courseGridDiv'));
        if (cells.length >= 3) {
            courseDetails.crn = cells[0]?.innerText?.trim() || '';
            courseDetails.mark = cells[1]?.innerText?.trim() || '';
            // Current: cells[2] = grade
            // New: cells[2] = course type (e.g., "CC", "OE")
            courseDetails.grade = cells[2]?.innerText?.trim() || '';
            courseDetails.course_type = cells[2]?.innerText?.trim() || ''; // NEW
        }
        // If more than 3 cells, there might be additional data
        if (cells.length > 3) {
            courseDetails.grade = cells[3]?.innerText?.trim() || '';
        }
    }
    
    return courseDetails;
}
```

### Step 2: Update Excel Schema
File: `src/excel/worksheet.js` or `src/excel/schemas.js`

```javascript
// Add course_type to column labels
function getCourseColLabels(assessments, includeCourseType = true) {
    const labels = [];
    if (includeCourseType) {
        labels.push('Type');  // NEW - Course Type column
    }
    labels.push('Total');
    if (assessments && assessments.length > 0) {
        labels.push(...assessments.map(a => a.assessment_code));
    }
    return labels;
}
```

### Step 3: Update Data Row Building
File: `src/excel/worksheet.js`

```javascript
// In buildDataRows function
colLabels.forEach((lbl, k) => {
    if (k === 0) {
        // Course Type column
        const courseType = course?.course_type ?? '';
        row[cc] = c(courseType, dataStyle(bg, true));
    } else if (k === 1) {
        // Total column (was k === 0)
        // ... existing logic
    }
    cc++;
});
```

---

## Logic Flow

```
extractCourseDetails(courseEl)
    │
    ▼
Find .studentCrnGrid within courseEl
    │
    ▼
Query all .courseGridDiv cells
    │
    ├── cells.length >= 3 ──► Extract course_type from cells[2]
    │
    └── cells.length < 3 ──► Try .noPabGrid fallback
    
Store in courseDetails.course_type
    │
    ▼
Excel export:
    │
    ▼
For each course in schema:
    │
    ├── Add "Type" column header
    │
    └── Add course_type value in data row
```

---

## Edge Cases

### EC-001: No studentCrnGrid
- **Scenario**: Course element doesn't have `.studentCrnGrid`
- **Handling**: Check for `.noPabGrid` fallback (lines 114-122 in content.js)

### EC-002: Course Grid Has Only 2 Cells
- **Scenario**: `< 3 courseGridDiv cells`
- **Handling**: Leave course_type as null/empty

### EC-003: Course Type Empty
- **Scenario**: cells[2] exists but is empty string
- **Handling**: Store as empty string, show empty cell in Excel

### EC-004: Multiple Course Types for Same Course Code
- **Scenario**: Student has same course in different terms (e.g., CS101 in Year 1 and Year 2)
- **Handling**: Each course row gets its own course_type value

### EC-005: Course Type Different Format
- **Scenario**: Value is not "CC" or "OE" (e.g., "G", "O", numeric)
- **Handling**: Export as-is, don't transform

### EC-006: No Courses in Stage
- **Scenario**: Stage exists but has no courses
- **Handling**: No Type column generated for that stage

---

## Acceptance Criteria

| ID | Criteria | Test Method |
|----|----------|-------------|
| AC-1 | course_type extracted from cells[2] | Console log extracted value |
| AC-2 | course_type stored in courseDetails object | Debug courseDetails |
| AC-3 | "Type" column appears after "Total" in Excel | Open exported file |
| AC-4 | Course type values match page data | Compare with source |
| AC-5 | Works when only 2 cells present | Edge case test |
| AC-6 | Works with no studentCrnGrid | Fallback test |
| AC-7 | Empty course_type handled gracefully | Export empty cell |

---

## Test Data Example

**Source HTML:**
```html
<div class="studentCrnGrid">
    <div class="courseGridDiv">CS1234</div>  <!-- CRN -->
    <div class="courseGridDiv">85</div>      <!-- Mark -->
    <div class="courseGridDiv">CC</div>      <!-- Course Type -->
</div>
```

**Expected Extraction:**
```javascript
{
    crn: "CS1234",
    mark: "85",
    course_type: "CC",  // NEW
    grade: ""          // May shift to cells[3] if exists
}
```

**Excel Output:**
| Code | Type | Total |
|------|------|-------|
| CS1234 | CC | 85 |

---

## Status

- [ ] Pending
- [ ] In Progress
- [ ] Done
- [ ] Cancelled

---

## Notes

- Cần xác định đúng vị trí courseGridDiv (thứ 3 trong grid)
- Các giá trị có thể: CC, OE, hoặc các giá trị khác tùy course type
- Kiểm tra null/empty handling