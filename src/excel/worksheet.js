// Excel worksheet builder
// Creates and configures individual worksheets

/**
 * Build worksheet from data rows and configuration
 * @param {Array} allRows - Array of rows (each row is array of cell objects)
 * @param {Object} schema - Schema object with stageSchema
 * @param {Array} stageStartCols - Array of starting column indices for each stage
 * @param {boolean} includeCourses - Whether to include course columns
 * @param {boolean} skipStageMeta - Whether to skip stage metadata columns
 * @returns {Object} Worksheet object
 */
function buildWorksheet(allRows, schema, stageStartCols, includeCourses, skipStageMeta = false) {
    // Convert cell objects to values for sheet creation
    const values = allRows.map(row => row.map(cell => cell?.v ?? ''));
    const ws = XLSX.utils.aoa_to_sheet(values);

    // Apply styles to cells
    allRows.forEach((row, r) => {
        row.forEach((cell, col) => {
            if (!cell?.s) return;
            const addr = XLSX.utils.encode_cell({ r, c: col });
            ws[addr] = ws[addr] ?? {};
            ws[addr].s = cell.s;
        });
    });

    // Add merge ranges for headers
    const merges = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: STUDENT_LABELS.length - 1 } }
    ];
    schema.stageSchema.forEach((stageSch, i) => {
        const sc = stageStartCols[i];
        const w = stageBlockWidth(stageSch, includeCourses, skipStageMeta);
        merges.push({ s: { r: 0, c: sc }, e: { r: 0, c: sc + w - 1 } });
    });
    ws['!merges'] = merges;

    // Freeze panes: freeze 2 columns (A, B - Name, Student ID) and 2 header rows
    if (!ws['!sheetView']) ws['!sheetView'] = {};
    ws['!sheetView'].pane = {
        state: 'frozen',
        xSplit: 2,
        ySplit: 2,
        topLeftCell: 'C3'
    };

    // Calculate column widths
    const colWidths = [
        { wch: 28 }, { wch: 14 }, { wch: 32 }, { wch: 22 }, { wch: 28 }, { wch: 18 },
    ];
    schema.stageSchema.forEach(stageSch => {
        if (!skipStageMeta) {
            colWidths.push({ wch: 8 }, { wch: 14 }, { wch: 8 }, { wch: 8 });
        }
        if (includeCourses) {
            stageSch.courses.forEach(({ assessments }) => {
                getCourseColLabels(assessments).forEach((_, k) => {
                    if (k === 1) {
                        colWidths.push({ wch: 8 }); // Type column
                    } else {
                        colWidths.push({ wch: 10 }); // Total and assessment columns
                    }
                });
            });
        }
    });
    ws['!cols'] = colWidths;

    // Set row heights
    ws['!rows'] = [
        { hpt: 22 },
        { hpt: includeCourses ? 40 : 22 },
    ];

    return ws;
}

/**
 * Build header rows for the worksheet
 * @param {Object} schema - Schema object
 * @param {Array} stageStartCols - Starting columns for each stage
 * @param {boolean} includeCourses - Whether to include course columns
 * @param {boolean} skipStageMeta - Whether to skip stage metadata
 * @returns {Array} Array of header rows
 */
