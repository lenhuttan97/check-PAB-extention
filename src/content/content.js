(function() {
'use strict';
console.log('[PAB Extension] Content script loaded');

// Debug: check if page has PAB data
const checkPage = setInterval(() => {
    const separators = document.querySelectorAll('.studentSeparator');
    const pabHeader = document.querySelector('[title="Cohort"]');
    console.log('[PAB Extension] Page check - Headers:', !!pabHeader, ', Students:', separators.length);
    if (pabHeader || separators.length > 0) {
        clearInterval(checkPage);
        console.log('[PAB Extension] PAB page detected!');
    }
}, 2000);

let currentTabId = null;
const NAME_ID_REGEX = /(.*?)\s*\[(\d+)\]/;

function extractPABHeader() {
    const pabCode = document.querySelector('[title="Cohort"]')?.innerText?.trim() || '';
    const cohortDesc = document.querySelector('[title="Cohort description"]')?.innerText?.trim() || '';
    const boardDateLabel = document.querySelector('[aria-label="board date"]');
    const boardDate = boardDateLabel?.nextElementSibling?.innerText?.trim() || '';

    return { pab_code: pabCode, cohort_description: cohortDesc, board_date: boardDate };
}

function extractStudentInfo(separator) {
    const studentContainer = separator.querySelector('.studentContainer');
    const nameIdEl = studentContainer?.querySelector('[aria-label="student name and id"]');
    const nameIdText = nameIdEl?.innerText || '';
    const nameIdMatch = nameIdText.match(NAME_ID_REGEX);
    const name = nameIdMatch?.[1]?.trim() || '';
    const studentId = nameIdMatch?.[2] || '';

    const studentDetails = separator.querySelector('.studentDetails');
    const programme = studentDetails?.querySelector('[aria-label="programme of study"]')?.innerText?.trim() || '';
    const stageInfo = studentDetails?.querySelector('[aria-label="stage; entry year and cohort; mode; registration status; and holds"]')?.innerText?.trim() || '';

    return { name, student_id: studentId, programme, stage_info: stageInfo };
}

function extractOutcomeClassification(outcomeDiv) {
    if (!outcomeDiv) return { outcome: null, classification: null };

    const divs = Array.from(outcomeDiv.querySelectorAll(':scope > div'));
    let outcome = '', classification = '';

    divs.forEach(div => {
        const text = div.innerText?.trim() || '';
        if (!text) return;
        if (/^[A-Z]/.test(text)) outcome = text;
        else if (/^\d/.test(text)) classification = text;
    });

    if (classification === outcome) classification = '';

    return { outcome: outcome || null, classification: classification || null };
}

function extractStageInfo(studentAsg) {
    if (!studentAsg) return { stage_credits: null, asg: null, dasg: null };

    const creditsEl = studentAsg.querySelector('[aria-label="credit hours"]');
    const credits = creditsEl?.innerText?.trim() || '';

    const asgEl = studentAsg.querySelector('[aria-label="normal ASG"]');
    const asgText = asgEl?.innerText?.trim() || '';
    const asg = asgText.replace(/^ASG\s*/i, '') || null;

    const dasgEl = studentAsg.querySelector('[aria-label="discounted ASG"]');
    const dasgText = dasgEl?.innerText?.trim() || '';
    const dasg = dasgText.replace(/^DASG\s*/i, '') || null;

    return { stage_credits: credits || null, asg, dasg };
}

function extractCourseDetails(courseEl) {
    const code = courseEl.querySelector('[aria-label="subj code and course number"]')?.innerText?.trim() || '';
    const term = courseEl.querySelector('[aria-label="term code"]')?.innerText?.trim() || '';
    const level = courseEl.querySelector('[aria-label="level"]')?.innerText?.trim() || '';
    const credits = courseEl.querySelector('[aria-label="credit hours"]')?.innerText?.trim() || '';
    const partOfTerm = courseEl.querySelector('[aria-label="part of term"]')?.innerText?.trim() || '';

    const gradesNotRolled = courseEl.classList.contains('gradesNotRolled');

    const discountedSvg = courseEl.querySelector('[aria-label="module discounted"]');
    const discountedTitle = discountedSvg?.querySelector('title')?.innerText?.trim() || null;
    const discounted = discountedTitle || null;

    const courseDetails = {
        code,
        term,
        level,
        credits,
        part_of_term: partOfTerm,
        grades_not_rolled: gradesNotRolled,
        discounted,
        crn: null,
        mark: null,
        grade: null,
        assessments: []
    };

    const crnGrid = courseEl.querySelector(':scope > .studentCrnGrid');
    if (crnGrid) {
        const cells = Array.from(crnGrid.querySelectorAll('.courseGridDiv'));
        if (cells.length >= 3) {
            courseDetails.crn = cells[0]?.innerText?.trim() || '';
            courseDetails.mark = cells[1]?.innerText?.trim() || '';
            courseDetails.grade = cells[2]?.innerText?.trim() || '';
        }
    } else {
        const noPabGrid = courseEl.querySelector(':scope > .noPabGrid');
        if (noPabGrid) {
            const cells = Array.from(noPabGrid.querySelectorAll('.courseGridDiv'));
            if (cells.length >= 3) {
                courseDetails.crn = cells[0]?.innerText?.trim() || '';
                courseDetails.mark = cells[1]?.innerText?.trim() || '';
                courseDetails.grade = cells[2]?.innerText?.trim() || '';
            }
        }
    }

    const assessmentGrid = courseEl.querySelector('.currentStageAssessmentGridDiv');
    if (assessmentGrid) {
        const assessmentCells = Array.from(assessmentGrid.querySelectorAll('.courseGridDiv'));

        for (let i = 0; i < assessmentCells.length; i += 1) {
            const codeCell = assessmentCells[i]?.innerText?.trim() || '';
            if (!codeCell.includes('/')) {
                continue;
            }      
            courseDetails.assessments.push({
                assessment_code: codeCell,
                mark: assessmentCells[i + 1]?.innerText?.trim() || '',
                gchg: assessmentCells[i + 2]?.innerText?.trim() || ''
            });
            i += 2;
        }
    } else {
        const studentAssessmentGrid = courseEl.querySelector('.studentAssessmentGridDiv');
        if (studentAssessmentGrid) {
            const studentAssessmentCells = Array.from(studentAssessmentGrid.querySelectorAll('.courseGridDiv'));

            for (let i = 0; i < studentAssessmentCells.length; i += 1) {
                const codeCell = studentAssessmentCells[i]?.innerText?.trim() || '';
                if (!codeCell.includes('/')) {
                    continue;
                }
                courseDetails.assessments.push({
                    assessment_code: codeCell,
                    mark: studentAssessmentCells[i + 1]?.innerText?.trim() || '',
                    gchg: studentAssessmentCells[i + 2]?.innerText?.trim() || ''
                });
                i += 2;
            }
        }
    }

    return courseDetails;
}

function extractAllData() {
    const header = extractPABHeader();

    const studentSeparators = document.querySelectorAll('.studentSeparator');
    const totalStudents = studentSeparators.length;

    const students = Array.from(studentSeparators).map(separator => {
        const studentInfo = extractStudentInfo(separator);

        const outcomeDiv = separator.querySelector('.outcomeClassifEndorseProfbody');
        const { outcome, classification } = extractOutcomeClassification(outcomeDiv);

        const tables = Array.from(separator.querySelectorAll('.table'));

        const stages = [];
        for (let i = 1; i < tables.length; i++) {
            const table = tables[i];
            const stageInfoEl = table.querySelector('[aria-label="stage"]');

            if (!stageInfoEl) continue;

            const stageNumEl = table.querySelector('.stageNum');
            const stageNumber = stageNumEl?.innerText?.trim() || '1';

            const studentAsg = table.querySelector('.studentAsg');
            const stageData = extractStageInfo(studentAsg);

            const courseContainer = table.querySelector('.courseDetailsContainer');
            const courseEls = courseContainer ? Array.from(courseContainer.querySelectorAll('[aria-label="course information"]')) : [];

            const courses = courseEls.map(extractCourseDetails);

            stages.push({
                stage_number: stageNumber,
                ...stageData,
                courses
            });
        }

        return {
            ...studentInfo,
            outcome,
            classification,
            stages
        };
    });

    return {
        ...header,
        total_students: totalStudents,
        students
    };
}

function buildFileName(pabCode, boardDate) {
    if (!boardDate || !boardDate.includes('/')) {
        return `pab_${pabCode}_${Date.now()}`;
    }
    const [dd, mm, yyyy] = boardDate.split('/');
    return `pab_${pabCode}_${yyyy}${mm}${dd}`;
}

function buildSchema(students) {
    let maxStages = 0;
    const stageCoursesMap = {};

    students.forEach(student => {
        if (student.stages.length > maxStages) {
            maxStages = student.stages.length;
        }

        student.stages.forEach((stage, stageIdx) => {
            if (!stageCoursesMap[stageIdx]) {
                stageCoursesMap[stageIdx] = {};
            }

            stage.courses.forEach(course => {
                if (!stageCoursesMap[stageIdx][course.code]) {
                    stageCoursesMap[stageIdx][course.code] = {
                        maxAssessments: 0,
                        assessments: []
                    };
                }

                const currAssessments = course.assessments || [];
                if (currAssessments.length > stageCoursesMap[stageIdx][course.code].maxAssessments) {
                    stageCoursesMap[stageIdx][course.code].maxAssessments = currAssessments.length;
                    stageCoursesMap[stageIdx][course.code].assessments = currAssessments;
                }
            });
        });
    });

    const stageSchema = [];
    for (let i = 0; i < maxStages; i++) {
        const courseMap = stageCoursesMap[i] ?? {};
        const courses = Object.entries(courseMap)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([code, data]) => ({
                code,
                maxAssessments: data.maxAssessments,
                assessments: data.assessments
            }));
        stageSchema.push({ courses });
    }

    return { maxStages, stageSchema };
}

const STUDENT_FIELDS = ['name', 'student_id', 'programme', 'stage_info', 'outcome', 'classification'];
const STUDENT_LABELS = ['Name', 'Student ID', 'Programme', 'Stage Info', 'Outcome', 'Classification'];

function getCourseColLabels(assessments) {
    if (!assessments || assessments.length === 0) return ['Total'];
    if (assessments.length === 1) return ['Total'];
    return ['Total', ...assessments.map(a => a.assessment_code)];
}

function stageBlockWidth(stageSchema, includeCourses, skipStageMeta) {
    if (!includeCourses) return 4;
    const courseWidth = stageSchema.courses.reduce((sum, course) => {
        return sum + getCourseColLabels(course.assessments).length;
    }, 0);
    return (skipStageMeta ? 0 : 4) + courseWidth;
}

function calcStageStartCols(schema, includeCourses, skipStageMeta) {
    const startCols = [];
    let cursor = STUDENT_FIELDS.length;

    schema.stageSchema.forEach(stageSch => {
        startCols.push(cursor);
        cursor += stageBlockWidth(stageSch, includeCourses, skipStageMeta);
    });

    return startCols;
}

const STAGE_COLORS = ['2E75B6', '1F6B4E', '7B3F9E', 'C55A11', '4BACC6'];
const COURSE_COLORS = ['4472C4', '70AD47', 'ED7D31', 'FFC000', 'FF0000', '7030A0', '00B0F0', 'FF66CC', '92D050', 'FF0066'];

function mkBorder() {
    const s = { style: 'thin', color: { rgb: 'CCCCCC' } };
    return { top: s, bottom: s, left: s, right: s };
}

function headerStyle(bgHex, fontSize = 10) {
    return {
        fill: { fgColor: { rgb: bgHex } },
        font: { name: 'Arial', sz: fontSize, bold: true, color: { rgb: 'FFFFFF' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border: mkBorder(),
    };
}

function dataStyle(bgHex, center = false) {
    return {
        fill: { fgColor: { rgb: bgHex } },
        font: { name: 'Arial', sz: 9 },
        alignment: { horizontal: center ? 'center' : 'left', vertical: 'center' },
        border: mkBorder(),
    };
}

function yellowStyle() {
    return {
        fill: { fgColor: { rgb: 'FFD700' } },
        font: { name: 'Arial', sz: 9 },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: mkBorder(),
    };
}

function emptyBorderStyle() {
    return {
        font: { name: 'Arial', sz: 9 },
        alignment: { horizontal: 'left', vertical: 'center' },
        border: mkBorder(),
    };
}

function isNumeric(val) {
    if (val === null || val === undefined || val === '') return false;
    return !isNaN(parseFloat(String(val)));
}

function c(value, style) {
    return { v: value, s: style };
}

function buildHeaders(schema, stageStartCols, includeCourses, skipStageMeta) {
    const totalCols = stageStartCols[stageStartCols.length - 1]
        + stageBlockWidth(schema.stageSchema[schema.stageSchema.length - 1], includeCourses, skipStageMeta);

    const row0 = Array(totalCols).fill(null).map(() => c('', {}));
    const row1 = Array(totalCols).fill(null).map(() => c('', {}));

    row0[0] = c('STUDENT INFORMATION', headerStyle('1F3864'));
    for (let j = 1; j < STUDENT_LABELS.length; j++) {
        row0[j] = c('', headerStyle('1F3864'));
    }
    STUDENT_LABELS.forEach((lbl, j) => {
        row1[j] = c(lbl, headerStyle('2E75B6', 9));
    });

    schema.stageSchema.forEach((stageSch, i) => {
        const sc = stageStartCols[i];
        const w = stageBlockWidth(stageSch, includeCourses, skipStageMeta);
        const sColor = STAGE_COLORS[i % STAGE_COLORS.length];

        for (let k = 0; k < w; k++) row0[sc + k] = c('', headerStyle(sColor));
        row0[sc] = c(`STAGE ${i + 1}`, headerStyle(sColor));

        if (!skipStageMeta) {
            ['Stage #', 'Credits', 'ASG', 'DASG'].forEach((lbl, k) => {
                row1[sc + k] = c(lbl, headerStyle(sColor, 9));
            });
        }

        if (!includeCourses) return;

        let cc = sc + (skipStageMeta ? 0 : 4);
        stageSch.courses.forEach(({ code, assessments }, ci) => {
            const cColor = COURSE_COLORS[ci % COURSE_COLORS.length];
            getCourseColLabels(assessments).forEach(lbl => {
                row1[cc] = c(`${code}\n${lbl}`, headerStyle(cColor, 9));
                cc++;
            });
        });
    });

    return [row0, row1];
}

function buildDataRows(students, schema, stageStartCols, includeCourses, skipStageMeta) {
    return students.map((student, rowIdx) => {
        const bg = rowIdx % 2 === 0 ? 'FFFFFF' : 'F5F7FA';
        const totalCols = stageStartCols[stageStartCols.length - 1]
            + stageBlockWidth(schema.stageSchema[schema.stageSchema.length - 1], includeCourses, skipStageMeta);
        const row = Array(totalCols).fill(null).map(() => c('', dataStyle(bg)));

        STUDENT_FIELDS.forEach((field, j) => {
            const val = student[field] ?? '';
            if (field === 'classification' && !val) {
                row[j] = c('', emptyBorderStyle());
            } else {
                row[j] = c(val, dataStyle(bg));
            }
        });

        schema.stageSchema.forEach((stageSch, i) => {
            const sc = stageStartCols[i];
            const stage = student.stages[i];

            if (!stage) return;

            if (!skipStageMeta) {
                [stage.stage_number, stage.stage_credits, stage.asg, stage.dasg ?? '']
                    .forEach((v, k) => {
                        row[sc + k] = c(v ?? '', dataStyle(bg, true));
                    });
            }

            if (!includeCourses) return;

            const courseMap = Object.fromEntries(
                (stage.courses ?? []).map(course => [course.code, course])
            );

            let cc = sc + (skipStageMeta ? 0 : 4);
            stageSch.courses.forEach(({ code, assessments: schemaAssessments }) => {
                const course = courseMap[code];
                const totalVal = course?.mark ?? '';
                const assessments = course?.assessments ?? [];
                const colLabels = getCourseColLabels(schemaAssessments);

                colLabels.forEach((lbl, k) => {
                    if (k === 0) {
                        if (totalVal && !isNumeric(totalVal)) {
                            row[cc] = c('', yellowStyle());
                        } else {
                            row[cc] = c(isNumeric(totalVal) ? totalVal : '', dataStyle(bg, true));
                        }
                    } else {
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

function buildWorksheet(allRows, schema, stageStartCols, includeCourses, skipStageMeta = false) {
    const values = allRows.map(row => row.map(cell => cell?.v ?? ''));
    const ws = XLSX.utils.aoa_to_sheet(values);

    allRows.forEach((row, r) => {
        row.forEach((cell, col) => {
            if (!cell?.s) return;
            const addr = XLSX.utils.encode_cell({ r, c: col });
            ws[addr] = ws[addr] ?? {};
            ws[addr].s = cell.s;
        });
    });

    const merges = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: STUDENT_LABELS.length - 1 } }
    ];
    schema.stageSchema.forEach((stageSch, i) => {
        const sc = stageStartCols[i];
        const w = stageBlockWidth(stageSch, includeCourses, skipStageMeta);
        merges.push({ s: { r: 0, c: sc }, e: { r: 0, c: sc + w - 1 } });
    });
    ws['!merges'] = merges;

    // Freeze panes: freeze 2 columns (A, B - Name, Student ID) and 2 header rows
    if (!ws['!sheetView']) ws['!sheetView'] = {};
    ws['!sheetView'].pane = {
        state: 'frozen',
        xSplit: 2,
        ySplit: 2,
        topLeftCell: 'C3'
    };

    const colWidths = [
        { wch: 28 }, { wch: 14 }, { wch: 32 }, { wch: 22 }, { wch: 28 }, { wch: 18 },
    ];
    schema.stageSchema.forEach(stageSch => {
        if (!skipStageMeta) {
            colWidths.push({ wch: 8 }, { wch: 14 }, { wch: 8 }, { wch: 8 });
        }
        if (includeCourses) {
            stageSch.courses.forEach(({ assessments }) => {
                getCourseColLabels(assessments).forEach(() => {
                    colWidths.push({ wch: 10 });
                });
            });
        }
    });
    ws['!cols'] = colWidths;

    ws['!rows'] = [
        { hpt: 22 },
        { hpt: includeCourses ? 40 : 22 },
    ];

    return ws;
}

function buildWorkbook(data) {
    const students = data.students;

    const schema = buildSchema(students);

    const stageStartColsMeta = calcStageStartCols(schema, false, false); // Sheet 1: có stage info, ko có courses
    const stageStartColsWithMeta = calcStageStartCols(schema, true, false); // Sheet 3: có cả stage info và courses
    const stageStartColsNoMeta = calcStageStartCols(schema, true, true); // Sheet 2: ko có stage info, có courses

    const wb = XLSX.utils.book_new();

    // Sheet 1: Student & Stages (có stage info, không có courses)
    const rows1 = [
        ...buildHeaders(schema, stageStartColsMeta, false, false),
        ...buildDataRows(students, schema, stageStartColsMeta, false, false),
    ];
    XLSX.utils.book_append_sheet(wb, buildWorksheet(rows1, schema, stageStartColsMeta, false, false), 'Student & Stages');

    // Sheet 2: Student & Courses (không có stage info - chỉ student + courses)
    const rows2 = [
        ...buildHeaders(schema, stageStartColsNoMeta, true, true),
        ...buildDataRows(students, schema, stageStartColsNoMeta, true, true),
    ];
    XLSX.utils.book_append_sheet(wb, buildWorksheet(rows2, schema, stageStartColsNoMeta, true, true), 'Student & Courses');

    // Sheet 3: Combined (có cả stage info và courses)
    const rows3 = [
        ...buildHeaders(schema, stageStartColsWithMeta, true, false),
        ...buildDataRows(students, schema, stageStartColsWithMeta, true, false),
    ];
    XLSX.utils.book_append_sheet(wb, buildWorksheet(rows3, schema, stageStartColsWithMeta, true, false), 'Combined');

    return wb;
}

function saveDataToStorage() {
    const data = extractAllData();
    chrome.storage.local.set({ pabData: data }, () => {
        if (chrome.runtime.lastError) {
            console.error('Storage error:', chrome.runtime.lastError);
        } else {
            console.log('Data saved to storage:', data.total_students, 'students');
        }
    });
    return data;
}

function clearStoredData() {
    chrome.storage.local.remove('pabData', () => {
        if (chrome.runtime.lastError) {
            console.error('Clear storage error:', chrome.runtime.lastError);
        } else {
            console.log('Data cleared from storage');
        }
    });
}

function exportToExcel() {
    const data = extractAllData();

    if (data.students.length === 0) {
        console.log('Không tìm thấy dữ liệu sinh viên');
        return { success: false, error: 'no_data' };
    }

    const fileName = buildFileName(data.pab_code, data.board_date);
    const wb = buildWorkbook(data);

    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'base64', cellStyles: true });
    const url = 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,' + wbout;

    chrome.runtime.sendMessage({
        action: 'download',
        url: url,
        filename: `${fileName}.xlsx`
    }, (response) => {
        if (chrome.runtime.lastError) {
            console.log('Error sending message:', chrome.runtime.lastError);
        } else {
            clearStoredData();
        }
    });

    return { success: true, data, fileName };
}

window.saveDataToStorage = saveDataToStorage;
window.exportToExcel = exportToExcel;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getTabId') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        currentTabId = tabs[0].id;
        sendResponse({ tabId: tabs[0].id });
      } else {
        sendResponse({ tabId: null });
      }
    });
    return true;
  }

  if (message.action === 'download') {
    chrome.downloads.download({
      url: message.url,
      filename: message.filename,
      saveAs: true
    }, (downloadId) => {
      if (chrome.runtime.lastError) {
        console.error('Download error:', chrome.runtime.lastError);
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
      } else {
        console.log('Download started:', downloadId);
        sendResponse({ success: true, downloadId });
      }
    });
    return true;
  }

  if (message.action === 'scrapeData') {
    const data = extractAllData();
    chrome.storage.local.set({ pabData: data }, () => {
      if (chrome.runtime.lastError) {
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
      } else {
        console.log('Data scraped:', data.total_students, 'students');
        sendResponse({ success: true, data });
      }
    });
    return true;
  }

  if (message.action === 'exportToExcel') {
    console.log('[PAB Content] exportToExcel called');
    const data = extractAllData();
    console.log('[PAB Content] Extracted data, students:', data.students.length);

    if (data.students.length === 0) {
      sendResponse({ success: false, error: 'no_data' });
      return;
    }

    const fileName = buildFileName(data.pab_code, data.board_date);
    const wb = buildWorkbook(data);

    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'base64', cellStyles: true });
    const url = 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,' + wbout;

    console.log('[PAB Content] Sending download message to background, filename:', fileName);
    chrome.runtime.sendMessage({
      action: 'download',
      url: url,
      filename: `${fileName}.xlsx`
    }, (response) => {
      console.log('[PAB Content] download response:', response);
      if (chrome.runtime.lastError) {
        console.error('[PAB Content] download error:', chrome.runtime.lastError);
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
      } else {
        clearStoredData();
        sendResponse({ success: true, fileName });
      }
    });
    return true;
  }
});
})();
