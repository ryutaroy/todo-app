/**
 * CategoryManager - Category Management System
 * Handles CRUD operations for todo categories
 */

import { getItem, setItem, STORAGE_KEYS } from '../utils/storage.js';

export class CategoryManager {
    constructor() {
        this.categories = [];
        this.observers = new Set();

        // Load categories from storage
        this.loadFromStorage();

        // Bind methods to preserve context
        this.addCategory = this.addCategory.bind(this);
        this.updateCategory = this.updateCategory.bind(this);
        this.deleteCategory = this.deleteCategory.bind(this);
    }

    /**
     * Add an observer to be notified of category changes
     * @param {Function} observer - Observer function
     */
    addObserver(observer) {
        if (typeof observer === 'function') {
            this.observers.add(observer);
        }
    }

    /**
     * Remove an observer
     * @param {Function} observer - Observer function to remove
     */
    removeObserver(observer) {
        this.observers.delete(observer);
    }

    /**
     * Notify all observers of category changes
     * @param {string} type - Type of change (add, update, delete, etc.)
     * @param {*} data - Changed data
     */
    notifyObservers(type, data) {
        this.observers.forEach(observer => {
            try {
                observer({ type, data, timestamp: Date.now() });
            } catch (error) {
                console.error('Category observer error:', error);
            }
        });
    }

    /**
     * Load categories from storage
     */
    loadFromStorage() {
        try {
            this.categories = getItem(STORAGE_KEYS.CATEGORIES, []);

            // Validate and clean loaded data
            this.categories = this.categories.filter(this.isValidCategory).map(this.normalizeCategory);

            console.log(`Loaded ${this.categories.length} categories`);
        } catch (error) {
            console.error('Failed to load categories from storage:', error);
            this.categories = [];
        }
    }

    /**
     * Save categories to storage
     */
    saveToStorage() {
        try {
            const success = setItem(STORAGE_KEYS.CATEGORIES, this.categories);
            if (!success) {
                console.error('Failed to save categories to storage');
            }
            return success;
        } catch (error) {
            console.error('Error saving categories to storage:', error);
            return false;
        }
    }

    /**
     * Validate category object structure
     * @param {Object} category - Category object to validate
     * @returns {boolean} True if valid
     */
    isValidCategory(category) {
        return (
            category &&
            typeof category === 'object' &&
            typeof category.id === 'string' &&
            typeof category.name === 'string' &&
            category.name.trim().length > 0 &&
            (category.color === undefined || typeof category.color === 'string') &&
            (category.createdAt === undefined || typeof category.createdAt === 'string')
        );
    }

    /**
     * Normalize category object to ensure consistent structure
     * @param {Object} category - Category object to normalize
     * @returns {Object} Normalized category
     */
    normalizeCategory(category) {
        const now = new Date().toISOString();

        return {
            id: category.id,
            name: category.name.trim(),
            color: category.color || '#3b82f6',
            createdAt: category.createdAt || now
        };
    }

