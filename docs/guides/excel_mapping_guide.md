# Hướng dẫn xây dựng file Excel từ JSON PAB
## Chrome Extension · JavaScript · Dữ liệu động

> Hướng dẫn này xử lý dữ liệu **hoàn toàn động** — số stage, số môn, tên môn, số assessment đều được suy ra từ JSON lúc runtime, không hardcode.

---

## Cấu trúc project (Chrome Extension)

```
pab-exporter/
├── manifest.json
├── popup.html
├── popup.js          ← logic chính + UI
├── exporter.js       ← build Excel
└── lib/
    └── xlsx.full.min.js   ← SheetJS (copy vào local)
```

### manifest.json

```json
{
    "manifest_version": 3,
    "name": "PAB Excel Exporter",
    "version": "1.0",
    "action": {
        "default_popup": "popup.html"
    },
    "permissions": ["downloads"]
}
```

> `permissions: ["downloads"]` cần thiết để trigger download file xlsx.

### popup.html

```html
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body { width: 300px; padding: 16px; font-family: Arial, sans-serif; }
        button { width: 100%; padding: 8px; margin-top: 8px; cursor: pointer; }
        #status { margin-top: 8px; font-size: 12px; color: #555; }
    </style>
</head>
<body>
    <h3>PAB Excel Exporter</h3>
    <input type="file" id="jsonFile" accept=".json">
    <button id="exportBtn">Export Excel</button>
    <div id="status"></div>

    <script src="lib/xlsx.full.min.js"></script>
    <script src="exporter.js"></script>
    <script src="popup.js"></script>
</body>
</html>
```

### popup.js

```js
document.getElementById('exportBtn').addEventListener('click', () => {
    const file = document.getElementById('jsonFile').files[0];
    const status = document.getElementById('status');

    if (!file) {
        status.textContent = '⚠️ Chưa chọn file JSON';
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            const fileName = buildFileName(data.pab_code, data.board_date);
            const wb = buildWorkbook(data);

            // Xuất file và trigger download
            const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'base64', cellStyles: true });
            const url   = 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,' + wbout;

            chrome.downloads.download({ url, filename: `${fileName}.xlsx` });
            status.textContent = `✅ Exported: ${fileName}.xlsx`;
        } catch (err) {
            status.textContent = '❌ Lỗi: ' + err.message;
        }
    };
    reader.readAsText(file);
});
```

---

## exporter.js — Logic chính

### 1. Đặt tên file

```js
// board_date từ JSON: "26/02/2026" (dd/mm/yyyy)
function buildFileName(pabCode, boardDate) {
    const [dd, mm, yyyy] = boardDate.split('/');
    return `pab_${pabCode}_${yyyy}${mm}${dd}`;
    // → "pab_X202500426_20260226"
}
```

---

### 2. Bước quan trọng nhất: Suy ra schema cột từ dữ liệu

Vì số stage, số môn, và tên môn **thay đổi theo từng file JSON**, cần scan toàn bộ dữ liệu trước để xây dựng schema cột. Đây là bước bắt buộc trước khi ghi bất kỳ dữ liệu nào.

```js
/**
 * Scan toàn bộ students để suy ra:
 * - maxStages: số stage tối đa của 1 sinh viên
 * - stageSchema[stageIdx]: { courses: [{ code, maxAssessments }] }
 *
 * Kết quả dùng để tính layout cột cho toàn bộ file.
 */
function buildSchema(students) {
    let maxStages = 0;

    // stageCoursesMap[stageIdx][courseCode] = max assessments count
    const stageCoursesMap = {};

    students.forEach(student => {
        // Cập nhật maxStages
        if (student.stages.length > maxStages) {
            maxStages = student.stages.length;
        }

        student.stages.forEach((stage, stageIdx) => {
            if (!stageCoursesMap[stageIdx]) {
                stageCoursesMap[stageIdx] = {};
            }

            stage.courses.forEach(course => {
                const prev = stageCoursesMap[stageIdx][course.code] ?? 0;
                const curr = course.assessments?.length ?? 0;
                stageCoursesMap[stageIdx][course.code] = Math.max(prev, curr);
            });
        });
    });

    // Chuyển thành array có thứ tự ổn định (sort theo tên môn)
    const stageSchema = [];
    for (let i = 0; i < maxStages; i++) {
        const courseMap = stageCoursesMap[i] ?? {};
        const courses = Object.entries(courseMap)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([code, maxAssessments]) => ({ code, maxAssessments }));
        stageSchema.push({ courses });
    }

    return { maxStages, stageSchema };
}
```

