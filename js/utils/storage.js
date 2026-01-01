/**
 * localStorage Utilities
 * Provides safe and reliable localStorage operations with error handling
 * and graceful degradation for the Todo App
 */

// Storage keys for the todo application
export const STORAGE_KEYS = {
    TODOS: 'todoApp_todos',
    CATEGORIES: 'todoApp_categories',
    SETTINGS: 'todoApp_settings'
};

// Default settings
const DEFAULT_SETTINGS = {
    theme: 'light',
    defaultView: 'all',
    sortBy: 'createdAt',
    sortOrder: 'desc'
};

/**
 * Check if localStorage is available and functional
 * @returns {boolean} True if localStorage is available
 */
function isLocalStorageAvailable() {
    try {
        const testKey = '__localStorage_test__';
        const testValue = 'test';
        localStorage.setItem(testKey, testValue);
        const retrievedValue = localStorage.getItem(testKey);
        localStorage.removeItem(testKey);
        return retrievedValue === testValue;
    } catch (e) {
        console.warn('localStorage is not available:', e.message);
        return false;
    }
}

/**
 * Get available storage space in localStorage (approximate)
 * @returns {number} Available space in bytes (approximate)
 */
function getStorageSpace() {
    if (!isLocalStorageAvailable()) return 0;

    let total = 0;
    for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
            total += localStorage[key].length + key.length;
        }
    }

    // Most browsers limit localStorage to ~5-10MB
    // We'll assume 5MB limit for safety
    const limit = 5 * 1024 * 1024; // 5MB in bytes
    return Math.max(0, limit - total);
}

/**
 * Safely parse JSON data with error handling
 * @param {string} jsonString - JSON string to parse
 * @param {*} defaultValue - Default value if parsing fails
 * @returns {*} Parsed data or default value
 */
function safeJSONParse(jsonString, defaultValue = null) {
    try {
        return JSON.parse(jsonString);
    } catch (e) {
        console.error('Failed to parse JSON:', e.message);
        return defaultValue;
    }
}

/**
 * Safely stringify data with error handling
 * @param {*} data - Data to stringify
 * @returns {string|null} JSON string or null if failed
 */
function safeJSONStringify(data) {
    try {
        return JSON.stringify(data);
    } catch (e) {
        console.error('Failed to stringify data:', e.message);
        return null;
    }
}

/**
 * Set item in localStorage with error handling
 * @param {string} key - Storage key
 * @param {*} value - Value to store
 * @returns {boolean} True if successful
 */
export function setItem(key, value) {
    if (!isLocalStorageAvailable()) {
        console.warn('localStorage not available, data will not persist');
        return false;
    }

    const jsonString = safeJSONStringify(value);
    if (jsonString === null) {
        console.error('Failed to serialize data for storage');
        return false;
    }

    try {
        // Check if we have enough space
        const requiredSpace = jsonString.length + key.length;
        const availableSpace = getStorageSpace();

        if (requiredSpace > availableSpace) {
            console.warn('Not enough storage space available');
            // Try to free up space by removing old data
            cleanupOldData();

            // Check again after cleanup
            if (requiredSpace > getStorageSpace()) {
                console.error('Storage quota exceeded even after cleanup');
                return false;
            }
        }

        localStorage.setItem(key, jsonString);
        return true;
    } catch (e) {
        console.error('Failed to save to localStorage:', e.message);

        // Handle quota exceeded error
        if (e.name === 'QuotaExceededError') {
            console.warn('Storage quota exceeded, attempting cleanup...');
            cleanupOldData();

            try {
                localStorage.setItem(key, jsonString);
                return true;
            } catch (retryError) {
                console.error('Failed to save even after cleanup:', retryError.message);
            }
        }

        return false;
    }
}

/**
 * Get item from localStorage with error handling
 * @param {string} key - Storage key
 * @param {*} defaultValue - Default value if not found
 * @returns {*} Retrieved value or default
 */
export function getItem(key, defaultValue = null) {
    if (!isLocalStorageAvailable()) {
        return defaultValue;
    }

    try {
        const item = localStorage.getItem(key);
        if (item === null) {
            return defaultValue;
        }
        return safeJSONParse(item, defaultValue);
    } catch (e) {
        console.error('Failed to retrieve from localStorage:', e.message);
        return defaultValue;
    }
}

/**
 * Remove item from localStorage
 * @param {string} key - Storage key
 * @returns {boolean} True if successful
 */
export function removeItem(key) {
    if (!isLocalStorageAvailable()) {
        return false;
    }

    try {
        localStorage.removeItem(key);
        return true;
    } catch (e) {
        console.error('Failed to remove from localStorage:', e.message);
        return false;
    }
}

/**
 * Clear all todo app data from localStorage
 * @returns {boolean} True if successful
 */
export function clearAllData() {
    const keys = Object.values(STORAGE_KEYS);
    let success = true;

    keys.forEach(key => {
        if (!removeItem(key)) {
            success = false;
        }
    });

    return success;
}

/**
 * Get storage statistics
 * @returns {Object} Storage usage information
 */
