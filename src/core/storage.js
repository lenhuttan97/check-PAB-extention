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
                debugError('[Storage] Save error:', chrome.runtime.lastError);
                reject(chrome.runtime.lastError);
            } else {
                debugLog('[Storage] Data saved:', data.total_students, 'students');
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
                debugError('[Storage] Load error:', chrome.runtime.lastError);
                reject(chrome.runtime.lastError);
            } else {
                const data = result[STORAGE_KEY];
                debugLog('[Storage] Data loaded:', data ? `${data.total_students} students` : 'no data');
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
                debugError('[Storage] Clear error:', chrome.runtime.lastError);
                reject(chrome.runtime.lastError);
            } else {
                debugLog('[Storage] Data cleared');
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
 * Reuses saveData() internally
 */
function saveDataToStorage() {
    const data = extractAllData();
    saveData(data).catch((err) => {
        debugError('[Storage] Save error:', err);
    });
    return data;
}

/**
 * Clear stored data (used by content script)
 * Reuses clearData() internally
 */
function clearStoredData() {
    clearData().catch((err) => {
        debugError('[Storage] Clear error:', err);
    });
}

// Expose functions globally for content script use
if (typeof window !== 'undefined') {
    window.saveDataToStorage = saveDataToStorage;
    window.clearStoredData = clearStoredData;
}

// Export for module use (Node.js / testing)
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
