// ============================================
// UI - Main popup script
// ============================================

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
const DEBUG = true;
function debugLog(...args) { if (DEBUG) console.log(...args); }
function debugError(...args) { if (DEBUG) console.error(...args); }

// Debug logging
console.log('[PAB Popup] Popup script loaded');

let currentData = null;

document.addEventListener('DOMContentLoaded', () => {
    debugLog('[PAB Popup] DOM loaded');
    
    // Debug: Check if elements exist
    const elements = {
        'info-bar': document.getElementById('info-bar'),
        'no-data': document.getElementById('no-data'),
        'btn-scrape': document.getElementById('btn-scrape'),
        'btn-export': document.getElementById('btn-export'),
        'btn-clear': document.getElementById('btn-clear'),
    };
    
    debugLog('[PAB Popup] Elements found:', Object.keys(elements).filter(k => elements[k]));
    
    // Load data when popup opens
    loadData();
    
    // Export button
    const btnExport = document.getElementById('btn-export');
    if (btnExport) {
        btnExport.addEventListener('click', exportToExcel);
    }
    
    // Scrape button
    const btnScrape = document.getElementById('btn-scrape');
    if (btnScrape) {
        btnScrape.addEventListener('click', async () => {
            debugLog('[PAB Popup] Scrape button clicked');
            
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            debugLog('[PAB Popup] Current active tab:', tab?.id, 'URL:', tab?.url);
            
            if (!tab || !tab.id) {
                return;
            }
            
            // Try to send message to content script first
            // If content script is not loaded yet, this will fail silently
            let result = await sendMessageToTab(tab.id, { action: 'scrapeData' });
            
            // If no response (content script not loaded), inject it
            if (!result) {
                debugLog('[PAB Popup] Content script not loaded, injecting...');
                await injectContentScript(tab.id);
                
                // Retry sending message after injection
                result = await sendMessageToTab(tab.id, { action: 'scrapeData' });
            }
            
            debugLog('[PAB Popup] scrapeData result:', result);
            
            if (result && result.success) {
                debugLog('[PAB Popup] Scrape successful, reloading data');
                loadData();
            }
        });
    }
    
    // Helper: Send message to tab with error handling
    function sendMessageToTab(tabId, message) {
        return new Promise((resolve) => {
            chrome.tabs.sendMessage(tabId, message, (response) => {
                if (chrome.runtime.lastError) {
                    debugLog('[PAB Popup] sendMessage error:', chrome.runtime.lastError.message);
                    resolve(null);
                } else {
                    resolve(response);
                }
            });
        });
    }
    
    // Helper: Inject content script
    function injectContentScript(tabId) {
        return new Promise((resolve, reject) => {
            chrome.scripting.executeScript({
                target: { tabId },
                files: ['src/utils/xlsx-js-style.full.min.js', 'src/content/content.js']
            }, (results) => {
                if (chrome.runtime.lastError) {
                    debugError('[PAB Popup] Script injection error:', chrome.runtime.lastError.message);
                    reject(chrome.runtime.lastError);
                } else {
                    debugLog('[PAB Popup] Script injected successfully');
                    resolve(results);
                }
            });
        });
    }
    
    // Clear button
    const btnClear = document.getElementById('btn-clear');
    if (btnClear) {
        btnClear.addEventListener('click', clearData);
    }
});

// ============================================
// DATA RENDERING
// ============================================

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
    debugLog('[PAB Popup] renderTable called with', data?.students?.length, 'students');
    const container = document.getElementById('table-container');
    
    // Only show Student & Stages (simplified)
    let html = '<div id="sheet-content"></div>';
    container.innerHTML = html;
    
    debugLog('[PAB Popup] Rendering Student & Stages sheet');
    showSheet(data, 'student-stages');
    
    return data;
}

