// Options page settings manager
// Handles loading, saving, and validation of extension settings

// ============================================
// CONSTANTS
// ============================================

const SETTINGS_KEY = 'pabSettings';

const DEFAULT_SETTINGS = {
  extensionMode: 'download',       // 'popup' | 'download'
  popupDisplayMode: 'view',     // 'view' | 'search'
};

const VALID_EXTENSION_MODES = ['popup', 'download'];
const VALID_DISPLAY_MODES = ['view', 'search'];

// ============================================
// SETTINGS HELPERS
// ============================================

/**
 * Load settings from chrome.storage.local
 * @returns {Promise<Object>} Validated settings object
 */
function loadSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(SETTINGS_KEY, (result) => {
      const stored = result[SETTINGS_KEY];
      const settings = validateSettings(stored);
      resolve(settings);
    });
  });
}

/**
 * Save settings to chrome.storage.local
 * @param {Object} settings - Settings object to save
 */
function saveSettings(settings) {
  const validated = validateSettings(settings);
  chrome.storage.local.set({ [SETTINGS_KEY]: validated }, () => {
    if (chrome.runtime.lastError) {
      console.error('[PAB Options] Error saving settings:', chrome.runtime.lastError);
    }
  });
}

/**
 * Reset settings to defaults
 * @returns {Object} Default settings object
 */
function resetSettings() {
  saveSettings(DEFAULT_SETTINGS);
  return { ...DEFAULT_SETTINGS };
}

/**
 * Validate settings object against schema
 * @param {Object|null} settings - Raw settings from storage
 * @returns {Object} Validated settings with defaults for missing/invalid values
 */
function validateSettings(settings) {
  const validated = { ...DEFAULT_SETTINGS };

  if (!settings || typeof settings !== 'object') {
    return validated;
  }

  // Validate extensionMode
  if (VALID_EXTENSION_MODES.includes(settings.extensionMode)) {
    validated.extensionMode = settings.extensionMode;
  }

  // Validate popupDisplayMode
  if (VALID_DISPLAY_MODES.includes(settings.popupDisplayMode)) {
    validated.popupDisplayMode = settings.popupDisplayMode;
  }

  return validated;
}

// ============================================
// UI LOGIC
// ============================================

/**
 * Apply settings to the UI controls
 * @param {Object} settings - Validated settings object
 */
function applySettingsToUI(settings) {
  // Set extensionMode radio
  const extensionModeRadio = document.querySelector(
    `input[name="extensionMode"][value="${settings.extensionMode}"]`
  );
  if (extensionModeRadio) {
    extensionModeRadio.checked = true;
  }

  // Set popupDisplayMode radio
  const popupDisplayModeRadio = document.querySelector(
    `input[name="popupDisplayMode"][value="${settings.popupDisplayMode}"]`
  );
  if (popupDisplayModeRadio) {
    popupDisplayModeRadio.checked = true;
  }

  // Show/hide popup display section based on extensionMode
  togglePopupDisplaySection(settings.extensionMode);
}

/**
 * Show or hide the popup display mode section
 * @param {string} extensionMode - Current extension mode
 */
function togglePopupDisplaySection(extensionMode) {
  const section = document.getElementById('popup-display-section');
  if (!section) return;

  if (extensionMode === 'popup') {
    section.classList.remove('hidden');
  } else {
    section.classList.add('hidden');
  }
}

/**
 * Show save status feedback
 * @param {string} message - Status message to display
 */
function showSaveStatus(message) {
  const statusEl = document.getElementById('save-status');
  if (!statusEl) return;

  statusEl.textContent = message;
  statusEl.classList.add('visible');

  // Hide after 2 seconds
  setTimeout(() => {
    statusEl.classList.remove('visible');
  }, 2000);
}

/**
 * Read current settings from UI controls
 * @returns {Object} Current UI settings
 */
function readUISettings() {
  const extensionMode = document.querySelector('input[name="extensionMode"]:checked')?.value
    || DEFAULT_SETTINGS.extensionMode;
  const popupDisplayMode = document.querySelector('input[name="popupDisplayMode"]:checked')?.value
    || DEFAULT_SETTINGS.popupDisplayMode;

  return { extensionMode, popupDisplayMode };
}

// ============================================
// EVENT HANDLERS
// ============================================

/**
 * Handle extension mode change
 */
function handleExtensionModeChange(event) {
  const mode = event.target.value;
  togglePopupDisplaySection(mode);

  const settings = readUISettings();
  saveSettings(settings);
  showSaveStatus('Settings saved');
}

/**
 * Handle popup display mode change
 */
function handlePopupDisplayModeChange() {
  const settings = readUISettings();
  saveSettings(settings);
  showSaveStatus('Settings saved');
}

/**
 * Handle reset to defaults
 */
function handleReset() {
  const defaults = resetSettings();
  applySettingsToUI(defaults);
  showSaveStatus('Reset to defaults');
}

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  // Load and apply settings
  const settings = await loadSettings();
  applySettingsToUI(settings);

  // Display version from manifest
  const manifest = chrome.runtime.getManifest();
  const versionEl = document.getElementById('version');
  if (versionEl) {
    versionEl.textContent = manifest.version || '1.0';
  }

  // Bind event listeners
  document.querySelectorAll('input[name="extensionMode"]').forEach((radio) => {
    radio.addEventListener('change', handleExtensionModeChange);
  });

  document.querySelectorAll('input[name="popupDisplayMode"]').forEach((radio) => {
    radio.addEventListener('change', handlePopupDisplayModeChange);
  });

  const resetBtn = document.getElementById('btn-reset');
  if (resetBtn) {
    resetBtn.addEventListener('click', handleReset);
  }
});