function buildHeaders(schema, stageStartCols, includeCourses, skipStageMeta) {
    const totalCols = stageStartCols[stageStartCols.length - 1]
        + stageBlockWidth(schema.stageSchema[schema.stageSchema.length - 1], includeCourses, skipStageMeta);

    const row0 = Array(totalCols).fill(null).map(() => c('', {}));
    const row1 = Array(totalCols).fill(null).map(() => c('', {}));

    // Student information section
    row0[0] = c('STUDENT INFORMATION', headerStyle('1F3864'));
    for (let j = 1; j < STUDENT_LABELS.length; j++) {
        row0[j] = c('', headerStyle('1F3864'));
    }
    STUDENT_LABELS.forEach((lbl, j) => {
        row1[j] = c(lbl, headerStyle('2E75B6', 9));
    });

    // Stage sections
    schema.stageSchema.forEach((stageSch, i) => {
        const sc = stageStartCols[i];
        const w = stageBlockWidth(stageSch, includeCourses, skipStageMeta);
        const sColor = STAGE_COLORS[i % STAGE_COLORS.length];

        // Merge stage header row 0
        for (let k = 0; k < w; k++) row0[sc + k] = c('', headerStyle(sColor));
        row0[sc] = c(`STAGE ${i + 1}`, headerStyle(sColor));

        // Stage metadata columns
        if (!skipStageMeta) {
            ['Stage #', 'Credits', 'ASG', 'DASG'].forEach((lbl, k) => {
                row1[sc + k] = c(lbl, headerStyle(sColor, 9));
            });
        }

        // Course columns
        if (!includeCourses) return;

        let cc = sc + (skipStageMeta ? 0 : 4);
        stageSch.courses.forEach(({ code, assessments }, ci) => {
            const cColor = COURSE_COLORS[ci % COURSE_COLORS.length];
            getCourseColLabels(assessments).forEach((lbl, k) => {
                if (k === 1) {
                    // Type column (k === 1, after Total)
                    row1[cc] = c(`${code}\nType`, headerStyle(cColor, 9));
                } else {
                    row1[cc] = c(`${code}\n${lbl}`, headerStyle(cColor, 9));
                }
                cc++;
            });
        });
    });

    return [row0, row1];
}

/**
 * Build data rows from student data
 * @param {Array} students - Array of student data
 * @param {Object} schema - Schema object
 * @param {Array} stageStartCols - Starting columns for each stage
 * @param {boolean} includeCourses - Whether to include course columns
 * @param {boolean} skipStageMeta - Whether to skip stage metadata
 * @returns {Array} Array of data rows
 */
function buildDataRows(students, schema, stageStartCols, includeCourses, skipStageMeta) {
    return students.map((student, rowIdx) => {
        const bg = rowIdx % 2 === 0 ? 'FFFFFF' : 'F5F7FA';
        const totalCols = stageStartCols[stageStartCols.length - 1]
            + stageBlockWidth(schema.stageSchema[schema.stageSchema.length - 1], includeCourses, skipStageMeta);
        const row = Array(totalCols).fill(null).map(() => c('', dataStyle(bg)));

        // Student information columns
        STUDENT_FIELDS.forEach((field, j) => {
            const val = student[field] ?? '';
            if (field === 'classification' && !val) {
                row[j] = c('', emptyBorderStyle());
            } else {
                row[j] = c(val, dataStyle(bg));
            }
        });

        // Stage data columns
        schema.stageSchema.forEach((stageSch, i) => {
            const sc = stageStartCols[i];
            const stage = student.stages[i];

            if (!stage) return;

            // Stage metadata
            if (!skipStageMeta) {
                [stage.stage_number, stage.stage_credits, stage.asg, stage.dasg ?? '']
                    .forEach((v, k) => {
                        row[sc + k] = c(v ?? '', dataStyle(bg, true));
                    });
            }

            // Course data
            if (!includeCourses) return;

            // Build course map for quick lookup
            const courseMap = Object.fromEntries(
                (stage.courses ?? []).map(course => [course.code, course])
            );

            let cc = sc + (skipStageMeta ? 0 : 4);
            stageSch.courses.forEach(({ code, assessments: schemaAssessments }) => {
                const course = courseMap[code];
                const totalVal = course?.mark ?? '';
                const assessments = course?.assessments ?? [];
                const colLabels = getCourseColLabels(schemaAssessments);

                colLabels.forEach((lbl, k) => {
                    if (k === 0) {
                        // Total column
                        if (totalVal && !isNumeric(totalVal)) {
                            row[cc] = c('', yellowStyle());
                        } else {
                            row[cc] = c(isNumeric(totalVal) ? totalVal : '', dataStyle(bg, true));
                        }
                    } else if (k === 1) {
                        // Type column (after Total)
                        row[cc] = c(course?.course_type ?? '', dataStyle(bg, true));
                    } else {
                        // Assessment columns
                        const aVal = assessments[k - 2]?.mark ?? '';
                        row[cc] = c(isNumeric(aVal) ? aVal : '', dataStyle(bg, true));
                    }
                    cc++;
                });
            });
        });

        return row;
    });
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        buildWorksheet,
        buildHeaders,
        buildDataRows,
    };
}
