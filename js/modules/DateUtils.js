/**
 * DateUtils - Date Management Utilities
 * Provides date formatting, validation, and utility functions for the Todo App
 */

/**
 * Format date for display in Japanese locale
 * @param {string|Date} date - Date to format
 * @param {Object} options - Formatting options
 * @returns {string} Formatted date string
 */
export function formatDate(date, options = {}) {
    if (!date) return '';

    try {
        const dateObj = date instanceof Date ? date : new Date(date);
        if (isNaN(dateObj.getTime())) return '';

        const defaultOptions = {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            ...options
        };

        return dateObj.toLocaleDateString('ja-JP', defaultOptions);
    } catch (error) {
        console.error('Error formatting date:', error);
        return '';
    }
}

/**
 * Format date for display with relative time (e.g., "今日", "明日", "昨日")
 * @param {string|Date} date - Date to format
 * @returns {string} Formatted date string
 */
export function formatRelativeDate(date) {
    if (!date) return '';

    try {
        const dateObj = date instanceof Date ? date : new Date(date);
        if (isNaN(dateObj.getTime())) return '';

        const today = new Date();
        const tomorrow = new Date(today);
        const yesterday = new Date(today);

        tomorrow.setDate(today.getDate() + 1);
        yesterday.setDate(today.getDate() - 1);

        // Reset time for comparison
        const dateOnly = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
        const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const tomorrowOnly = new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate());
        const yesterdayOnly = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate());

        if (dateOnly.getTime() === todayOnly.getTime()) {
            return '今日';
        } else if (dateOnly.getTime() === tomorrowOnly.getTime()) {
            return '明日';
        } else if (dateOnly.getTime() === yesterdayOnly.getTime()) {
            return '昨日';
        } else {
            // For other dates, show month and day
            return formatDate(dateObj, { month: 'short', day: 'numeric' });
        }
    } catch (error) {
        console.error('Error formatting relative date:', error);
        return '';
    }
}

/**
 * Format date with time
 * @param {string|Date} date - Date to format
 * @param {boolean} includeSeconds - Whether to include seconds
 * @returns {string} Formatted date and time string
 */
export function formatDateTime(date, includeSeconds = false) {
    if (!date) return '';

    try {
        const dateObj = date instanceof Date ? date : new Date(date);
        if (isNaN(dateObj.getTime())) return '';

        const timeOptions = {
            hour: '2-digit',
            minute: '2-digit'
        };

        if (includeSeconds) {
            timeOptions.second = '2-digit';
        }

        const dateStr = formatRelativeDate(dateObj);
        const timeStr = dateObj.toLocaleTimeString('ja-JP', timeOptions);

        return `${dateStr} ${timeStr}`;
    } catch (error) {
        console.error('Error formatting date time:', error);
        return '';
    }
}

/**
 * Get the number of days between two dates
 * @param {string|Date} date1 - First date
 * @param {string|Date} date2 - Second date (defaults to today)
 * @returns {number} Number of days (positive if date1 is later)
 */
export function getDaysDifference(date1, date2 = new Date()) {
    try {
        const d1 = date1 instanceof Date ? date1 : new Date(date1);
        const d2 = date2 instanceof Date ? date2 : new Date(date2);

        if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 0;

        const diffTime = d1.getTime() - d2.getTime();
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    } catch (error) {
        console.error('Error calculating days difference:', error);
        return 0;
    }
}

/**
 * Check if a date is today
 * @param {string|Date} date - Date to check
 * @returns {boolean} True if the date is today
 */
export function isToday(date) {
    if (!date) return false;

    try {
        const dateObj = date instanceof Date ? date : new Date(date);
        if (isNaN(dateObj.getTime())) return false;

        const today = new Date();
        return dateObj.toDateString() === today.toDateString();
    } catch (error) {
        console.error('Error checking if date is today:', error);
        return false;
    }
}

/**
 * Check if a date is tomorrow
 * @param {string|Date} date - Date to check
 * @returns {boolean} True if the date is tomorrow
 */
export function isTomorrow(date) {
    if (!date) return false;

    try {
        const dateObj = date instanceof Date ? date : new Date(date);
        if (isNaN(dateObj.getTime())) return false;

        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        return dateObj.toDateString() === tomorrow.toDateString();
    } catch (error) {
        console.error('Error checking if date is tomorrow:', error);
        return false;
    }
}

/**
 * Check if a date is in the past
 * @param {string|Date} date - Date to check
 * @returns {boolean} True if the date is in the past
 */