**Ví dụ kết quả với `X202500426`:**
```js
{
    maxStages: 3,
    stageSchema: [
        { courses: [
            { code: 'COMP 1640', maxAssessments: 1 },
            { code: 'COMP 1649', maxAssessments: 1 },
            { code: 'COMP 1682', maxAssessments: 2 },  // → 3 cột: Total, A1, A2
            { code: 'COMP 1786', maxAssessments: 2 },
            { code: 'COMP 1787', maxAssessments: 1 },
        ]},
        { courses: [
            { code: 'COMP 1640', maxAssessments: 0 },  // → 1 cột: Total
            ...
        ]},
        { courses: [
            { code: 'COMP 1640', maxAssessments: 0 },
            { code: 'COMP 1787', maxAssessments: 0 },
        ]},
    ]
}
```

---

### 3. Tính layout cột từ schema

Sau khi có schema, tính số cột và vị trí bắt đầu của từng stage:

```js
const STUDENT_FIELDS = ['name', 'student_id', 'programme', 'stage_info', 'outcome', 'classification'];
const STUDENT_LABELS = ['Name', 'Student ID', 'Programme', 'Stage Info', 'Outcome', 'Classification'];

/**
 * Với mỗi course trong schema, xác định số cột cần tạo:
 * - maxAssessments <= 1 → 1 cột: ['Total']
 * - maxAssessments = 2  → 3 cột: ['Total', 'A1', 'A2']
 * - maxAssessments = N  → N+1 cột: ['Total', 'A1', ..., 'AN']
 */
function getCourseColLabels(maxAssessments) {
    if (maxAssessments <= 1) return ['Total'];
    return ['Total', ...Array.from({ length: maxAssessments }, (_, i) => `A${i + 1}`)];
}

/**
 * Tổng số cột của 1 stage block:
 * 4 cột meta (Stage#, Credits, ASG, DASG) + tổng cột tất cả courses
 */
function stageBlockWidth(stageSchema, includeCourses) {
    if (!includeCourses) return 4;
    return 4 + stageSchema.courses.reduce((sum, { maxAssessments }) => {
        return sum + getCourseColLabels(maxAssessments).length;
    }, 0);
}

/**
 * Tính vị trí cột bắt đầu (0-indexed) của từng stage
 */
function calcStageStartCols(schema, includeCourses) {
    const startCols = [];
    let cursor = STUDENT_FIELDS.length; // bắt đầu sau các cột student

    schema.stageSchema.forEach(stageSch => {
        startCols.push(cursor);
        cursor += stageBlockWidth(stageSch, includeCourses);
    });

    return startCols; // VD: [6, 19, 28] cho Sheet 2/3 của X202500426
}
```

---

### 4. Style helpers

