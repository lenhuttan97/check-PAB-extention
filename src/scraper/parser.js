// Main scraper parser
// Orchestrates all extractors to build complete data structure

// Import extractors (will be available in the extension context)
// For Chrome extensions, these are loaded as separate scripts, so we reference them directly

/**
 * Extract all PAB data from the current page
 * @returns {Object} Complete PAB data including header, students, and courses
 */
function extractAllData() {
    // Extract header information
    const header = extractPABHeader();

    // Get all student separators
    const studentSeparators = document.querySelectorAll('.studentSeparator');
    const totalStudents = studentSeparators.length;

    // Extract data for each student
    const students = Array.from(studentSeparators).map(separator => {
        // Extract basic student info
        const studentInfo = extractStudentInfo(separator);

        // Extract outcome/classification
        const outcomeDiv = separator.querySelector('.outcomeClassifEndorseProfbody');
        const { outcome, classification } = extractOutcomeClassification(outcomeDiv);

        // Get all tables in the separator
        const tables = Array.from(separator.querySelectorAll('.table'));

        // Extract stage information
        const stages = [];
        for (let i = 1; i < tables.length; i++) {
            const table = tables[i];
            const stageInfoEl = table.querySelector('[aria-label="stage"]');

            if (!stageInfoEl) continue;

            // Get stage number
            const stageNumEl = table.querySelector('.stageNum');
            const stageNumber = stageNumEl?.innerText?.trim() || '1';

            // Get stage assignment info
            const studentAsg = table.querySelector('.studentAsg');
            const stageData = extractStageInfo(studentAsg);

            // Get course details
            const courseContainer = table.querySelector('.courseDetailsContainer');
            const courseEls = courseContainer ? Array.from(courseContainer.querySelectorAll('[aria-label="course information"]')) : [];

            // Extract each course
            const courses = courseEls.map(extractCourseDetails);

            // Build stage object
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

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { extractAllData };
}
