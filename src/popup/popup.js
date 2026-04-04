// Escape HTML entities map
const HTML_ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
};

function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    return String(text).replace(/[&<>"']/g, char => HTML_ESCAPE_MAP[char]);
}

// Debug logging
console.log('[PAB Popup] Popup script loaded');

let currentData = null;

document.addEventListener('DOMContentLoaded', () => {
    console.log('[PAB Popup] DOM loaded');
    
    // Debug: Check if elements exist
    const elements = {
        'info-bar': document.getElementById('info-bar'),
        'no-data': document.getElementById('no-data'),
        'btn-scrape': document.getElementById('btn-scrape'),
        'btn-export': document.getElementById('btn-export'),
        'btn-clear': document.getElementById('btn-clear'),
    };
    
    console.log('[PAB Popup] Elements found:', Object.keys(elements).filter(k => elements[k]));
    
    // Gọi loadData lần đầu khi mở popup
    loadData();
    
    // Nút export
    const btnExport = document.getElementById('btn-export');
    if (btnExport) {
        btnExport.addEventListener('click', exportToExcel);
    }
    
    // Nút scrape
    const btnScrape = document.getElementById('btn-scrape');
    if (btnScrape) {
        btnScrape.addEventListener('click', async () => {
            console.log('[PAB Popup] Scrape button clicked');
            
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            console.log('[PAB Popup] Current active tab:', tab?.id, 'URL:', tab?.url);
            
            if (!tab || !tab.id) {
                return;
            }
            
            // Inject scripts
            try {
                await chrome.scripting.executeScript({
                    target: { tabId: tab.id },
                    files: ['src/utils/xlsx-js-style.full.min.js']
                });
                await chrome.scripting.executeScript({
                    target: { tabId: tab.id },
                    files: ['src/content/content.js']
                });
            } catch (error) {
                console.log('[PAB Popup] Script injection error:', error.message);
            }
            
            // Scrape
            chrome.tabs.sendMessage(tab.id, { action: 'scrapeData' }, (result) => {
                console.log('[PAB Popup] scrapeData result:', result);
                
                if (result && result.success) {
                    console.log('[PAB Popup] Scrape successful, reloading data');
                    loadData();
                }
            });
        });
    }
    
    // Nút clear
    const btnClear = document.getElementById('btn-clear');
    if (btnClear) {
        btnClear.addEventListener('click', clearData);
    }
});

function buildSimpleRows(students, schema) {
    const rows = [];
    
    students.forEach(student => {
        const row = {
            name: student.name || '',
            student_id: student.student_id || '',
            programme: student.programme || '',
            stages: []
        };

        schema.stageSchema.forEach((stageSch, stageIdx) => {
            const stage = student.stages?.[stageIdx];
            if (stage) {
                const stageRow = {
                    stage_number: stage.stage_number || '',
                    credits: stage.stage_credits || '',
                    asg: stage.asg || '',
                    dasg: stage.dasg || '',
                    courses: {}
                };
                
                (stage.courses || []).forEach(course => {
                    stageRow.courses[course.code] = {
                        mark: course.mark || '',
                        grade: course.grade || ''
                    };
                });
                
                row.stages.push(stageRow);
            } else {
                row.stages.push(null);
            }
        });

        rows.push(row);
    });

    return rows;
}

function renderTable(data) {
    console.log('[PAB Popup] renderTable called with', data?.students?.length, 'students');
    const container = document.getElementById('table-container');
    
    // Chỉ hiển thị Student & Stages (đơn giản hóa)
    let html = '<div id="sheet-content"></div>';
    container.innerHTML = html;
    
    console.log('[PAB Popup] Rendering Student & Stages sheet');
    showSheet(data, 'student-stages');
    
    return data;
}

function showSheet(data, sheetType) {
    console.log('[PAB Popup] showSheet called:', sheetType);
    const contentDiv = document.getElementById('sheet-content');
    
    if (!contentDiv) {
        console.error('[PAB Popup] sheet-content div not found!');
        return;
    }
    
    let tableHtml = '';
    switch(sheetType) {
        case 'student-stages':
            tableHtml = generateStudentStagesSheet(data);
            break;
        case 'student-courses':
            tableHtml = generateStudentCoursesSheet(data);
            break;
        case 'combined':
            tableHtml = generateCombinedSheet(data);
            break;
        default:
            tableHtml = '<p>Sheet không hợp lệ: ' + sheetType + '</p>';
    }
    
    console.log('[PAB Popup] Generated HTML length:', tableHtml.length);
    contentDiv.innerHTML = tableHtml;
}

function generateStudentStagesSheet(data) {
    // Tương tự như sheet "Student & Stages" trong file export thực tế
    // Có thông tin sinh viên + giai đoạn (không có môn học)
    
    const students = data.students;
    if (!students || students.length === 0) {
        return '<p>Không có dữ liệu</p>';
    }
    
    // Tính số giai đoạn tối đa
    let maxStages = 0;
    students.forEach(student => {
        if (student.stages && student.stages.length > maxStages) {
            maxStages = student.stages.length;
        }
    });
    
    let html = '<table class="data-table">';
    html += '<thead><tr>';
    html += '<th rowspan="2">STUDENT INFORMATION</th>';
    
    // Header row 1: Tên các trường sinh viên
    html += '<th></th><th></th><th></th><th></th><th></th><th></th>';
    
    // Header row 1: Tên các giai đoạn
    for (let i = 0; i < maxStages; i++) {
        html += `<th colspan="4">STAGE ${i + 1}</th>`;
    }
    html += '</tr>';
    
    html += '<tr>';
    // Header row 2: Tên các trường sinh viên
    ['Name', 'Student ID', 'Programme', 'Stage Info', 'Outcome', 'Classification'].forEach(label => {
        html += `<th>${label}</th>`;
    });
    
    // Header row 2: Tên các trường giai đoạn
    for (let i = 0; i < maxStages; i++) {
        html += '<th>Stage #</th><th>Credits</th><th>ASG</th><th>DASG</th>';
    }
    html += '</tr></thead><tbody>';
    
    // Dữ liệu
    students.forEach((student, rowIndex) => {
        const bgColor = rowIndex % 2 === 0 ? '#FFFFFF' : '#F5F7FA';
        html += `<tr style="background-color: ${bgColor}">`;
        
        // Thông tin sinh viên (dùng escapeHtml để tránh XSS)
        html += `<td>${escapeHtml(student.name || '')}</td>`;
        html += `<td>${escapeHtml(student.student_id || '')}</td>`;
        html += `<td>${escapeHtml(student.programme || '')}</td>`;
        html += `<td>${escapeHtml(student.stage_info || '')}</td>`;
        html += `<td>${escapeHtml(student.outcome || '')}</td>`;
        html += `<td>${escapeHtml(student.classification || '')}</td>`;
        
        // Thông tin giai đoạn
        for (let i = 0; i < maxStages; i++) {
            const stage = student.stages && student.stages[i] ? student.stages[i] : {};
            html += `<td>${escapeHtml(stage.stage_number || '')}</td>`;
            html += `<td>${escapeHtml(stage.stage_credits || '')}</td>`;
            html += `<td>${escapeHtml(stage.asg || '')}</td>`;
            html += `<td>${escapeHtml(stage.dasg || '')}</td>`;
        }
        
        html += '</tr>';
    });
    
    html += '</tbody></table>';
    return html;
}

function generateStudentCoursesSheet(data) {
    // Tương tự như sheet "Student & Courses" trong file export thực tế
    // Chỉ có thông tin sinh viên + môn học (không có thông tin giai đoạn)
    
    const students = data.students;
    if (!students || students.length === 0) {
        return '<p>Không có dữ liệu</p>';
    }
    
    // Tạo schema đơn giản cho popup (không phức tạp như trong content.js)
    // Chúng ta sẽ tạo một schema đơn giản dựa trên dữ liệu thực tế
    let allCourses = new Set();
    students.forEach(student => {
        (student.stages || []).forEach(stage => {
            (stage.courses || []).forEach(course => {
                allCourses.add(course.code);
            });
        });
    });
    
    const sortedCourses = Array.from(allCourses).sort();
    
    let html = '<table class="data-table">';
    html += '<thead><tr>';
    html += '<th rowspan="2">STUDENT INFORMATION</th>';
    
    // Header row 1: Tên các trường sinh viên
    html += '<th></th><th></th><th></th><th></th><th></th><th></th>';
    
    // Header row 1: Tên các môn học
    for (let i = 0; i < sortedCourses.length; i++) {
        html += `<th>${sortedCourses[i]}</th>`;
    }
    html += '</tr>';
    
    html += '<tr>';
    // Header row 2: Tên các trường sinh viên
    ['Name', 'Student ID', 'Programme', 'Stage Info', 'Outcome', 'Classification'].forEach(label => {
        html += `<th>${label}</th>`;
    });
    
    // Header row 2: Điểm môn học
    sortedCourses.forEach(course => {
        html += `<th>${course} - Mark</th>`;
    });
    html += '</tr></thead><tbody>';
    
    // Dữ liệu
    students.forEach((student, rowIndex) => {
        const bgColor = rowIndex % 2 === 0 ? '#FFFFFF' : '#F5F7FA';
        html += `<tr style="background-color: ${bgColor}">`;
        
        // Thông tin sinh viên
        html += `<td>${escapeHtml(student.name || '')}</td>`;
        html += `<td>${escapeHtml(student.student_id || '')}</td>`;
        html += `<td>${escapeHtml(student.programme || '')}</td>`;
        html += `<td>${escapeHtml(student.stage_info || '')}</td>`;
        html += `<td>${escapeHtml(student.outcome || '')}</td>`;
        html += `<td>${escapeHtml(student.classification || '')}</td>`;
        
        // Điểm môn học - tạo map course code -> mark
        const courseMarks = {};
        (student.stages || []).forEach(stage => {
            (stage.courses || []).forEach(course => {
                courseMarks[course.code] = course.mark || '';
            });
        });
        
        sortedCourses.forEach(course => {
            html += `<td>${escapeHtml(courseMarks[course] || '')}</td>`;
        });
        
        html += '</tr>';
    });
    
    html += '</tbody></table>';
    return html;
}

function generateCombinedSheet(data) {
    // Tương tự như sheet "Combined" trong file export thực tế
    // Có cả thông tin giai đoạn và môn học
    
    const students = data.students;
    if (!students || students.length === 0) {
        return '<p>Không có dữ liệu</p>';
    }
    
    // Tính số giai đoạn tối đa và tạo schema đơn giản
    let maxStages = 0;
    const stageCoursesMap = {}; // stageIdx -> {courseCode -> {assessments}}
    
    students.forEach(student => {
        if (student.stages && student.stages.length > maxStages) {
            maxStages = student.stages.length;
        }
        
        (student.stages || []).forEach((stage, stageIdx) => {
            if (!stageCoursesMap[stageIdx]) {
                stageCoursesMap[stageIdx] = {};
            }
            
            (stage.courses || []).forEach(course => {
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
    
    // Tạo cấu trúc schema đơn giản
    const stageSchema = [];
    for (let i = 0; i < maxStages; i++) {
        const courseMap = stageCoursesMap[i] || {};
        const courses = Object.entries(courseMap)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([code, data]) => ({
                code,
                assessments: data.assessments
            }));
        stageSchema.push({ courses });
    }
    
    let html = '<table class="data-table">';
    html += '<thead><tr>';
    html += '<th rowspan="2">STUDENT INFORMATION</th>';
    
    // Header row 1: Tên các trường sinh viên
    html += '<th></th><th></th><th></th><th></th><th></th><th></th>';
    
    // Header row 1: Tên các giai đoạn
    for (let i = 0; i < maxStages; i++) {
        // Tính tổng số cột cho giai đoạn này (4 trường meta + tổng số cột môn học)
        let stageWidth = 4; // Stage #, Credits, ASG, DASG
        stageSchema[i].courses.forEach(course => {
            stageWidth += course.assessments.length + 1; // +1 cho Total
        });
        html += `<th colspan="${stageWidth}">STAGE ${i + 1}</th>`;
    }
    html += '</tr>';
    
    html += '<tr>';
    // Header row 2: Tên các trường sinh viên
    ['Name', 'Student ID', 'Programme', 'Stage Info', 'Outcome', 'Classification'].forEach(label => {
        html += `<th>${label}</th>`;
    });
    
    // Header row 2: Tên các trường giai đoạn và môn học
    for (let i = 0; i < maxStages; i++) {
        // Trường meta: Stage #, Credits, ASG, DASG
        html += '<th>Stage #</th><th>Credits</th><th>ASG</th><th>DASG</th>';
        
        // Trường môn học
        stageSchema[i].courses.forEach(course => {
            // Total column
            html += `<th>${course.code} - Total</th>`;
            // Assessment columns
            course.assessments.forEach((assessment, idx) => {
                html += `<th>${course.code} - ${assessment.assessment_code || ''}</th>`;
            });
        });
    }
    html += '</tr></thead><tbody>';
    
    // Dữ liệu
    students.forEach((student, rowIndex) => {
        const bgColor = rowIndex % 2 === 0 ? '#FFFFFF' : '#F5F7FA';
        html += `<tr style="background-color: ${bgColor}">`;
        
        // Thông tin sinh viên
        html += `<td>${escapeHtml(student.name || '')}</td>`;
        html += `<td>${escapeHtml(student.student_id || '')}</td>`;
        html += `<td>${escapeHtml(student.programme || '')}</td>`;
        html += `<td>${escapeHtml(student.stage_info || '')}</td>`;
        html += `<td>${escapeHtml(student.outcome || '')}</td>`;
        html += `<td>${escapeHtml(student.classification || '')}</td>`;
        
        // Thông tin từng giai đoạn
        for (let i = 0; i < maxStages; i++) {
            const stage = student.stages && student.stages[i] ? student.stages[i] : {};
            
            // Trường meta
            html += `<td>${escapeHtml(stage.stage_number || '')}</td>`;
            html += `<td>${escapeHtml(stage.stage_credits || '')}</td>`;
            html += `<td>${escapeHtml(stage.asg || '')}</td>`;
            html += `<td>${escapeHtml(stage.dasg || '')}</td>`;
            
            // Trường môn học
            const courseMap = {};
            (stage.courses || []).forEach(course => {
                courseMap[course.code] = course;
            });
            
            stageSchema[i].courses.forEach(courseSchema => {
                const course = courseMap[courseSchema.code] || {};
                const totalMark = course.mark || '';
                const assessments = course.assessments || [];
                
                // Total column
                html += `<td>${escapeHtml(totalMark)}</td>`;
                
                // Assessment columns
                assessments.forEach(assessment => {
                    html += `<td>${escapeHtml(assessment.mark || '')}</td>`;
                });
            });
        }
        
        html += '</tr>';
    });
    
    html += '</tbody></table>';
    return html;
}

function loadData() {
    console.log('[PAB Popup] loadData called');
    
    // Kiểm tra các elements trước
    const tableContainer = document.getElementById('table-container');
    const noDataDiv = document.getElementById('no-data');
    const infoBar = document.getElementById('info-bar');
    
    if (!tableContainer || !noDataDiv || !infoBar) {
        console.error('[PAB Popup] Elements not found!');
        return;
    }
    
    chrome.storage.local.get(['pabData'], (result) => {
        const data = result.pabData;
        console.log('[PAB Popup] loadData - data from storage:', data ? `${data.total_students} students` : 'no data');
        
        if (!data || !data.students || data.students.length === 0) {
            tableContainer.innerHTML = '';
            noDataDiv.classList.remove('hidden');
            infoBar.classList.add('hidden');
            console.log('[PAB Popup] No data found in storage');
            return;
        }
        
        noDataDiv.classList.add('hidden');
        infoBar.classList.remove('hidden');
        
        document.getElementById('info-pab').textContent = data.pab_code || '';
        document.getElementById('info-cohort').textContent = data.cohort_description || '';
        document.getElementById('info-board').textContent = data.board_date || '';
        document.getElementById('info-count').textContent = `${data.total_students || 0} students`;
        
        currentData = data;
        renderTable(data);
        
        const timestamp = document.getElementById('timestamp');
        if (timestamp) {
            timestamp.textContent = `Loaded: ${new Date().toLocaleTimeString('vi-VN')}`;
        }
        console.log('[PAB Popup] Data loaded successfully, students:', data.total_students);
    });
}

function clearData() {
    chrome.storage.local.remove('pabData', () => {
        document.getElementById('table-container').innerHTML = '';
        document.getElementById('no-data').classList.remove('hidden');
        document.getElementById('info-bar').classList.add('hidden');
        currentData = null;
        
        const timestamp = document.getElementById('timestamp');
        timestamp.textContent = `Đã xóa dữ liệu`;
    });
}

function exportToExcel() {
    console.log('[PAB Popup] exportToExcel called, currentData:', currentData ? 'exists' : 'null');
    
    if (!currentData || !currentData.students || currentData.students.length === 0) {
        return;
    }

    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
        const tab = tabs[0];
        console.log('[PAB Popup] exportToExcel - tab:', tab?.id, 'URL:', tab?.url);
        
        if (!tab || !tab.id) {
            return;
        }

        // Try to inject scripts if not loaded
        try {
            await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ['src/utils/xlsx-js-style.full.min.js']
            });
            await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ['src/content/content.js']
            });
            console.log('[PAB Popup] Scripts injected for export');
        } catch (error) {
            console.log('[PAB Popup] Script injection error:', error.message);
        }

        chrome.tabs.sendMessage(tab.id, { action: 'exportToExcel' }, (result) => {
            console.log('[PAB Popup] exportToExcel result:', result);
        });
    });
}
