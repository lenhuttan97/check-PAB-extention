// Excel workbook builder
// Creates workbook with multiple sheets

/**
 * Build complete Excel workbook from PAB data
 * Creates 3 sheets: Student & Stages, Student & Courses, Combined
 * @param {Object} data - PAB data object with students array
 * @returns {Object} Excel workbook object
 */
function buildWorkbook(data) {
    const students = data.students;

    // Build schema from student data
    const schema = buildSchema(students);

    // Calculate stage start columns for different sheet configurations
    // Sheet 1: has stage info, no courses
    const stageStartColsMeta = calcStageStartCols(schema, false, false);
    // Sheet 2: no stage info, has courses
    const stageStartColsNoMeta = calcStageStartCols(schema, true, true);
    // Sheet 3: has both stage info and courses
    const stageStartColsWithMeta = calcStageStartCols(schema, true, false);

    // Create new workbook
    const wb = XLSX.utils.book_new();

    // =============================================
    // Sheet 1: Student & Stages (stage info, no courses)
    // =============================================
    const rows1 = [
        ...buildHeaders(schema, stageStartColsMeta, false, false),
        ...buildDataRows(students, schema, stageStartColsMeta, false, false),
    ];
    XLSX.utils.book_append_sheet(wb, buildWorksheet(rows1, schema, stageStartColsMeta, false, false), 'Student & Stages');

    // =============================================
    // Sheet 2: Student & Courses (no stage info, only courses)
    // =============================================
    const rows2 = [
        ...buildHeaders(schema, stageStartColsNoMeta, true, true),
        ...buildDataRows(students, schema, stageStartColsNoMeta, true, true),
    ];
    XLSX.utils.book_append_sheet(wb, buildWorksheet(rows2, schema, stageStartColsNoMeta, true, true), 'Student & Courses');

    // =============================================
    // Sheet 3: Combined (both stage info and courses)
    // =============================================
    const rows3 = [
        ...buildHeaders(schema, stageStartColsWithMeta, true, false),
        ...buildDataRows(students, schema, stageStartColsWithMeta, true, false),
    ];
    XLSX.utils.book_append_sheet(wb, buildWorksheet(rows3, schema, stageStartColsWithMeta, true, false), 'Combined');

    return wb;
}

/**
 * Export workbook to base64 URL for download
 * @param {Object} wb - Excel workbook object
 * @param {string} fileName - Output filename
 * @returns {Object} Result with success status, URL, and filename
 */
function workbookToBase64(wb, fileName) {
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'base64', cellStyles: true });
    const url = 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,' + wbout;
    return {
        url,
        filename: fileName,
    };
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        buildWorkbook,
        workbookToBase64,
    };
}
