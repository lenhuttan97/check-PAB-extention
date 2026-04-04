// Excel styles configuration
// Contains all Excel cell styling functions

/**
 * Create a border object
 * @returns {Object} Border configuration
 */
function mkBorder() {
    const s = { style: 'thin', color: { rgb: 'CCCCCC' } };
    return { top: s, bottom: s, left: s, right: s };
}

/**
 * Create header cell style
 * @param {string} bgHex - Background color (hex without #)
 * @param {number} fontSize - Font size (default 10)
 * @returns {Object} Cell style configuration
 */
function headerStyle(bgHex, fontSize = 10) {
    return {
        fill: { fgColor: { rgb: bgHex } },
        font: { name: 'Arial', sz: fontSize, bold: true, color: { rgb: 'FFFFFF' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border: mkBorder(),
    };
}

/**
 * Create data cell style
 * @param {string} bgHex - Background color (hex without #)
 * @param {boolean} center - Whether to center align (default false)
 * @returns {Object} Cell style configuration
 */
function dataStyle(bgHex, center = false) {
    return {
        fill: { fgColor: { rgb: bgHex } },
        font: { name: 'Arial', sz: 9 },
        alignment: { horizontal: center ? 'center' : 'left', vertical: 'center' },
        border: mkBorder(),
    };
}

/**
 * Create yellow highlight style for non-numeric values
 * @returns {Object} Cell style configuration
 */
function yellowStyle() {
    return {
        fill: { fgColor: { rgb: 'FFD700' } },
        font: { name: 'Arial', sz: 9 },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: mkBorder(),
    };
}

/**
 * Create empty border style for empty cells
 * @returns {Object} Cell style configuration
 */
function emptyBorderStyle() {
    return {
        font: { name: 'Arial', sz: 9 },
        alignment: { horizontal: 'left', vertical: 'center' },
        border: mkBorder(),
    };
}

/**
 * Create cell object with value and style
 * @param {*} value - Cell value
 * @param {Object} style - Cell style
 * @returns {Object} Cell object
 */
function c(value, style) {
    return { v: value, s: style };
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        mkBorder,
        headerStyle,
        dataStyle,
        yellowStyle,
        emptyBorderStyle,
        c,
    };
}
