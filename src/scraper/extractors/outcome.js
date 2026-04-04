// Extract outcome/classification information
// Extracts outcome (letter grade) and classification (numeric)

/**
 * Extract outcome classification from the outcome div element
 * @param {Element|null} outcomeDiv - The outcome classification DOM element
 * @returns {Object} Outcome data with outcome and classification
 */
function extractOutcomeClassification(outcomeDiv) {
    if (!outcomeDiv) return { outcome: null, classification: null };

    const divs = Array.from(outcomeDiv.querySelectorAll(':scope > div'));
    let outcome = '', classification = '';

    divs.forEach(div => {
        const text = div.innerText?.trim() || '';
        if (!text) return;
        // Letter grade (starts with uppercase letter)
        if (/^[A-Z]/.test(text)) outcome = text;
        // Classification number (starts with digit)
        else if (/^\d/.test(text)) classification = text;
    });

    // If classification equals outcome, clear it
    if (classification === outcome) classification = '';

    return { 
        outcome: outcome || null, 
        classification: classification || null 
    };
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { extractOutcomeClassification };
}
