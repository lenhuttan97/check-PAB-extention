// Debug helpers - loaded FIRST so all modules can use them
const DEBUG = true;

function debugLog(...args) { if (DEBUG) console.log(...args); }
function debugError(...args) { if (DEBUG) console.error(...args); }

console.log('[PAB Core] Debug module loaded');
