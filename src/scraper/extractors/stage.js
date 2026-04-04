// Extract stage information
// Extracts credits, ASG, and DASG from a stage

/**
 * Extract stage information from a student assignment element
 * @param {Element|null} studentAsg - The student assignment DOM element
 * @returns {Object} Stage data with stage_credits, asg, dasg
 */
function extractStageInfo(studentAsg) {
    if (!studentAsg) return { stage_credits: null, asg: null, dasg: null };

    // Extract credit hours
    const creditsEl = studentAsg.querySelector('[aria-label="credit hours"]');
    const credits = creditsEl?.innerText?.trim() || '';

    // Extract normal ASG
    const asgEl = studentAsg.querySelector('[aria-label="normal ASG"]');
    const asgText = asgEl?.innerText?.trim() || '';
    const asg = asgText.replace(/^ASG\s*/i, '') || null;

    // Extract discounted ASG
    const dasgEl = studentAsg.querySelector('[aria-label="discounted ASG"]');
    const dasgText = dasgEl?.innerText?.trim() || '';
    const dasg = dasgText.replace(/^DASG\s*/i, '') || null;

    return { 
        stage_credits: credits || null, 
        asg, 
        dasg 
    };
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { extractStageInfo };
}
