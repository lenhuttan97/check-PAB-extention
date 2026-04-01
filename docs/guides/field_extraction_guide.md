# Hướng dẫn trích xuất dữ liệu từ HTML PAB

> Tài liệu xây dựng từ 2 file thực tế:
> - `index.html` → PAB `X202500426`, 74 sinh viên
> - `index-2.html` → PAB `X202500440`, 47 sinh viên

---

## Cấu trúc HTML tổng thể

```
<body>
  <header>
    <div id="pabHeader">              ← Thông tin PAB
  <main>
    <div class="studentSeparator">    ← 1 block = 1 sinh viên (lặp lại N lần)
      <div class="table">             ← table[0]: thông tin cá nhân SV
      <div class="table">             ← table[1]: stage đầu tiên
      <div class="table">             ← table[2]: stage thứ hai (nếu có)
      ...
```

---

## 1. PAB Header

**HTML selector:** `<div class="fixedSearchDiv" id="pabHeader">` → `<div class="cohortDetailsGrid">`

```html
<div class="cohortDetailsGrid">
  <div>
    <label title="Cohort">X202500426</label>
  </div>
  <div>
    <label title="Cohort description">S UG CAM FYE FPT HCMC</label>
  </div>
  <div>
    <label aria-label="board date">Board Date</label>
    <div>26/02/2026</div>        ← sibling div ngay sau label
  </div>
</div>
```

| JSON field | Selector HTML | Ghi chú |
|---|---|---|
| `pab_code` | `<label title="Cohort">` | `.text` |
| `cohort_description` | `<label title="Cohort description">` | `.text` |
| `board_date` | `<label aria-label="board date">` → `.find_next_sibling('div')` | `.text` |

**JSON output:**
```json
{
  "pab_code": "X202500426",
  "cohort_description": "S UG CAM FYE FPT HCMC",
  "board_date": "26/02/2026",
  "total_students": 74,
  "students": [...]
}
```

---

## 2. Thông tin cá nhân sinh viên

**HTML selector:** `<div class="studentContainer">` — nằm trong `table[0]`

```html
<div class="studentContainer">
  <div aria-label="student name and id" class="studentNameId">
    Khang, Le Nguyen [001391649]
  </div>
  <div aria-label="programme of study" class="programmeStudy">
    P13861 BSc H COMP (FYE) (FPT,HCMC)
  </div>
  <div aria-label="stage; entry year and cohort; mode; registration status; and holds"
       class="minorStudentInfo">
    S1 / 202300 EPJAN / FT / EL
  </div>
</div>
```

| JSON field | Selector HTML | Xử lý |
|---|---|---|
| `name` | `aria-label="student name and id"` | Regex `(.*?)\s*\[(\d+)\]` → group 1 |
| `student_id` | `aria-label="student name and id"` | Regex `(.*?)\s*\[(\d+)\]` → group 2 |
| `programme` | `aria-label="programme of study"` | `.text` thẳng |
| `stage_info` | `aria-label="stage; entry year and cohort; ..."` | `.text` thẳng — chứa Stage / Entry Year / Mode / Reg Status |

---

## 3. Outcome và Classification

**HTML selector:** `<div class="outcomeClassifEndorseProfbody">` — nằm trong `<div class="studentBottomContainer">`

### Trường hợp có đủ cả 2:
```html
<div class="outcomeClassifEndorseProfbody">
  <div>C: Complete</div>
  <div>01: First</div>
  <div></div>
</div>
```

### Trường hợp chỉ có outcome (không có classification):
```html
<div class="outcomeClassifEndorseProfbody">
  <div>IP: Interim Pass - Cont' w Studies</div>
  <div></div>
  <div></div>
</div>
```

**Cách phân biệt:** Duyệt tất cả `<div>` con có text → kiểm tra ký tự đầu tiên:
- Bắt đầu bằng **chữ cái** → `outcome`
- Bắt đầu bằng **chữ số** → `classification`

