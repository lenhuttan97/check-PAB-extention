// Core constants for the PAB extension
// Contains regex patterns, field names, colors, and other configuration

// ============================================
// REGEX PATTERNS
// ============================================

/** Regex to extract name and student ID from combined text */
const NAME_ID_REGEX = /(.*?)\s*\[(\d+)\]/;

// ============================================
// FIELD NAMES
// ============================================

/** Student information fields */
const STUDENT_FIELDS = ['name', 'student_id', 'programme', 'stage_info', 'outcome', 'classification'];

/** Student information labels for Excel headers */
const STUDENT_LABELS = ['Name', 'Student ID', 'Programme', 'Stage Info', 'Outcome', 'Classification'];

// ============================================
// COLORS (Excel styling)
// ============================================

/** Stage header background colors (hex without #) */
const STAGE_COLORS = ['2E75B6', '1F6B4E', '7B3F9E', 'C55A11', '4BACC6'];

/** Course header background colors (hex without #) */
const COURSE_COLORS = ['4472C4', '70AD47', 'ED7D31', 'FFC000', 'FF0000', '7030A0', '00B0F0', 'FF66CC', '92D050', 'FF0066'];

// ============================================
// CSS CLASSES (Page element selectors)
// ============================================

const CSS_CLASSES = {
    // Student separators
    STUDENT_SEPARATOR: '.studentSeparator',
    STUDENT_CONTAINER: '.studentContainer',
    STUDENT_DETAILS: '.studentDetails',
    
    // Outcome/Classification
    OUTCOME_DIV: '.outcomeClassifEndorseProfbody',
    
    // Stage elements
    TABLE: '.table',
    STAGE_INFO: '[aria-label="stage"]',
    STAGE_NUM: '.stageNum',
    STUDENT_ASG: '.studentAsg',
    
    // Course elements
    COURSE_DETAILS_CONTAINER: '.courseDetailsContainer',
    COURSE_INFO: '[aria-label="course information"]',
    
    // Grid elements
    STUDENT_CRN_GRID: '.studentCrnGrid',
    NO_PAB_GRID: '.noPabGrid',
    COURSE_GRID_DIV: '.courseGridDiv',
    CURRENT_STAGE_ASSESSMENT_GRID: '.currentStageAssessmentGridDiv',
    STUDENT_ASSESSMENT_GRID: '.studentAssessmentGridDiv',
};

// ============================================
// ARIA LABELS (Page element selectors)
// ============================================

const ARIA_LABELS = {
    // Header
    COHORT: '[title="Cohort"]',
    COHORT_DESCRIPTION: '[title="Cohort description"]',
    BOARD_DATE: '[aria-label="board date"]',
    
    // Student
    STUDENT_NAME_ID: '[aria-label="student name and id"]',
    PROGRAMME: '[aria-label="programme of study"]',
    STAGE_INFO: '[aria-label="stage; entry year and cohort; mode; registration status; and holds"]',
    
    // Stage
    CREDIT_HOURS: '[aria-label="credit hours"]',
    NORMAL_ASG: '[aria-label="normal ASG"]',
    DISCOUNTED_ASG: '[aria-label="discounted ASG"]',
    
    // Course
    SUBJ_CODE: '[aria-label="subj code and course number"]',
    TERM_CODE: '[aria-label="term code"]',
    LEVEL: '[aria-label="level"]',
    PART_OF_TERM: '[aria-label="part of term"]',
    MODULE_DISCOUNTED: '[aria-label="module discounted"]',
};

// ============================================
// LOAD FULL DATA SELECTORS
// ============================================

/** Selectors for the "view all students as list" button */
const LOAD_FULL_DATA_SELECTORS = {
    PRIMARY: '[aria-label="view all students as list"]',
    ALTERNATIVE: '[title="list all students"]',
    FALLBACKS: [
        'a[href*="list"]',
        'button[onclick*="list"]',
    ],
};

/** Timeout for waiting for data load (ms) */
const LOAD_FULL_DATA_TIMEOUT = 10000;

/** Poll interval for checking load state (ms) */
const LOAD_FULL_DATA_POLL_INTERVAL = 500;

/** Loading indicator selectors */
const LOADING_INDICATORS = [
    '.loading',
    '.spinner',
    '[aria-busy="true"]',
    '[role="progressbar"]',
];

/** Debounce interval for load full data clicks (ms) */
const LOAD_FULL_DATA_DEBOUNCE_MS = 2000;

// ============================================
// EXPORT
// ============================================

// Export for module use (Node.js / testing)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        // Regex
        NAME_ID_REGEX,

        // Fields
        STUDENT_FIELDS,
        STUDENT_LABELS,

        // Colors
        STAGE_COLORS,
        COURSE_COLORS,

        // CSS Classes
        CSS_CLASSES,

        // ARIA Labels
        ARIA_LABELS,

        // Load Full Data
        LOAD_FULL_DATA_SELECTORS,
        LOAD_FULL_DATA_TIMEOUT,
        LOAD_FULL_DATA_POLL_INTERVAL,
        LOADING_INDICATORS,
        LOAD_FULL_DATA_DEBOUNCE_MS,
    };
}
