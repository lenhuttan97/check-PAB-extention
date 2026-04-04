// Extract student information
// Extracts name, ID, programme, and stage info

/**
 * Extract student information from a student separator element
 * @param {Element} separator - The student separator DOM element
 * @returns {Object} Student data with name, student_id, programme, stage_info
 */
function extractStudentInfo(separator) {
    const studentContainer = separator.querySelector('.studentContainer');
    const nameIdEl = studentContainer?.querySelector('[aria-label="student name and id"]');
    const nameIdText = nameIdEl?.innerText || '';
    
    // Import NAME_ID_REGEX from constants
    const NAME_ID_REGEX = /(.*?)\s*\[(\d+)\]/;
    const nameIdMatch = nameIdText.match(NAME_ID_REGEX);
    const name = nameIdMatch?.[1]?.trim() || '';
    const studentId = nameIdMatch?.[2] || '';

    const studentDetails = separator.querySelector('.studentDetails');
    const programme = studentDetails?.querySelector('[aria-label="programme of study"]')?.innerText?.trim() || '';
    const stageInfo = studentDetails?.querySelector('[aria-label="stage; entry year and cohort; mode; registration status; and holds"]')?.innerText?.trim() || '';

    return { 
        name, 
        student_id: studentId, 
        programme, 
        stage_info: stageInfo 
    };
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { extractStudentInfo };
}