| JSON field | Giá trị thực tế |
|---|---|
| `outcome` | `"C: Complete"`, `"IP: Interim Pass - Cont' w Studies"`, `"RP: Reassessment Pending"`, `"Awarded on rounding"` |
| `classification` | `"01: First"`, `"02: Upper Second"`, `"03: Lower Second"`, `"05: Third"`, hoặc `null` |

**JSON output:**
```json
{
  "name": "Khang, Le Nguyen",
  "student_id": "001391649",
  "programme": "P13861 BSc H COMP (FYE) (FPT,HCMC)",
  "stage_info": "S1 / 202300 EPJAN / FT / EL",
  "outcome": "C: Complete",
  "classification": "01: First",
  "stages": [...]
}
```

---

## 4. Stages

Mỗi `studentSeparator` chứa nhiều `<div class="table">`:
- `table[0]` — **không có** `<div aria-label="stage">` → chứa thông tin cá nhân → **bỏ qua**
- `table[1..n]` — **có** `<div aria-label="stage">` → mỗi cái là **1 stage**

```html
<div class="table">                              ← 1 stage
  <div aria-label="stage" class="studentStage">
    <div class="stageNum">1</div>
  </div>
  <div aria-label="courses details" class="studentCourseGrades">
    <!-- courses -->
  </div>
  <div class="studentAsg" aria-label="stage credit hours and asg">
    <!-- credits + ASG + DASG -->
  </div>
</div>
```

**Phân bố stages thực tế:**

| File | 1 stage | 2 stages | 3 stages | 4 stages |
|---|---|---|---|---|
| `index.html` | 40 SV | 16 SV | 18 SV | — |
| `index-2.html` | 2 SV | 43 SV | 1 SV | 1 SV |

> Sinh viên có nhiều stage = có các đợt học lại / resit nằm ở stage block riêng biệt.

| JSON field | Selector HTML | Ghi chú |
|---|---|---|
| `stage_number` | `<div class="stageNum">` | `.text` — trong cả 2 file luôn là `"1"` |

---

### 4.1 Stage Credits, ASG và DASG

`stage_credits`, `asg`, `dasg` thuộc về **từng stage**, không phải student-level. Mỗi `<div class="table">` stage có `<div class="studentAsg">` riêng.

### Trường hợp có DASG:
```html
<div class="studentAsg" aria-label="stage credit hours and asg">
  <div>
    <div aria-label="credit hours">120 credits</div>
    <div aria-label="discounted ASG"><strong>DASG</strong> 82.98</div>
    <div aria-label="normal ASG"><strong>ASG</strong> 80.88</div>
    <div>Complete</div>
    <div>First</div>
  </div>
</div>
```

### Trường hợp không có DASG:
```html
<div class="studentAsg" aria-label="stage credit hours and asg">
  <div>
    <div aria-label="credit hours">120 credits</div>
    <div aria-label="normal ASG"><strong>ASG</strong> 80.5</div>
  </div>
</div>
```

| JSON field | Selector HTML | Xử lý | Ghi chú |
|---|---|---|---|
| `stage_credits` | `aria-label="credit hours"` | `.text` | Luôn có |
| `asg` | `aria-label="normal ASG"` | Strip prefix `"ASG "` | Luôn có |
| `dasg` | `aria-label="discounted ASG"` | Strip prefix `"DASG "` | `null` nếu không có module bị discounted |

**JSON output (1 stage):**
```json
{
  "stage_number": "1",
  "stage_credits": "120 credits",
  "asg": "80.88",
  "dasg": "82.98",
  "courses": [...]
}
```

**JSON output (multi-stage):**
```json
"stages": [
  {
    "stage_number": "1",
    "stage_credits": "120 credits",
    "asg": "69.25",
    "dasg": "73.33",
    "courses": [...]         ← stage chính
  },
  {
    "stage_number": "1",
    "stage_credits": "60 credits",
    "asg": "69.25",
    "dasg": null,
    "courses": [...]         ← resit block
  }
]
```