export function isOverdue(date) {
    if (!date) return false;

    try {
        const dateObj = date instanceof Date ? date : new Date(date);
        if (isNaN(dateObj.getTime())) return false;

        const today = new Date();
        // Set both dates to start of day for accurate comparison
        const dateOnly = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
        const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());

        return dateOnly < todayOnly;
    } catch (error) {
        console.error('Error checking if date is overdue:', error);
        return false;
    }
}

/**
 * Check if a date is within the next week
 * @param {string|Date} date - Date to check
 * @returns {boolean} True if the date is within the next 7 days
 */
export function isUpcoming(date) {
    if (!date) return false;

    try {
        const dateObj = date instanceof Date ? date : new Date(date);
        if (isNaN(dateObj.getTime())) return false;

        const daysDiff = getDaysDifference(dateObj);
        return daysDiff > 0 && daysDiff <= 7;
    } catch (error) {
        console.error('Error checking if date is upcoming:', error);
        return false;
    }
}

/**
 * Get CSS class name based on due date status
 * @param {string|Date} dueDate - Due date to analyze
 * @returns {string} CSS class name
 */
export function getDueDateClass(dueDate) {
    if (!dueDate) return '';

    if (isOverdue(dueDate)) {
        return 'todo-due-date--overdue';
    } else if (isToday(dueDate)) {
        return 'todo-due-date--today';
    } else if (isUpcoming(dueDate)) {
        return 'todo-due-date--upcoming';
    }

    return '';
}

/**
 * Get status text for due date
 * @param {string|Date} dueDate - Due date to analyze
 * @returns {string} Status description
 */
export function getDueDateStatus(dueDate) {
    if (!dueDate) return '';

    if (isOverdue(dueDate)) {
        const daysPast = Math.abs(getDaysDifference(dueDate));
        return daysPast === 1 ? '1日遅れ' : `${daysPast}日遅れ`;
    } else if (isToday(dueDate)) {
        return '今日期限';
    } else if (isTomorrow(dueDate)) {
        return '明日期限';
    } else if (isUpcoming(dueDate)) {
        const daysLeft = getDaysDifference(dueDate);
        return `あと${daysLeft}日`;
    }

    return '';
}

/**
 * Parse and validate a date string
 * @param {string} dateString - Date string to parse
 * @returns {Date|null} Parsed date or null if invalid
 */
export function parseDate(dateString) {
    if (!dateString || typeof dateString !== 'string') return null;

    try {
        const date = new Date(dateString);
        return isNaN(date.getTime()) ? null : date;
    } catch (error) {
        console.error('Error parsing date:', error);
        return null;
    }
}

/**
 * Convert date to ISO string format for storage
 * @param {string|Date} date - Date to convert
 * @returns {string|null} ISO string or null if invalid
 */
export function toISOString(date) {
    if (!date) return null;

    try {
        const dateObj = date instanceof Date ? date : new Date(date);
        return isNaN(dateObj.getTime()) ? null : dateObj.toISOString();
    } catch (error) {
        console.error('Error converting to ISO string:', error);
        return null;
    }
}

/**
 * Convert date to input date format (YYYY-MM-DD)
 * @param {string|Date} date - Date to convert
 * @returns {string} Date in YYYY-MM-DD format
 */
export function toInputDateFormat(date) {
    if (!date) return '';

    try {
        const dateObj = date instanceof Date ? date : new Date(date);
        if (isNaN(dateObj.getTime())) return '';

        return dateObj.toISOString().split('T')[0];
    } catch (error) {
        console.error('Error converting to input date format:', error);
        return '';
    }
}

/**
 * Get the start of day for a given date
 * @param {string|Date} date - Date to process
 * @returns {Date|null} Start of day or null if invalid
 */
export function getStartOfDay(date = new Date()) {
    try {
        const dateObj = date instanceof Date ? date : new Date(date);
        if (isNaN(dateObj.getTime())) return null;

        return new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
    } catch (error) {
        console.error('Error getting start of day:', error);
        return null;
    }
}

/**
 * Get the end of day for a given date
 * @param {string|Date} date - Date to process
 * @returns {Date|null} End of day or null if invalid
 */
export function getEndOfDay(date = new Date()) {
    try {
        const dateObj = date instanceof Date ? date : new Date(date);
        if (isNaN(dateObj.getTime())) return null;

        return new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), 23, 59, 59, 999);
    } catch (error) {
        console.error('Error getting end of day:', error);
        return null;
    }
}

/**
 * Add days to a date
 * @param {string|Date} date - Base date
 * @param {number} days - Number of days to add
 * @returns {Date|null} New date or null if invalid
 */
