// Chrome Storage wrapper
// Provides async/await compatible storage operations

const STORAGE_KEY = 'pabData';

/**
 * Save data to Chrome local storage
 * @param {Object} data - Data to save
 * @returns {Promise<void>}
 */
function saveData(data) {
    return new Promise((resolve, reject) => {
        chrome.storage.local.set({ [STORAGE_KEY]: data }, () => {
            if (chrome.runtime.lastError) {
                console.error('[Storage] Save error:', chrome.runtime.lastError);
                reject(chrome.runtime.lastError);
            } else {
                console.log('[Storage] Data saved:', data.total_students, 'students');
                resolve();
            }
        });
    });
}

/**
 * Load data from Chrome local storage
 * @returns {Promise<Object|null>}
 */
function loadData() {
    return new Promise((resolve, reject) => {
        chrome.storage.local.get([STORAGE_KEY], (result) => {
            if (chrome.runtime.lastError) {
                console.error('[Storage] Load error:', chrome.runtime.lastError);
                reject(chrome.runtime.lastError);
            } else {
                const data = result[STORAGE_KEY];
                console.log('[Storage] Data loaded:', data ? `${data.total_students} students` : 'no data');
                resolve(data || null);
            }
        });
    });
}

/**
 * Clear data from Chrome local storage
 * @returns {Promise<void>}
 */
function clearData() {
    return new Promise((resolve, reject) => {
        chrome.storage.local.remove(STORAGE_KEY, () => {
            if (chrome.runtime.lastError) {
                console.error('[Storage] Clear error:', chrome.runtime.lastError);
                reject(chrome.runtime.lastError);
            } else {
                console.log('[Storage] Data cleared');
                resolve();
            }
        });
    });
}

/**
 * Check if data exists in storage
 * @returns {Promise<boolean>}
 */
function hasData() {
    return new Promise((resolve, reject) => {
        chrome.storage.local.get([STORAGE_KEY], (result) => {
            if (chrome.runtime.lastError) {
                reject(chrome.runtime.lastError);
            } else {
                resolve(!!result[STORAGE_KEY]);
            }
        });
    });
}

// ============================================
// CONTENT SCRIPT HELPERS (exposed globally)
// ============================================

/**
 * Extract data and save to storage (used by content script)
 * Reuses saveData() internally — just adds extractAllData() call
 */
function saveDataToStorage() {
    const data = extractAllData();
    saveData(data).catch((err) => {
        if (typeof debugError === 'function') debugError('Storage error:', err);
    });
    return data;
}

/**
 * Clear stored data (used by content script)
 * Reuses clearData() internally
 */
function clearStoredData() {
    clearData().catch((err) => {
        if (typeof debugError === 'function') debugError('Clear storage error:', err);
    });
}

// Expose functions globally for content script use
if (typeof window !== 'undefined') {
    window.saveDataToStorage = saveDataToStorage;
    window.clearStoredData = clearStoredData;
}

/**
 * Clear stored data (used by content script)
 * Reuses clearData() internally — just adapts callback style
 */
function clearStoredData() {
    clearData().catch((err) => {
        if (typeof debugError === 'function') debugError('Clear storage error:', err);
    });
}

// Expose functions globally for content script use
if (typeof window !== 'undefined') {
    window.saveDataToStorage = saveDataToStorage;
    window.clearStoredData = clearStoredData;
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        STORAGE_KEY,
        saveData,
        loadData,
        clearData,
        hasData,
        saveDataToStorage,
        clearStoredData,
    };
}
