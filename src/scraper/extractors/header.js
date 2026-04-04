// Extract PAB header information
// Extracts cohort, description, and board date

/**
 * Extract PAB header information from the page
 * @returns {Object} Header data with pab_code, cohort_description, board_date
 */
function extractPABHeader() {
    const pabCode = document.querySelector('[title="Cohort"]')?.innerText?.trim() || '';
    const cohortDesc = document.querySelector('[title="Cohort description"]')?.innerText?.trim() || '';
    const boardDateLabel = document.querySelector('[aria-label="board date"]');
    const boardDate = boardDateLabel?.nextElementSibling?.innerText?.trim() || '';

    return { 
        pab_code: pabCode, 
        cohort_description: cohortDesc, 
        board_date: boardDate 
    };
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { extractPABHeader };
}
