(function() {
'use strict';

// Debug helpers (defined locally since this loads before content.js)
const _DEBUG = true;
function _debugLog(...args) { if (_DEBUG) console.log(...args); }
function _debugError(...args) { if (_DEBUG) console.error(...args); }

// ============================================
// LOAD FULL DATA - TASK-0003
// ============================================

let loadFullDataInProgress = false;
let lastLoadFullDataClick = 0;

function findLoadFullDataElement() {
    let el = document.querySelector('[aria-label="view all students as list"]');
    if (el) return el;
    el = document.querySelector('[title="list all students"]');
    if (el) return el;
    const fallbacks = ['a[href*="list"]', 'button[onclick*="list"]'];
    for (const selector of fallbacks) {
        el = document.querySelector(selector);
        if (el) return el;
    }
    return null;
}

function isElementVisible(el) {
    return el.offsetParent !== null
        && getComputedStyle(el).visibility !== 'hidden'
        && getComputedStyle(el).display !== 'none';
}

function waitForElementVisible(el, timeoutMs) {
    return new Promise((resolve) => {
        const start = Date.now();
        const check = setInterval(() => {
            if (isElementVisible(el)) { clearInterval(check); resolve(true); }
            else if (Date.now() - start > timeoutMs) { clearInterval(check); resolve(false); }
        }, 200);
    });
}

function waitForElementEnabled(el, timeoutMs) {
    return new Promise((resolve) => {
        const start = Date.now();
        const check = setInterval(() => {
            if (!el.disabled && el.getAttribute('aria-disabled') !== 'true') { clearInterval(check); resolve(true); }
            else if (Date.now() - start > timeoutMs) { clearInterval(check); resolve(false); }
        }, 200);
    });
}

function waitForDataLoad(initialCount, timeoutMs) {
    return new Promise((resolve) => {
        const start = Date.now();
        let lastCount = initialCount;
        let stableCount = 0;
        const STABLE_THRESHOLD = 3;

        const check = setInterval(() => {
            const elapsed = Date.now() - start;
            const isLoading = document.querySelector('.loading, .spinner, [aria-busy="true"], [role="progressbar"]');

            if (isLoading) {
                stableCount = 0;
                if (elapsed > timeoutMs) {
                    clearInterval(check);
                    const currentCount = document.querySelectorAll('.studentSeparator').length;
                    resolve({ studentCountAfter: currentCount, loadComplete: false, timedOut: true });
                }
                return;
            }

            const currentCount = document.querySelectorAll('.studentSeparator').length;

            if (currentCount > lastCount) {
                lastCount = currentCount;
                stableCount = 0;
            } else if (currentCount === lastCount && currentCount > initialCount) {
                stableCount++;
                if (stableCount >= STABLE_THRESHOLD) {
                    clearInterval(check);
                    resolve({ studentCountAfter: currentCount, loadComplete: true, timedOut: false });
                }
            } else if (currentCount === initialCount) {
                stableCount = 0;
            }

            if (elapsed > timeoutMs) {
                clearInterval(check);
                resolve({ studentCountAfter: currentCount, loadComplete: false, timedOut: true });
            }
        }, 500);
    });
}

async function clickLoadFullData() {
    const prefix = '[PAB Content][LoadFullData]';

    const now = Date.now();
    if (now - lastLoadFullDataClick < 2000) {
        _debugLog(`${prefix} Debounced — too soon since last click`);
        return { success: true, clicked: false, studentCountBefore: 0, studentCountAfter: 0, reason: 'debounced' };
    }

    if (loadFullDataInProgress) {
        _debugLog(`${prefix} Already in progress, skipping`);
        return { success: true, clicked: false, studentCountBefore: 0, studentCountAfter: 0, reason: 'in_progress' };
    }

    loadFullDataInProgress = true;
    lastLoadFullDataClick = now;

    try {
        const studentCountBefore = document.querySelectorAll('.studentSeparator').length;
        _debugLog(`${prefix} Students before click: ${studentCountBefore}`);

        const element = findLoadFullDataElement();

        if (!element) {
            _debugLog(`${prefix} Load full data button not found — page may already show all students`);
            return { success: true, clicked: false, studentCountBefore, studentCountAfter: studentCountBefore, reason: 'not_found' };
        }

        if (!isElementVisible(element)) {
            _debugLog(`${prefix} Element found but not visible, waiting up to 5s...`);
            const becameVisible = await waitForElementVisible(element, 5000);
            if (!becameVisible) {
                _debugLog(`${prefix} Element never became visible — skipping click`);
                return { success: true, clicked: false, studentCountBefore, studentCountAfter: studentCountBefore, reason: 'not_visible' };
            }
        }

        if (element.disabled || element.getAttribute('aria-disabled') === 'true') {
            _debugLog(`${prefix} Element is disabled, waiting up to 5s...`);
            const becameEnabled = await waitForElementEnabled(element, 5000);
            if (!becameEnabled) {
                _debugLog(`${prefix} Element never became enabled — skipping click`);
                return { success: true, clicked: false, studentCountBefore, studentCountAfter: studentCountBefore, reason: 'disabled' };
            }
        }

        _debugLog(`${prefix} Clicking load full data button`);
        element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));

        const loadResult = await waitForDataLoad(studentCountBefore, 10000);
        _debugLog(`${prefix} Students after click: ${loadResult.studentCountAfter}`);

        if (loadResult.studentCountAfter <= studentCountBefore) {
            _debugLog(`${prefix} Student count did not increase — data may already be full`);
            return { success: true, clicked: true, ...loadResult, reason: 'no_change' };
        }

        return { success: true, clicked: true, ...loadResult };

    } catch (error) {
        _debugError(`${prefix} Error:`, error.message);
        return { success: false, clicked: false, studentCountBefore: 0, studentCountAfter: 0, error: error.message };
    } finally {
        loadFullDataInProgress = false;
    }
}

console.log('[PAB Content][LoadFullData] Module loaded');

// Expose globally for content.js to call
window.clickLoadFullData = clickLoadFullData;
})();