```js
const STAGE_COLORS  = ['2E75B6', '1F6B4E', '7B3F9E', 'C55A11', '4BACC6'];
const COURSE_COLORS = ['4472C4', '70AD47', 'ED7D31', 'FFC000', 'FF0000',
                       '7030A0', '00B0F0', 'FF66CC', '92D050', 'FF0066'];

function mkBorder() {
    const s = { style: 'thin', color: { rgb: 'CCCCCC' } };
    return { top: s, bottom: s, left: s, right: s };
}

function headerStyle(bgHex, fontSize = 10) {
    return {
        fill:      { fgColor: { rgb: bgHex } },
        font:      { name: 'Arial', sz: fontSize, bold: true, color: { rgb: 'FFFFFF' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border:    mkBorder(),
    };
}

function dataStyle(bgHex, center = false) {
    return {
        fill:      { fgColor: { rgb: bgHex } },
        font:      { name: 'Arial', sz: 9 },
        alignment: { horizontal: center ? 'center' : 'left', vertical: 'center' },
        border:    mkBorder(),
    };
}

function yellowStyle() {
    return {
        fill:      { fgColor: { rgb: 'FFD700' } },
        font:      { name: 'Arial', sz: 9 },
        alignment: { horizontal: 'center', vertical: 'center' },
        border:    mkBorder(),
    };
}

function emptyBorderStyle() {
    return {
        font:      { name: 'Arial', sz: 9 },
        alignment: { horizontal: 'left', vertical: 'center' },
        border:    mkBorder(),
    };
}

function isNumeric(val) {
    if (val === null || val === undefined || val === '') return false;
    return !isNaN(parseFloat(String(val)));
}

// Tạo cell object cho SheetJS
function c(value, style) {
    return { v: value, s: style };
}
```

---

### 5. Build header rows (2 rows)

```js
function buildHeaders(schema, stageStartCols, includeCourses) {
    const totalCols = stageStartCols[stageStartCols.length - 1]
        + stageBlockWidth(schema.stageSchema[schema.stageSchema.length - 1], includeCourses);

    // Khởi tạo 2 rows rỗng
    const row0 = Array(totalCols).fill(null).map(() => c('', {}));
    const row1 = Array(totalCols).fill(null).map(() => c('', {}));

    // ── Student group ────────────────────────────────────────────────────
    // row0: merge về sau trong !merges, chỉ cần gán value cho cell đầu
    row0[0] = c('STUDENT INFORMATION', headerStyle('1F3864'));
    for (let j = 1; j < STUDENT_LABELS.length; j++) {
        row0[j] = c('', headerStyle('1F3864')); // sẽ bị merge, nhưng cần style
    }
    STUDENT_LABELS.forEach((lbl, j) => {
        row1[j] = c(lbl, headerStyle('2E75B6', 9));
    });

    // ── Stage groups ─────────────────────────────────────────────────────
    schema.stageSchema.forEach((stageSch, i) => {
        const sc     = stageStartCols[i];
        const w      = stageBlockWidth(stageSch, includeCourses);
        const sColor = STAGE_COLORS[i % STAGE_COLORS.length];

        // row0: stage group header
        for (let k = 0; k < w; k++) row0[sc + k] = c('', headerStyle(sColor));
        row0[sc] = c(`STAGE ${i + 1}`, headerStyle(sColor));

        // row1: meta sub-headers
        ['Stage #', 'Credits', 'ASG', 'DASG'].forEach((lbl, k) => {
            row1[sc + k] = c(lbl, headerStyle(sColor, 9));
        });

        if (!includeCourses) return;

        // row1: course sub-headers
        let cc = sc + 4;
        stageSch.courses.forEach(({ code, maxAssessments }, ci) => {
            const cColor = COURSE_COLORS[ci % COURSE_COLORS.length];
            getCourseColLabels(maxAssessments).forEach(lbl => {
                row1[cc] = c(`${code}\n${lbl}`, headerStyle(cColor, 9));
                cc++;
            });
        });
    });

    return [row0, row1];
}
```

---

### 6. Build data rows

