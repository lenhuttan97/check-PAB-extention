// Excel schema builder
// Builds the data schema for Excel sheets based on student data

/**
 * Build schema from student data
 * Analyzes all courses and assessments to determine column structure
 * @param {Array} students - Array of student data objects
 * @returns {Object} Schema with maxStages and stageSchema
 */
function buildSchema(students) {
    let maxStages = 0;
    const stageCoursesMap = {};

    students.forEach(student => {
        // Track maximum number of stages
        if (student.stages.length > maxStages) {
            maxStages = student.stages.length;
        }

        // For each stage, track courses and their assessments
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

    // Build stage schema array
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

/**
 * Get course column labels for headers
 * @param {Array} assessments - Array of assessment objects
 * @returns {Array} Array of column labels
 */
function getCourseColLabels(assessments) {
    if (!assessments || assessments.length === 0) return ['Total', 'Type'];
    // FIX #13: Include single assessment
    return ['Total', 'Type', ...assessments.map(a => a.assessment_code)];
}

/**
 * Calculate the width of a stage block in columns
 * @param {Object} stageSchema - Stage schema object
 * @param {boolean} includeCourses - Whether to include course columns
 * @param {boolean} skipStageMeta - Whether to skip stage metadata columns
 * @returns {number} Number of columns
 */
function stageBlockWidth(stageSchema, includeCourses, skipStageMeta) {
    if (!includeCourses) return 4;
    const courseWidth = stageSchema.courses.reduce((sum, course) => {
        return sum + getCourseColLabels(course.assessments).length;
    }, 0);
    return (skipStageMeta ? 0 : 4) + courseWidth;
}

/**
 * Calculate starting column for each stage
 * @param {Object} schema - Full schema object
 * @param {boolean} includeCourses - Whether to include course columns
 * @param {boolean} skipStageMeta - Whether to skip stage metadata columns
 * @returns {Array} Array of starting column indices
 */
function calcStageStartCols(schema, includeCourses, skipStageMeta) {
    const startCols = [];
    let cursor = STUDENT_FIELDS.length; // 6 (name, student_id, programme, stage_info, outcome, classification)

    schema.stageSchema.forEach(stageSch => {
        startCols.push(cursor);
        cursor += stageBlockWidth(stageSch, includeCourses, skipStageMeta);
    });

    return startCols;
}

/**
 * Check if a value is numeric
 * @param {*} val - Value to check
 * @returns {boolean} True if numeric
 */
function isNumeric(val) {
    if (val === null || val === undefined || val === '') return false;
    return !isNaN(parseFloat(String(val)));
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        buildSchema,
        getCourseColLabels,
        stageBlockWidth,
        calcStageStartCols,
        isNumeric,
    };
}