---

## 5. Courses

Mỗi course là `<div aria-label="course information" class="courseDetails">`.

```html
<div aria-label="course information" class="courseDetails" title="">
  <div class="subjCrseTerm">
    <div aria-label="subj code and course number">COMP 1682</div>
    <div aria-label="term code">202500</div>
  </div>
  <div class="levlCreditHrsPtrm">
    <div aria-label="level">Level 6</div>
    <div aria-label="credit hours">60 credits</div>
    <div aria-label="part of term">H</div>
    <div>
      <div class="courseIndicators">
        <!-- SVG nếu bị discounted -->
      </div>
    </div>
  </div>
  <div class="studentCrnGrid">
    <div class="courseGridDiv">11996</div>   ← crn
    <div class="courseGridDiv">85</div>      ← mark
    <div class="courseGridDiv">CC</div>      ← grade
  </div>
  <div class="currentStageAssessmentGridDiv">
    <!-- assessments -->
  </div>
</div>
```

| JSON field | Selector HTML | Ghi chú |
|---|---|---|
| `code` | `aria-label="subj code and course number"` | VD: `"COMP 1682"` |
| `term` | `aria-label="term code"` | VD: `"202500"` |
| `level` | `aria-label="level"` | VD: `"Level 6"` |
| `credits` | `aria-label="credit hours"` | VD: `"60 credits"` |
| `part_of_term` | `aria-label="part of term"` | VD: `"H"`, `"A"`, `"B"`, `"N"` |
| `grades_not_rolled` | `class="gradesNotRolled"` có trên `courseDetails` | `true` / `false` |
| `discounted` | `<div class="courseIndicators">` → `<title>` trong SVG con | `null`, `"Module has been discounted"`, hoặc `"Module has been partially discounted"` |
| `crn` | `<div class="studentCrnGrid">` đầu tiên trực tiếp → cell[0] | Dùng `recursive=False` |
| `mark` | `<div class="studentCrnGrid">` đầu tiên → cell[1] | `""` nếu chưa có điểm |
| `grade` | `<div class="studentCrnGrid">` đầu tiên → cell[2] | `"CC"`, `"F1"`, `"F2"`, `""` |

> **Lưu ý:** Lấy `studentCrnGrid` **đầu tiên** nằm **trực tiếp** trong `courseDetails` (dùng `recursive=False`), không phải cái nằm bên trong `currentStageAssessmentGridDiv`.

---

## 6. Assessments

Nằm trong `<div class="currentStageAssessmentGridDiv">` → `<div class="studentCrnGrid">`.

**Đặc điểm quan trọng:** Tất cả assessments của 1 course nằm **flat trong 1 `studentCrnGrid` duy nhất** — không có wrapper riêng cho từng assessment. Phải **chunk theo 5 cells** để tách.

```html
<div class="currentStageAssessmentGridDiv">
  <div class="studentCrnGrid">
    <!-- Assessment 1: 5 cells liên tiếp -->
    <div class="courseGridDiv">A01 / J</div>
    <div class="courseGridDiv">85</div>
    <div aria-label="gchg code" class="courseGridDiv">OE</div>
    <div class="courseGridDiv"></div>
    <div class="courseGridDiv"></div>
    <!-- Assessment 2: 5 cells liên tiếp -->
    <div class="courseGridDiv">A99 / J</div>
    <div class="courseGridDiv">85</div>
    <div aria-label="gchg code" class="courseGridDiv">OE</div>
    <div class="courseGridDiv"></div>
    <div class="courseGridDiv"></div>
  </div>
</div>
```