```js
function buildDataRows(students, schema, stageStartCols, includeCourses) {
    return students.map((student, rowIdx) => {
        const bg  = rowIdx % 2 === 0 ? 'FFFFFF' : 'F5F7FA';
        const totalCols = stageStartCols[stageStartCols.length - 1]
            + stageBlockWidth(schema.stageSchema[schema.stageSchema.length - 1], includeCourses);
        const row = Array(totalCols).fill(null).map(() => c('', dataStyle(bg)));

        // ── Student fields ───────────────────────────────────────────────
        STUDENT_FIELDS.forEach((field, j) => {
            const val = student[field] ?? '';
            if (field === 'classification' && !val) {
                row[j] = c('', emptyBorderStyle()); // không tô màu nền
            } else {
                row[j] = c(val, dataStyle(bg));
            }
        });

        // ── Stage blocks ─────────────────────────────────────────────────
        schema.stageSchema.forEach((stageSch, i) => {
            const sc    = stageStartCols[i];
            const stage = student.stages[i]; // undefined nếu SV không có stage này

            if (!stage) return; // để trống — đã fill bằng dataStyle(bg) ở trên

            // Meta
            [stage.stage_number, stage.stage_credits, stage.asg, stage.dasg ?? '']
                .forEach((v, k) => {
                    row[sc + k] = c(v ?? '', dataStyle(bg, true));
                });

            if (!includeCourses) return;

            // Courses
            const courseMap = Object.fromEntries(
                (stage.courses ?? []).map(course => [course.code, course])
            );

            let cc = sc + 4;
            stageSch.courses.forEach(({ code, maxAssessments }) => {
                const course      = courseMap[code];
                const totalVal    = course?.mark ?? '';
                const assessments = course?.assessments ?? [];
                const colLabels   = getCourseColLabels(maxAssessments);

                colLabels.forEach((lbl, k) => {
                    if (k === 0) {
                        // Cột Total: tô vàng nếu có text không phải số
                        if (totalVal && !isNumeric(totalVal)) {
                            row[cc] = c('', yellowStyle());
                        } else {
                            row[cc] = c(isNumeric(totalVal) ? totalVal : '', dataStyle(bg, true));
                        }
                    } else {
                        // Cột A1, A2, ...
                        const aVal = assessments[k - 1]?.mark ?? '';
                        row[cc] = c(isNumeric(aVal) ? aVal : '', dataStyle(bg, true));
                    }
                    cc++;
                });
            });
        });

        return row;
    });
}
```

---

### 7. Chuyển AOA thành worksheet (SheetJS)

```js
function buildWorksheet(allRows, schema, stageStartCols, includeCourses) {
    // Tách value và style
    const values = allRows.map(row => row.map(cell => cell?.v ?? ''));
    const ws     = XLSX.utils.aoa_to_sheet(values);

    // Gán style từng cell
    allRows.forEach((row, r) => {
        row.forEach((cell, col) => {
            if (!cell?.s) return;
            const addr    = XLSX.utils.encode_cell({ r, c: col });
            ws[addr]      = ws[addr] ?? {};
            ws[addr].s    = cell.s;
        });
    });

    // ── Merge cells (row 0) ──────────────────────────────────────────────
    const merges = [
        // Student group
        { s: { r: 0, c: 0 }, e: { r: 0, c: STUDENT_LABELS.length - 1 } }
    ];
    schema.stageSchema.forEach((stageSch, i) => {
        const sc = stageStartCols[i];
        const w  = stageBlockWidth(stageSch, includeCourses);
        merges.push({ s: { r: 0, c: sc }, e: { r: 0, c: sc + w - 1 } });
    });
    ws['!merges'] = merges;

    // ── Freeze panes: cố định cột A, B + 2 hàng header ──────────────────
    ws['!freeze'] = { xSplit: 2, ySplit: 2 };

    // ── Column widths ────────────────────────────────────────────────────
    const colWidths = [
        { wch: 28 }, // Name
        { wch: 14 }, // Student ID
        { wch: 32 }, // Programme
        { wch: 22 }, // Stage Info
        { wch: 28 }, // Outcome
        { wch: 18 }, // Classification
    ];
    schema.stageSchema.forEach(stageSch => {
        colWidths.push({ wch: 8 }, { wch: 14 }, { wch: 8 }, { wch: 8 }); // meta
        if (includeCourses) {
            stageSch.courses.forEach(({ maxAssessments }) => {
                getCourseColLabels(maxAssessments).forEach(() => {
                    colWidths.push({ wch: 10 });
                });
            });
        }
    });
    ws['!cols'] = colWidths;

    // ── Row heights ──────────────────────────────────────────────────────
    ws['!rows'] = [
        { hpt: 22 },                           // group header
        { hpt: includeCourses ? 40 : 22 },     // field header
    ];

    return ws;
}
```

