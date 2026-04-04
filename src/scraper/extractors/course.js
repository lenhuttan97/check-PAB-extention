// Extract course details
// Extracts course information, grades, and assessments

/**
 * Extract course details from a course element
 * @param {Element} courseEl - The course DOM element
 * @returns {Object} Course data with code, term, level, credits, grades, assessments
 */
function extractCourseDetails(courseEl) {
    // Basic course information
    const code = courseEl.querySelector('[aria-label="subj code and course number"]')?.innerText?.trim() || '';
    const term = courseEl.querySelector('[aria-label="term code"]')?.innerText?.trim() || '';
    const level = courseEl.querySelector('[aria-label="level"]')?.innerText?.trim() || '';
    const credits = courseEl.querySelector('[aria-label="credit hours"]')?.innerText?.trim() || '';
    const partOfTerm = courseEl.querySelector('[aria-label="part of term"]')?.innerText?.trim() || '';

    // Check if grades are not rolled
    const gradesNotRolled = courseEl.classList.contains('gradesNotRolled');

    // Check for discount
    const discountedSvg = courseEl.querySelector('[aria-label="module discounted"]');
    const discountedTitle = discountedSvg?.querySelector('title')?.innerText?.trim() || null;
    const discounted = discountedTitle || null;

    const courseDetails = {
        code,
        term,
        level,
        credits,
        part_of_term: partOfTerm,
        grades_not_rolled: gradesNotRolled,
        discounted,
        crn: null,
        mark: null,
        grade: null,
        course_type: null,
        assessments: []
    };

    // Try to get CRN, mark, and grade from studentCrnGrid
    const crnGrid = courseEl.querySelector(':scope > .studentCrnGrid');
    if (crnGrid) {
        const cells = Array.from(crnGrid.querySelectorAll('.courseGridDiv'));
        if (cells.length >= 3) {
            courseDetails.crn = cells[0]?.innerText?.trim() || '';
            courseDetails.mark = cells[1]?.innerText?.trim() || '';
            courseDetails.course_type = cells[2]?.innerText?.trim() || '';
        }
    } else {
        // Try noPabGrid as fallback
        const noPabGrid = courseEl.querySelector(':scope > .noPabGrid');
        if (noPabGrid) {
            const cells = Array.from(noPabGrid.querySelectorAll('.courseGridDiv'));
            if (cells.length >= 3) {
                courseDetails.crn = cells[0]?.innerText?.trim() || '';
                courseDetails.mark = cells[1]?.innerText?.trim() || '';
                courseDetails.course_type = cells[2]?.innerText?.trim() || '';
            }
        }
    }

    // Extract assessments from currentStageAssessmentGridDiv
    const assessmentGrid = courseEl.querySelector('.currentStageAssessmentGridDiv');
    if (assessmentGrid) {
        const assessmentCells = Array.from(assessmentGrid.querySelectorAll('.courseGridDiv'));

        // Optimized: skip 3 cells at a time (code, mark, gchg)
        for (let i = 0; i < assessmentCells.length; i += 1) {
            if (i + 2 >= assessmentCells.length) break;
            const codeCell = assessmentCells[i]?.innerText?.trim() || '';
            if (!codeCell.includes('/')) {
                continue;
            }
            courseDetails.assessments.push({
                assessment_code: codeCell,
                mark: assessmentCells[i + 1]?.innerText?.trim() || '',
                gchg: assessmentCells[i + 2]?.innerText?.trim() || ''
            });
            i += 2;
        }
    } else {
        // Try studentAssessmentGridDiv as fallback
        const studentAssessmentGrid = courseEl.querySelector('.studentAssessmentGridDiv');
        if (studentAssessmentGrid) {
            const studentAssessmentCells = Array.from(studentAssessmentGrid.querySelectorAll('.courseGridDiv'));

            // Optimized: skip 3 cells at a time (code, mark, gchg)
            for (let i = 0; i < studentAssessmentCells.length; i += 1) {
                if (i + 2 >= studentAssessmentCells.length) break;
                const codeCell = studentAssessmentCells[i]?.innerText?.trim() || '';
                if (!codeCell.includes('/')) {
                    continue;
                }
                courseDetails.assessments.push({
                    assessment_code: codeCell,
                    mark: studentAssessmentCells[i + 1]?.innerText?.trim() || '',
                    gchg: studentAssessmentCells[i + 2]?.innerText?.trim() || ''
                });
                i += 2;
            }
        }
    }

    return courseDetails;
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { extractCourseDetails };
}
