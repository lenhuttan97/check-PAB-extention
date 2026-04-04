function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    const div = document.createElement('div');
    div.textContent = String(text);
    return div.innerHTML;
}

let currentData = null;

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
    const container = document.getElementById('table-container');
    
    // Tạo tabs để hiển thị 3 sheet như trong file export thực tế
    let html = '<div class="tabs-container">';
    html += '<button class="tab-btn active" data-sheet="student-stages">Student & Stages</button>';
    html += '<button class="tab-btn" data-sheet="student-courses">Student & Courses</button>';
    html += '<button class="tab-btn" data-sheet="combined">Combined</button>';
    html += '</div>';
    
    html += '<div id="sheet-content"></div>';
    container.innerHTML = html;
    
    // Hiển thị sheet mặc định là Student & Stages
    showSheet(data, 'student-stages');
    
    // Thêm event listener cho tabs
    container.querySelectorAll('.tab-btn').forEach(button => {
        button.addEventListener('click', () => {
            container.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            const sheetType = button.dataset.sheet;
            showSheet(data, sheetType);
        });
    });
    
    return null; // Trả về null vì chúng ta đang tạo UI phức tạp hơn
}

function showSheet(data, sheetType) {
    const contentDiv = document.getElementById('sheet-content');
    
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
            tableHtml = '<p>Sheet không hợp lệ</p>';
    }
    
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
        
        // Thông tin sinh viên
        html += `<td>${student.name || ''}</td>`;
        html += `<td>${student.student_id || ''}</td>`;
        html += `<td>${student.programme || ''}</td>`;
        html += `<td>${student.stage_info || ''}</td>`;
        html += `<td>${student.outcome || ''}</td>`;
        html += `<td>${student.classification || ''}</td>`;
        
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
    chrome.storage.local.get(['pabData'], (result) => {
        const data = result.pabData;
        
        if (!data || !data.students || data.students.length === 0) {
            document.getElementById('table-container').innerHTML = '';
            document.getElementById('no-data').classList.remove('hidden');
            document.getElementById('info-bar').classList.add('hidden');
            return;
        }
        
        document.getElementById('no-data').classList.add('hidden');
        document.getElementById('info-bar').classList.remove('hidden');
        
        document.getElementById('info-pab').textContent = data.pab_code || '';
        document.getElementById('info-cohort').textContent = data.cohort_description || '';
        document.getElementById('info-board').textContent = data.board_date || '';
        document.getElementById('info-count').textContent = `${data.total_students || 0} students`;
        
        currentData = renderTable(data);
        
        const timestamp = document.getElementById('timestamp');
        timestamp.textContent = `Loaded: ${new Date().toLocaleTimeString('vi-VN')}`;
    });
}

function clearData() {
    chrome.storage.local.remove('pabData', () => {
        if (chrome.runtime.lastError) {
            alert('Lỗi khi xóa dữ liệu: ' + chrome.runtime.lastError.message);
        } else {
            document.getElementById('table-container').innerHTML = '';
            document.getElementById('no-data').classList.remove('hidden');
            document.getElementById('info-bar').classList.add('hidden');
            currentData = null;
            
            const timestamp = document.getElementById('timestamp');
            timestamp.textContent = `Đã xóa dữ liệu`;
            
            alert('Đã xóa dữ liệu thành công');
        }
    });
}

function exportToExcel() {
    if (!currentData) {
        alert('Không có dữ liệu để export');
        return;
    }

    chrome.runtime.sendMessage({ action: 'getTabId' }, (response) => {
        if (response && response.tabId !== undefined) {
            chrome.tabs.sendMessage(response.tabId, { action: 'exportToExcel' }, (result) => {
                if (chrome.runtime.lastError) {
                    alert('Vui lòng mở trang PAB trước khi export');
                }
            });
        } else {
            alert('Vui lòng mở trang PAB trước khi export');
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    loadData();
    
    document.getElementById('btn-refresh').addEventListener('click', loadData);
    document.getElementById('btn-export').addEventListener('click', exportToExcel);
    document.getElementById('btn-scrape').addEventListener('click', () => {
        chrome.runtime.sendMessage({ action: 'getTabId' }, (response) => {
            if (response && response.tabId !== undefined) {
                chrome.tabs.sendMessage(response.tabId, { action: 'scrapeData' }, (result) => {
                    if (chrome.runtime.lastError) {
                        alert('Vui lòng mở trang PAB trước');
                    } else {
                        loadData();
                    }
                });
            }
        });
    });
    
    document.getElementById('btn-clear').addEventListener('click', clearData);
});
