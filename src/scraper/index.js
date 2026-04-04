// Scraper module - Data extraction from PAB pages
// Main entry point that orchestrates all extractors

// Include extractor modules (they will be loaded as separate scripts)
// These functions are defined in their respective files and exposed globally

/**
 * Build the filename for export based on PAB code and board date
 * @param {string} pabCode - The PAB/cohort code
 * @param {string} boardDate - The board date in DD/MM/YYYY format
 * @returns {string} Generated filename
 */
function buildFileName(pabCode, boardDate) {
    const safePabCode = pabCode || 'unknown';
    if (!boardDate || !boardDate.includes('/')) {
        return `pab_${safePabCode}_${Date.now()}`;
    }
    const [dd, mm, yyyy] = boardDate.split('/');
    return `pab_${safePabCode}_${yyyy}${mm}${dd}`;
}

// ============================================
// PAGE DETECTION
// ============================================

/**
 * Check if the current page is a PAB page
 * @returns {Object} Detection result with hasHeader and hasStudents counts
 */
function checkPage() {
    const separators = document.querySelectorAll('.studentSeparator');
    const pabHeader = document.querySelector('[title="Cohort"]');
    return {
        hasHeader: !!pabHeader,
        hasStudents: separators.length,
        isPABPage: !!pabHeader || separators.length > 0
    };
}

// ============================================
// EXPORTS FOR GLOBAL USE
// ============================================

// Expose functions globally for use by other scripts
if (typeof window !== 'undefined') {
    window.extractAllData = extractAllData;
    window.buildFileName = buildFileName;
    window.checkPage = checkPage;
    window.extractPABHeader = extractPABHeader;
    window.extractStudentInfo = extractStudentInfo;
    window.extractOutcomeClassification = extractOutcomeClassification;
    window.extractStageInfo = extractStageInfo;
    window.extractCourseDetails = extractCourseDetails;
}

console.log('[PAB Scraper] Module loaded');
