// Excel module - Main entry point
// Orchestrates Excel file generation

/**
 * Generate Excel file from PAB data
 * @param {Object} data - PAB data object
 * @returns {Object} Result with success status, data, fileName, and URL
 */
function exportToExcel(data) {
    if (data.students.length === 0) {
        console.log('[Excel] No student data found');
        return { success: false, error: 'no_data' };
    }

    // Generate filename from PAB code and board date
    const fileName = buildFileName(data.pab_code, data.board_date);

    // Build workbook
    const wb = buildWorkbook(data);

    // Convert to base64 for download
    const { url, filename } = workbookToBase64(wb, fileName);

    return {
        success: true,
        data,
        fileName: filename,
        url,
    };
}

// ============================================
// RE-EXPORTS FROM SUB-MODULES
// ============================================

// Re-export all functions needed by other modules
// Note: In Chrome extension context, these are loaded as scripts
// and the functions are available globally

// Export for module use (for testing/Node.js context)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        // From index/main
        exportToExcel,
        buildFileName,
        
        // From workbook
        buildWorkbook,
        workbookToBase64,
        
        // From worksheet
        buildWorksheet,
        buildHeaders,
        buildDataRows,
        
        // From styles
        mkBorder,
        headerStyle,
        dataStyle,
        yellowStyle,
        emptyBorderStyle,
        c,
        
        // From schemas
        buildSchema,
        getCourseColLabels,
        stageBlockWidth,
        calcStageStartCols,
        isNumeric,
    };
}

console.log('[PAB Excel] Module loaded');