export function getStorageInfo() {
    if (!isLocalStorageAvailable()) {
        return {
            available: false,
            usedSpace: 0,
            availableSpace: 0,
            totalKeys: 0,
            todoAppKeys: 0
        };
    }

    let usedSpace = 0;
    let totalKeys = 0;
    let todoAppKeys = 0;

    for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
            totalKeys++;
            usedSpace += localStorage[key].length + key.length;

            if (Object.values(STORAGE_KEYS).includes(key)) {
                todoAppKeys++;
            }
        }
    }

    return {
        available: true,
        usedSpace,
        availableSpace: getStorageSpace(),
        totalKeys,
        todoAppKeys
    };
}

/**
 * Clean up old or unused data to free storage space
 */
function cleanupOldData() {
    // Remove any keys that don't belong to our app
    // (Only if they look like temporary or old data)
    const keysToCheck = [];

    for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
            // Remove keys that look like temporary data or old todo apps
            if (key.startsWith('tmp_') ||
                key.startsWith('temp_') ||
                key.includes('old_todo') ||
                key.includes('backup_')) {
                keysToCheck.push(key);
            }
        }
    }

    keysToCheck.forEach(key => {
        try {
            localStorage.removeItem(key);
            console.log(`Cleaned up old data: ${key}`);
        } catch (e) {
            console.error(`Failed to clean up ${key}:`, e.message);
        }
    });
}

/**
 * Export all todo app data for backup
 * @returns {Object|null} All app data or null if failed
 */
export function exportAppData() {
    const todos = getItem(STORAGE_KEYS.TODOS, []);
    const categories = getItem(STORAGE_KEYS.CATEGORIES, []);
    const settings = getItem(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);

    return {
        todos,
        categories,
        settings,
        exportDate: new Date().toISOString(),
        version: '1.0.0'
    };
}

/**
 * Import todo app data from backup
 * @param {Object} data - Data to import
 * @returns {boolean} True if successful
 */
export function importAppData(data) {
    if (!data || typeof data !== 'object') {
        console.error('Invalid import data format');
        return false;
    }

    try {
        // Validate data structure
        const { todos = [], categories = [], settings = DEFAULT_SETTINGS } = data;

        // Validate todos array
        if (!Array.isArray(todos)) {
            console.error('Invalid todos format');
            return false;
        }

        // Validate categories array
        if (!Array.isArray(categories)) {
            console.error('Invalid categories format');
            return false;
        }

        // Create backup of current data
        const backup = exportAppData();

        // Try to import new data
        const success = (
            setItem(STORAGE_KEYS.TODOS, todos) &&
            setItem(STORAGE_KEYS.CATEGORIES, categories) &&
            setItem(STORAGE_KEYS.SETTINGS, settings)
        );

        if (!success) {
            console.error('Failed to import data, restoring backup...');
            // Restore backup
            setItem(STORAGE_KEYS.TODOS, backup.todos);
            setItem(STORAGE_KEYS.CATEGORIES, backup.categories);
            setItem(STORAGE_KEYS.SETTINGS, backup.settings);
            return false;
        }

        console.log('Data imported successfully');
        return true;
    } catch (e) {
        console.error('Failed to import data:', e.message);
        return false;
    }
}

/**
 * Generate a safe UUID for storage initialization
 */
function generateSafeUUID() {
    try {
        if (typeof crypto !== 'undefined' && crypto.randomUUID && window.isSecureContext) {
            return crypto.randomUUID();
        }
    } catch (error) {
        // Fall through to backup method
    }
    return `${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Initialize storage with default values if needed
 */
export function initializeStorage() {
    // Initialize todos if not present
    if (getItem(STORAGE_KEYS.TODOS) === null) {
        setItem(STORAGE_KEYS.TODOS, []);
    }

    // Initialize categories if not present
    if (getItem(STORAGE_KEYS.CATEGORIES) === null) {
        const defaultCategories = [
            {
                id: generateSafeUUID(),
                name: '仕事',
                color: '#3b82f6',
                createdAt: new Date().toISOString()
            },
            {
                id: generateSafeUUID(),
                name: '個人',
                color: '#10b981',
                createdAt: new Date().toISOString()
            },
            {
                id: generateSafeUUID(),
                name: '買い物',
                color: '#f59e0b',
                createdAt: new Date().toISOString()
            }
        ];
        setItem(STORAGE_KEYS.CATEGORIES, defaultCategories);
    }

    // Initialize settings if not present
    if (getItem(STORAGE_KEYS.SETTINGS) === null) {
        setItem(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    }
}

/**
 * Watch for storage changes from other tabs
 * @param {Function} callback - Callback function to handle storage changes
 */
export function watchStorageChanges(callback) {
    if (!isLocalStorageAvailable()) return;

    const handleStorageChange = (event) => {
        if (Object.values(STORAGE_KEYS).includes(event.key)) {
            const newValue = safeJSONParse(event.newValue);
            const oldValue = safeJSONParse(event.oldValue);

            callback({
                key: event.key,
                newValue,
                oldValue,
                url: event.url
            });
        }
    };

    window.addEventListener('storage', handleStorageChange);

    // Return function to remove listener
    return () => {
        window.removeEventListener('storage', handleStorageChange);
    };
}

// Initialize storage when module loads
initializeStorage();