function showSheet(data, sheetType) {
    debugLog('[PAB Popup] showSheet called:', sheetType);
    const contentDiv = document.getElementById('sheet-content');
    
    if (!contentDiv) {
        debugError('[PAB Popup] sheet-content div not found!');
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
    
    debugLog('[PAB Popup] Generated HTML length:', tableHtml.length);
    contentDiv.innerHTML = tableHtml;
}

function generateStudentStagesSheet(data) {
    // Similar to "Student & Stages" sheet in export
    // Has student info + stages (no courses)
    
    const students = data.students;
    if (!students || students.length === 0) {
        return '<p>No data available</p>';
    }
    
    // Calculate max stages
    let maxStages = 0;
    students.forEach(student => {
        if (student.stages && student.stages.length > maxStages) {
            maxStages = student.stages.length;
        }
    });
    
    let html = '<table class="data-table">';
    html += '<thead><tr>';
    html += '<th rowspan="2">STUDENT INFORMATION</th>';
    
    // Header row 1: Student fields
    html += '<th></th><th></th><th></th><th></th><th></th><th></th>';
    
    // Header row 1: Stage names
    for (let i = 0; i < maxStages; i++) {
        html += `<th colspan="4">STAGE ${i + 1}</th>`;
    }
    html += '</tr>';
    
    html += '<tr>';
    // Header row 2: Student field names
    ['Name', 'Student ID', 'Programme', 'Stage Info', 'Outcome', 'Classification'].forEach(label => {
        html += `<th>${label}</th>`;
    });
    
    // Header row 2: Stage field names
    for (let i = 0; i < maxStages; i++) {
        html += '<th>Stage #</th><th>Credits</th><th>ASG</th><th>DASG</th>';
    }
    html += '</tr></thead><tbody>';
    
    // Data rows
    students.forEach((student, rowIndex) => {
        const bgColor = rowIndex % 2 === 0 ? '#FFFFFF' : '#F5F7FA';
        html += `<tr style="background-color: ${bgColor}">`;
        
        // Student info (use escapeHtml to prevent XSS)
        html += `<td>${escapeHtml(student.name || '')}</td>`;
        html += `<td>${escapeHtml(student.student_id || '')}</td>`;
        html += `<td>${escapeHtml(student.programme || '')}</td>`;
        html += `<td>${escapeHtml(student.stage_info || '')}</td>`;
        html += `<td>${escapeHtml(student.outcome || '')}</td>`;
        html += `<td>${escapeHtml(student.classification || '')}</td>`;
        
        // Stage info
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
    // Similar to "Student & Courses" sheet in export
    // Only student info + courses (no stage info)
    
    const students = data.students;
    if (!students || students.length === 0) {
        return '<p>No data available</p>';
    }
    
    // Create simple schema from actual data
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
    
    // Header row 1: Student fields
    html += '<th></th><th></th><th></th><th></th><th></th><th></th>';
    
    // Header row 1: Course names
    for (let i = 0; i < sortedCourses.length; i++) {
        html += `<th>${escapeHtml(sortedCourses[i])}</th>`;
    }
    html += '</tr>';
    
    html += '<tr>';
    // Header row 2: Student field names
    ['Name', 'Student ID', 'Programme', 'Stage Info', 'Outcome', 'Classification'].forEach(label => {
        html += `<th>${escapeHtml(label)}</th>`;
    });
    
    // Header row 2: Course marks
    sortedCourses.forEach(course => {
        html += `<th>${escapeHtml(course)} - Mark</th>`;
    });
    html += '</tr></thead><tbody>';
    
    // Data rows
    students.forEach((student, rowIndex) => {
        const bgColor = rowIndex % 2 === 0 ? '#FFFFFF' : '#F5F7FA';
        html += `<tr style="background-color: ${bgColor}">`;
        
        // Student info
        html += `<td>${escapeHtml(student.name || '')}</td>`;
        html += `<td>${escapeHtml(student.student_id || '')}</td>`;
        html += `<td>${escapeHtml(student.programme || '')}</td>`;
        html += `<td>${escapeHtml(student.stage_info || '')}</td>`;
        html += `<td>${escapeHtml(student.outcome || '')}</td>`;
        html += `<td>${escapeHtml(student.classification || '')}</td>`;
        
        // Course marks - create map course code -> mark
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
    // Similar to "Combined" sheet in export
    // Has both stage info and course info
    
    const students = data.students;
    if (!students || students.length === 0) {
        return '<p>No data available</p>';
    }
    
    // Calculate max stages and create simple schema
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
    
    // Create simple schema structure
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
    
    // Header row 1: Student fields
    html += '<th></th><th></th><th></th><th></th><th></th><th></th>';
    
    // Header row 1: Stage names
    for (let i = 0; i < maxStages; i++) {
        // Calculate total columns for this stage (4 meta + course columns)
        let stageWidth = 4;
        stageSchema[i].courses.forEach(course => {
            stageWidth += course.assessments.length + 1;
        });
        html += `<th colspan="${stageWidth}">STAGE ${escapeHtml(String(i + 1))}</th>`;
    }
    html += '</tr>';
    
    html += '<tr>';
    // Header row 2: Student field names
    ['Name', 'Student ID', 'Programme', 'Stage Info', 'Outcome', 'Classification'].forEach(label => {
        html += `<th>${escapeHtml(label)}</th>`;
    });
    
    // Header row 2: Stage and course field names
    for (let i = 0; i < maxStages; i++) {
        // Meta fields: Stage #, Credits, ASG, DASG
        html += '<th>Stage #</th><th>Credits</th><th>ASG</th><th>DASG</th>';
        
        // Course fields
        stageSchema[i].courses.forEach(course => {
            // Total column
            html += `<th>${escapeHtml(course.code)} - Total</th>`;
            // Assessment columns
            course.assessments.forEach((assessment, idx) => {
                html += `<th>${escapeHtml(course.code)} - ${assessment.assessment_code || ''}</th>`;
            });
        });
    }
    html += '</tr></thead><tbody>';
    
    // Data rows
    students.forEach((student, rowIndex) => {
        const bgColor = rowIndex % 2 === 0 ? '#FFFFFF' : '#F5F7FA';
        html += `<tr style="background-color: ${bgColor}">`;
        
        // Student info
        html += `<td>${escapeHtml(student.name || '')}</td>`;
        html += `<td>${escapeHtml(student.student_id || '')}</td>`;
        html += `<td>${escapeHtml(student.programme || '')}</td>`;
        html += `<td>${escapeHtml(student.stage_info || '')}</td>`;
        html += `<td>${escapeHtml(student.outcome || '')}</td>`;
        html += `<td>${escapeHtml(student.classification || '')}</td>`;
        
        // Stage info
        for (let i = 0; i < maxStages; i++) {
            const stage = student.stages && student.stages[i] ? student.stages[i] : {};
            
            // Meta fields
            html += `<td>${escapeHtml(stage.stage_number || '')}</td>`;
            html += `<td>${escapeHtml(stage.stage_credits || '')}</td>`;
            html += `<td>${escapeHtml(stage.asg || '')}</td>`;
            html += `<td>${escapeHtml(stage.dasg || '')}</td>`;
            
            // Course fields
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

// ============================================
// DATA STORAGE
// ============================================

function loadData() {
    debugLog('[PAB Popup] loadData called');
    
    // Check elements first
    const tableContainer = document.getElementById('table-container');
    const noDataDiv = document.getElementById('no-data');
    const infoBar = document.getElementById('info-bar');
    
    if (!tableContainer || !noDataDiv || !infoBar) {
        debugError('[PAB Popup] Elements not found!');
        return;
    }
    
    chrome.storage.local.get(['pabData'], (result) => {
        const data = result.pabData;
        debugLog('[PAB Popup] loadData - data from storage:', data ? `${data.total_students} students` : 'no data');
        
        if (!data || !data.students || data.students.length === 0) {
            tableContainer.innerHTML = '';
            noDataDiv.classList.remove('hidden');
            infoBar.classList.add('hidden');
            debugLog('[PAB Popup] No data found in storage');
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
        debugLog('[PAB Popup] Data loaded successfully, students:', data.total_students);
    });
}

function clearData() {
    chrome.storage.local.remove('pabData', () => {
        document.getElementById('table-container').innerHTML = '';
        document.getElementById('no-data').classList.remove('hidden');
        document.getElementById('info-bar').classList.add('hidden');
        currentData = null;
        
        const timestamp = document.getElementById('timestamp');
        timestamp.textContent = 'Data cleared';
    });
}

function exportToExcel() {
    // Note: This only checks if popup has loaded data before.
    // The actual export extracts fresh data from the page via content script.
    debugLog('[PAB Popup] exportToExcel called, currentData:', currentData ? 'exists' : 'null');

    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
        const tab = tabs[0];
        debugLog('[PAB Popup] exportToExcel - tab:', tab?.id, 'URL:', tab?.url);
        
        if (!tab || !tab.id) {
            debugError('[PAB Popup] exportToExcel cancelled - no active tab');
            return;
        }

        // Helper function to send message (same as scrape)
        const sendMessageToTab = (tabId, message) => {
            return new Promise((resolve) => {
                chrome.tabs.sendMessage(tabId, message, (response) => {
                    if (chrome.runtime.lastError) {
                        debugLog('[PAB Popup] sendMessage error:', chrome.runtime.lastError.message);
                        resolve(null);
                    } else {
                        resolve(response);
                    }
                });
            });
        };
        
        // Helper function to inject content script (same as scrape)
        const injectContentScript = (tabId) => {
            return new Promise((resolve, reject) => {
                chrome.scripting.executeScript({
                    target: { tabId },
                    files: ['src/utils/xlsx-js-style.full.min.js', 'src/content/content.js']
                }, (results) => {
                    if (chrome.runtime.lastError) {
                        debugError('[PAB Popup] Script injection error:', chrome.runtime.lastError.message);
                        reject(chrome.runtime.lastError);
                    } else {
                        debugLog('[PAB Popup] Script injected successfully');
                        resolve(results);
                    }
                });
            });
        };

        // Try to send message to content script first
        let result = await sendMessageToTab(tab.id, { action: 'exportToExcel' });
        
        // If no response (content script not loaded), inject it
        if (!result) {
            debugLog('[PAB Popup] Content script not loaded, injecting...');
            await injectContentScript(tab.id);
            
            // Retry sending message after injection
            result = await sendMessageToTab(tab.id, { action: 'exportToExcel' });
        }
        
        debugLog('[PAB Popup] exportToExcel result:', result);
    });
}