    /**
     * Generate a unique ID for categories
     * @returns {string} Unique identifier
     */
    generateId() {
        // Use crypto.randomUUID() if available in secure context
        try {
            if (typeof crypto !== 'undefined' && crypto.randomUUID && window.isSecureContext) {
                return crypto.randomUUID();
            }
        } catch (error) {
            console.warn('crypto.randomUUID not available, using fallback');
        }

        // Fallback for HTTP or older browsers
        return `cat_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    }

    /**
     * Validate color format
     * @param {string} color - Color string to validate
     * @returns {boolean} True if valid
     */
    isValidColor(color) {
        if (!color || typeof color !== 'string') return false;

        // Check for hex color format (#rrggbb or #rgb)
        const hexPattern = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
        return hexPattern.test(color);
    }

    /**
     * Add a new category
     * @param {string} name - Category name
     * @param {string} color - Category color (optional)
     * @returns {Object|null} Created category or null if failed
     */
    addCategory(name, color = '#3b82f6') {
        try {
            // Validate name
            if (!name || typeof name !== 'string' || !name.trim()) {
                throw new Error('Category name is required');
            }

            const trimmedName = name.trim();

            if (trimmedName.length > 30) {
                throw new Error('Category name must be 30 characters or less');
            }

            // Check for duplicate names (case-insensitive)
            if (this.categories.some(cat => cat.name.toLowerCase() === trimmedName.toLowerCase())) {
                throw new Error('Category name already exists');
            }

            // Validate color
            if (!this.isValidColor(color)) {
                console.warn('Invalid color format, using default color');
                color = '#3b82f6';
            }

            const newCategory = this.normalizeCategory({
                id: this.generateId(),
                name: trimmedName,
                color: color,
                createdAt: new Date().toISOString()
            });

            // Add to array
            this.categories.push(newCategory);

            // Save to storage
            if (this.saveToStorage()) {
                this.notifyObservers('category:add', newCategory);
                console.log('Category added successfully:', newCategory.name);
                return newCategory;
            } else {
                // Rollback if save failed
                this.categories.pop();
                throw new Error('Failed to save category');
            }
        } catch (error) {
            console.error('Failed to add category:', error.message);
            return null;
        }
    }

    /**
     * Update an existing category
     * @param {string} id - Category ID
     * @param {Object} updates - Updates to apply
     * @returns {Object|null} Updated category or null if failed
     */
    updateCategory(id, updates) {
        try {
            const index = this.categories.findIndex(category => category.id === id);
            if (index === -1) {
                throw new Error('Category not found');
            }

            const originalCategory = { ...this.categories[index] };
            const updatedCategory = { ...originalCategory };

            // Apply updates with validation
            if (updates.name !== undefined) {
                if (!updates.name || typeof updates.name !== 'string' || !updates.name.trim()) {
                    throw new Error('Category name cannot be empty');
                }

                const trimmedName = updates.name.trim();

                if (trimmedName.length > 30) {
                    throw new Error('Category name must be 30 characters or less');
                }

                // Check for duplicate names (exclude current category)
                if (this.categories.some((cat, idx) =>
                    idx !== index && cat.name.toLowerCase() === trimmedName.toLowerCase())) {
                    throw new Error('Category name already exists');
                }

                updatedCategory.name = trimmedName;
            }

            if (updates.color !== undefined) {
                if (!this.isValidColor(updates.color)) {
                    console.warn('Invalid color format, keeping original color');
                } else {
                    updatedCategory.color = updates.color;
                }
            }

            // Normalize the updated category
            const normalizedCategory = this.normalizeCategory(updatedCategory);

            // Update in array
            this.categories[index] = normalizedCategory;

            // Save to storage
            if (this.saveToStorage()) {
                this.notifyObservers('category:update', {
                    original: originalCategory,
                    updated: normalizedCategory
                });
                console.log('Category updated successfully:', normalizedCategory.name);
                return normalizedCategory;
            } else {
                // Rollback if save failed
                this.categories[index] = originalCategory;
                throw new Error('Failed to save updated category');
            }
        } catch (error) {
            console.error('Failed to update category:', error.message);
            return null;
        }
    }

    /**
     * Delete a category
     * @param {string} id - Category ID
     * @returns {boolean} True if deleted successfully
     */
    deleteCategory(id) {
        try {
            const index = this.categories.findIndex(category => category.id === id);
            if (index === -1) {
                throw new Error('Category not found');
            }

            const deletedCategory = this.categories[index];

            // Remove from array
            this.categories.splice(index, 1);

            // Save to storage
            if (this.saveToStorage()) {
                this.notifyObservers('category:delete', deletedCategory);
                console.log('Category deleted successfully:', deletedCategory.name);
                return true;
            } else {
                // Rollback if save failed
                this.categories.splice(index, 0, deletedCategory);
                throw new Error('Failed to save after deletion');
            }
        } catch (error) {
            console.error('Failed to delete category:', error.message);
            return false;
        }
    }

    /**
     * Get category by ID
     * @param {string} id - Category ID
     * @returns {Object|null} Category or null if not found
     */
    getCategoryById(id) {
        return this.categories.find(category => category.id === id) || null;
    }

    /**
     * Get category by name (case-insensitive)
     * @param {string} name - Category name
     * @returns {Object|null} Category or null if not found
     */
    getCategoryByName(name) {
        if (!name) return null;
        return this.categories.find(category =>
            category.name.toLowerCase() === name.toLowerCase()
        ) || null;
    }

    /**
     * Get all categories
     * @param {Object} options - Filter options
     * @returns {Array} Array of categories
     */
    getCategories(options = {}) {
        let filteredCategories = [...this.categories];

        // Sort categories
        if (options.sortBy) {
            filteredCategories.sort((a, b) => {
                switch (options.sortBy) {
                    case 'name':
                        return a.name.localeCompare(b.name);

                    case 'color':
                        return a.color.localeCompare(b.color);

                    case 'createdAt':
                    default:
                        const aDate = new Date(a.createdAt);
                        const bDate = new Date(b.createdAt);
                        return options.sortOrder === 'asc' ? aDate - bDate : bDate - aDate;
                }
            });
        } else {
            // Default sort by name
            filteredCategories.sort((a, b) => a.name.localeCompare(b.name));
        }

        return filteredCategories;
    }

    /**
     * Check if a category is in use by any todos
     * @param {string} categoryId - Category ID
     * @param {Array} todos - Array of todos to check against
     * @returns {boolean} True if category is in use
     */
    isCategoryInUse(categoryId, todos = []) {
        return todos.some(todo => todo.category === categoryId);
    }

    /**
     * Get usage count for a category
     * @param {string} categoryId - Category ID
     * @param {Array} todos - Array of todos to check against
     * @returns {number} Number of todos using this category
     */
    getCategoryUsageCount(categoryId, todos = []) {
        return todos.filter(todo => todo.category === categoryId).length;
    }

    /**
     * Get categories with usage counts
     * @param {Array} todos - Array of todos for counting
     * @returns {Array} Categories with usage counts
     */
    getCategoriesWithUsage(todos = []) {
        return this.categories.map(category => ({
            ...category,
            usageCount: this.getCategoryUsageCount(category.id, todos)
        }));
    }

    /**
     * Get unused categories
     * @param {Array} todos - Array of todos to check against
     * @returns {Array} Array of unused categories
     */
    getUnusedCategories(todos = []) {
        return this.categories.filter(category =>
            !this.isCategoryInUse(category.id, todos)
        );
    }

    /**
     * Delete all unused categories
     * @param {Array} todos - Array of todos to check against
     * @returns {number} Number of categories deleted
     */
    deleteUnusedCategories(todos = []) {
        const unusedCategories = this.getUnusedCategories(todos);
        let deletedCount = 0;

        unusedCategories.forEach(category => {
            if (this.deleteCategory(category.id)) {
                deletedCount++;
            }
        });

        return deletedCount;
    }

    /**
     * Clear all categories (for data reset)
     * @returns {boolean} True if successful
     */
    clearAllCategories() {
        try {
            const originalCategories = [...this.categories];
            this.categories = [];

            if (this.saveToStorage()) {
                this.notifyObservers('categories:clear', { count: originalCategories.length });
                console.log('All categories cleared');
                return true;
            } else {
                // Rollback if save failed
                this.categories = originalCategories;
                throw new Error('Failed to save after clearing categories');
            }
        } catch (error) {
            console.error('Failed to clear categories:', error.message);
            return false;
        }
    }

    /**
     * Import categories from an array
     * @param {Array} categoriesToImport - Array of category objects
     * @returns {number} Number of categories successfully imported
     */
    importCategories(categoriesToImport) {
        if (!Array.isArray(categoriesToImport)) {
            console.error('Import data must be an array');
            return 0;
        }

        let importedCount = 0;
        const existingNames = this.categories.map(cat => cat.name.toLowerCase());

        categoriesToImport.forEach(categoryData => {
            // Skip if invalid or duplicate name
            if (!this.isValidCategory(categoryData) ||
                existingNames.includes(categoryData.name.toLowerCase())) {
                return;
            }

            // Create new category with new ID
            const newCategory = this.normalizeCategory({
                id: this.generateId(),
                name: categoryData.name,
                color: categoryData.color || '#3b82f6',
                createdAt: new Date().toISOString()
            });

            this.categories.push(newCategory);
            existingNames.push(newCategory.name.toLowerCase());
            importedCount++;
        });

        // Save if any categories were imported
        if (importedCount > 0) {
            this.saveToStorage();
            this.notifyObservers('categories:import', { count: importedCount });
            console.log(`Imported ${importedCount} categories`);
        }

        return importedCount;
    }

    /**
     * Export all categories
     * @returns {Array} Array of category objects
     */
    exportCategories() {
        return this.categories.map(category => ({
            ...category,
            exportDate: new Date().toISOString()
        }));
    }

    /**
     * Get category statistics
     * @param {Array} todos - Array of todos for statistics
     * @returns {Object} Category statistics
     */
    getCategoryStats(todos = []) {
        const totalCategories = this.categories.length;
        const usedCategories = this.categories.filter(cat =>
            this.isCategoryInUse(cat.id, todos)
        ).length;
        const unusedCategories = totalCategories - usedCategories;

        return {
            total: totalCategories,
            used: usedCategories,
            unused: unusedCategories,
            usageRate: totalCategories > 0 ? Math.round((usedCategories / totalCategories) * 100) : 0
        };
    }

    /**
     * Get the most popular categories
     * @param {Array} todos - Array of todos for counting
     * @param {number} limit - Maximum number of categories to return
     * @returns {Array} Most popular categories with usage counts
     */
    getPopularCategories(todos = [], limit = 5) {
        const categoriesWithUsage = this.getCategoriesWithUsage(todos);

        return categoriesWithUsage
            .filter(cat => cat.usageCount > 0)
            .sort((a, b) => b.usageCount - a.usageCount)
            .slice(0, limit);
    }
}