export function addDays(date, days) {
    try {
        const dateObj = date instanceof Date ? date : new Date(date);
        if (isNaN(dateObj.getTime())) return null;

        const newDate = new Date(dateObj);
        newDate.setDate(newDate.getDate() + days);
        return newDate;
    } catch (error) {
        console.error('Error adding days to date:', error);
        return null;
    }
}

/**
 * Get a list of dates for the next N days
 * @param {number} days - Number of days
 * @param {string|Date} startDate - Starting date (defaults to today)
 * @returns {Array} Array of date objects
 */
export function getNextDays(days = 7, startDate = new Date()) {
    const dates = [];
    const start = startDate instanceof Date ? startDate : new Date(startDate);

    for (let i = 0; i < days; i++) {
        const date = addDays(start, i);
        if (date) {
            dates.push({
                date,
                formatted: formatRelativeDate(date),
                isToday: isToday(date),
                isTomorrow: isTomorrow(date)
            });
        }
    }

    return dates;
}

/**
 * Get week boundaries for a given date
 * @param {string|Date} date - Date within the week
 * @returns {Object} Week start and end dates
 */
export function getWeekBoundaries(date = new Date()) {
    try {
        const dateObj = date instanceof Date ? date : new Date(date);
        if (isNaN(dateObj.getTime())) return null;

        const start = new Date(dateObj);
        const day = start.getDay();
        const diff = start.getDate() - day; // Subtract days to get to Sunday

        start.setDate(diff);
        const end = new Date(start);
        end.setDate(start.getDate() + 6);

        return {
            start: getStartOfDay(start),
            end: getEndOfDay(end)
        };
    } catch (error) {
        console.error('Error getting week boundaries:', error);
        return null;
    }
}

/**
 * Get month boundaries for a given date
 * @param {string|Date} date - Date within the month
 * @returns {Object} Month start and end dates
 */
export function getMonthBoundaries(date = new Date()) {
    try {
        const dateObj = date instanceof Date ? date : new Date(date);
        if (isNaN(dateObj.getTime())) return null;

        const start = new Date(dateObj.getFullYear(), dateObj.getMonth(), 1);
        const end = new Date(dateObj.getFullYear(), dateObj.getMonth() + 1, 0, 23, 59, 59, 999);

        return {
            start,
            end
        };
    } catch (error) {
        console.error('Error getting month boundaries:', error);
        return null;
    }
}

/**
 * Check if a date falls within a date range
 * @param {string|Date} date - Date to check
 * @param {string|Date} startDate - Range start
 * @param {string|Date} endDate - Range end
 * @returns {boolean} True if date is within range
 */
export function isDateInRange(date, startDate, endDate) {
    try {
        const d = date instanceof Date ? date : new Date(date);
        const start = startDate instanceof Date ? startDate : new Date(startDate);
        const end = endDate instanceof Date ? endDate : new Date(endDate);

        if (isNaN(d.getTime()) || isNaN(start.getTime()) || isNaN(end.getTime())) {
            return false;
        }

        return d >= start && d <= end;
    } catch (error) {
        console.error('Error checking if date is in range:', error);
        return false;
    }
}

/**
 * Get human-readable time ago string
 * @param {string|Date} date - Date to compare
 * @returns {string} Human-readable time difference
 */
export function timeAgo(date) {
    if (!date) return '';

    try {
        const dateObj = date instanceof Date ? date : new Date(date);
        if (isNaN(dateObj.getTime())) return '';

        const now = new Date();
        const diffMs = now - dateObj;
        const diffSecs = Math.floor(diffMs / 1000);
        const diffMins = Math.floor(diffSecs / 60);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);

        if (diffDays > 0) {
            return `${diffDays}日前`;
        } else if (diffHours > 0) {
            return `${diffHours}時間前`;
        } else if (diffMins > 0) {
            return `${diffMins}分前`;
        } else {
            return 'たった今';
        }
    } catch (error) {
        console.error('Error calculating time ago:', error);
        return '';
    }
}

/**
 * Validate that a date is not in the past (for due dates)
 * @param {string|Date} date - Date to validate
 * @returns {boolean} True if date is valid for use as due date
 */
export function isValidDueDate(date) {
    if (!date) return true; // Allow null/empty due dates

    try {
        const dateObj = date instanceof Date ? date : new Date(date);
        if (isNaN(dateObj.getTime())) return false;

        // Allow dates from today onwards
        const today = getStartOfDay();
        const dueDateStart = getStartOfDay(dateObj);

        return dueDateStart >= today;
    } catch (error) {
        console.error('Error validating due date:', error);
        return false;
    }
}