**Logic chunk:**
```python
cells = [d.text.strip() for d in assess_grid.find_all('div', class_='courseGridDiv', recursive=False)]
for i in range(0, len(cells), 5):
    chunk = cells[i:i+5]
    if '/' in (chunk[0] or ''):    # nhận diện assessment_code bằng dấu "/"
        assessment = {
            'assessment_code': chunk[0],   # VD: "A01 / J"
            'mark':            chunk[1],
            'gchg':            chunk[2],
            'grade':           chunk[3],
            'decision':        chunk[4],
        }
```

| JSON field | Vị trí | Giá trị thực tế |
|---|---|---|
| `assessment_code` | cell[0] | Luôn có dạng `"Axxx / Y"` — VD: `"A01 / J"`, `"A99 / C"` |
| `mark` | cell[1] | Số điểm hoặc `""` |
| `gchg` | cell[2] | `OE`, `CR`, `BF`, `MS`, `F1`, `F2`, `R1`, `R2` |
| `grade` | cell[3] | `""`, `"F1"`, `"F2"` |
| `decision` | cell[4] | `""` hoặc `"FAILRES"` |

---

## 7. Cấu trúc JSON đầy đủ

### Sinh viên 1 stage, đủ thông tin:
```json
{
  "name": "Khang, Le Nguyen",
  "student_id": "001391649",
  "programme": "P13861 BSc H COMP (FYE) (FPT,HCMC)",
  "stage_info": "S1 / 202300 EPJAN / FT / EL",
  "outcome": "C: Complete",
  "classification": "01: First",
  "stages": [
    {
      "stage_number": "1",
      "stage_credits": "120 credits",
      "asg": "80.88",
      "dasg": "82.98",
      "courses": [
        {
          "code": "COMP 1682",
          "term": "202500",
          "level": "Level 6",
          "credits": "60 credits",
          "part_of_term": "H",
          "grades_not_rolled": false,
          "discounted": null,
          "crn": "11996",
          "mark": "85",
          "grade": "CC",
          "assessments": [
            {
              "assessment_code": "A01 / J",
              "mark": "85",
              "gchg": "OE",
              "grade": "",
              "decision": ""
            },
            {
              "assessment_code": "A99 / J",
              "mark": "85",
              "gchg": "OE",
              "grade": "",
              "decision": ""
            }
          ]
        }
      ]
    }
  ]
}
```

### Sinh viên 2 stages (có resit):
```json
{
  "name": "Hiep, Duong Van",
  "student_id": "001392702",
  "outcome": "C: Complete",
  "classification": "01: First",
  "stages": [
    {
      "stage_number": "1",
      "stage_credits": "120 credits",
      "asg": "69.25",
      "dasg": "73.33",
      "courses": [ "... 5 courses ..." ]
    },
    {
      "stage_number": "1",
      "stage_credits": "60 credits",
      "asg": "69.25",
      "dasg": null,
      "courses": [ "... 1 course resit ..." ]
    }
  ]
}
```

### Sinh viên chưa có classification:
```json
{
  "name": "Giang, Che Dinh Lam",
  "student_id": "001495754",
  "outcome": "IP: Interim Pass - Cont' w Studies",
  "classification": null,
  "stages": [...]
}
```

---

## 8. Các trường hợp đặc biệt

| Trường hợp | Mô tả |
|---|---|
| `classification = null` | SV có outcome `IP` hoặc `RP` thường không có xếp loại |
| `dasg = null` | SV không có module bị discounted — `index-2.html` không có SV nào có DASG |
| `grades_not_rolled = true` | Điểm chưa được roll — `mark` và `grade` ở course-level sẽ là `""` |
| `discounted` có 3 giá trị | `null`, `"Module has been discounted"`, `"Module has been partially discounted"` |
| `stage_number` luôn là `"1"` | Cả 2 file đều như vậy — dùng **index thứ tự** để phân biệt stage chính / resit |
| Assessments flat trong 1 div | Phải chunk 5 cells mới ra 1 assessment — không có wrapper riêng |
| `crn`, `mark`, `grade` có thể `null` | Một số course trong resit block không có `studentCrnGrid` |