---

### 8. Hàm tổng hợp buildWorkbook

```js
function buildWorkbook(data) {
    const students = data.students;

    // Bước 1: Suy ra schema động từ dữ liệu
    const schema = buildSchema(students);

    // Bước 2: Tính vị trí cột cho Sheet 2/3 (có courses)
    const stageStartColsFull  = calcStageStartCols(schema, true);

    // Bước 3: Tính vị trí cột cho Sheet 1 (chỉ meta)
    const stageStartColsMeta  = calcStageStartCols(schema, false);

    const wb = XLSX.utils.book_new();

    // Sheet 1: Student & Stages (không có cột điểm)
    const rows1 = [
        ...buildHeaders(schema, stageStartColsMeta, false),
        ...buildDataRows(students, schema, stageStartColsMeta, false),
    ];
    XLSX.utils.book_append_sheet(wb, buildWorksheet(rows1, schema, stageStartColsMeta, false), 'Student & Stages');

    // Sheet 2: Student & Courses
    const rows2 = [
        ...buildHeaders(schema, stageStartColsFull, true),
        ...buildDataRows(students, schema, stageStartColsFull, true),
    ];
    XLSX.utils.book_append_sheet(wb, buildWorksheet(rows2, schema, stageStartColsFull, true), 'Student & Courses');

    // Sheet 3: Combined (y chang Sheet 2)
    const rows3 = [
        ...buildHeaders(schema, stageStartColsFull, true),
        ...buildDataRows(students, schema, stageStartColsFull, true),
    ];
    XLSX.utils.book_append_sheet(wb, buildWorksheet(rows3, schema, stageStartColsFull, true), 'Combined');

    return wb;
}
```

---

## Luồng xử lý tổng quan

```
JSON file
    │
    ▼
buildSchema(students)
    │  Scan toàn bộ students
    │  → maxStages
    │  → stageSchema[i].courses[{ code, maxAssessments }]
    │
    ▼
calcStageStartCols(schema, includeCourses)
    │  Tính vị trí cột bắt đầu của từng stage (0-indexed)
    │  → stageStartCols = [6, 19, 28, ...]  (thay đổi theo dữ liệu)
    │
    ├── buildHeaders(...)   → 2 rows header với merge + style
    │
    └── buildDataRows(...)  → N rows dữ liệu
            │
            ├── Student fields (A–F): name, id, programme, stage_info, outcome, classification
            │       └── classification null → không tô màu nền
            │
            └── Stage blocks (G→...):
                    ├── Meta: Stage#, Credits, ASG, DASG
                    └── Courses (nếu includeCourses):
                            ├── Total: tô vàng nếu không phải số
                            └── A1, A2, ...: assessment marks
    │
    ▼
buildWorksheet(allRows, ...)
    │  aoa_to_sheet → gán style → merge → freeze → col widths
    │
    ▼
XLSX.write → base64 → chrome.downloads.download
```

---

## Lưu ý khi dùng SheetJS trong Chrome Extension

| Vấn đề | Giải pháp |
|---|---|
| **Style không hoạt động với bản free** | Dùng `xlsx-js-style` thay cho `xlsx` — API tương tự, hỗ trợ `cellStyles` miễn phí. Tải `xlsx.full.min.js` từ repo `xlsx-js-style` |
| **CSP (Content Security Policy)** | Manifest V3 không cho phép `eval` — dùng file JS local, không dùng CDN |
| **Download file** | Dùng `chrome.downloads.download({ url: dataUrl, filename })` với permission `"downloads"` |
| **Đọc file JSON** | Dùng `FileReader` trong popup, không cần permission đặc biệt |
| **SheetJS `!freeze`** | Một số version dùng `ws['!freeze']`, số khác dùng `ws['!sheetView']` — test cụ thể theo version đang dùng |