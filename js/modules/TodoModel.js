/**
 * TodoModel - Data Management Layer
 * Handles CRUD operations, data validation, and persistence for todos
 */

import { getItem, setItem, STORAGE_KEYS } from '../utils/storage.js';

export class TodoModel {
    constructor() {
        this.todos = [];
        this.categories = [];
        this.observers = new Set();

        // Load data from storage
        this.loadFromStorage();

        // Bind methods to preserve context
        this.addTodo = this.addTodo.bind(this);
        this.updateTodo = this.updateTodo.bind(this);
        this.deleteTodo = this.deleteTodo.bind(this);
        this.toggleComplete = this.toggleComplete.bind(this);
    }

    /**
     * Add an observer to be notified of data changes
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
     * Notify all observers of data changes
     * @param {string} type - Type of change (add, update, delete, etc.)
     * @param {*} data - Changed data
     */
    notifyObservers(type, data) {
        this.observers.forEach(observer => {
            try {
                observer({ type, data, timestamp: Date.now() });
            } catch (error) {
                console.error('Observer error:', error);
            }
        });
    }

    /**
     * Load todos from storage
     */
    loadFromStorage() {
        try {
            this.todos = getItem(STORAGE_KEYS.TODOS, []);
            this.categories = getItem(STORAGE_KEYS.CATEGORIES, []);

            // Validate and clean loaded data
            this.todos = this.todos.filter(this.isValidTodo).map(this.normalizeTodo);
            this.categories = this.categories.filter(this.isValidCategory);

            console.log(`Loaded ${this.todos.length} todos and ${this.categories.length} categories`);
        } catch (error) {
            console.error('Failed to load data from storage:', error);
            this.todos = [];
            this.categories = [];
        }
    }

    /**
     * Save todos to storage
     */
    saveToStorage() {
        try {
            const success = setItem(STORAGE_KEYS.TODOS, this.todos);
            if (!success) {
                console.error('Failed to save todos to storage');
                // Could implement fallback or retry logic here
            }
            return success;
        } catch (error) {
            console.error('Error saving to storage:', error);
            return false;
        }
    }

    /**
     * Validate todo object structure
     * @param {Object} todo - Todo object to validate
     * @returns {boolean} True if valid
     */
    isValidTodo(todo) {
        return (
            todo &&
            typeof todo === 'object' &&
            typeof todo.id === 'string' &&
            typeof todo.title === 'string' &&
            todo.title.trim().length > 0 &&
            typeof todo.completed === 'boolean' &&
            (todo.createdAt === undefined || typeof todo.createdAt === 'string') &&
            (todo.updatedAt === undefined || typeof todo.updatedAt === 'string')
        );
    }

    /**
     * Normalize todo object to ensure consistent structure
     * @param {Object} todo - Todo object to normalize
     * @returns {Object} Normalized todo
     */
    normalizeTodo(todo) {
        const now = new Date().toISOString();

        return {
            id: todo.id,
            title: todo.title.trim(),
            description: (todo.description || '').trim(),
            completed: Boolean(todo.completed),
            category: todo.category || null,
            dueDate: todo.dueDate || null,
            createdAt: todo.createdAt || now,
            updatedAt: todo.updatedAt || now
        };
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
            category.name.trim().length > 0
        );
    }

    /**
     * Generate a unique ID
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
        return `todo_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    }

    /**
     * Add a new todo
     * @param {Object} todoData - Todo data
     * @returns {Object|null} Created todo or null if failed
     */
    addTodo(todoData) {
        try {
            // Validate required fields
            if (!todoData.title || typeof todoData.title !== 'string' || !todoData.title.trim()) {
                throw new Error('Todo title is required');
            }

            // Validate category if provided
            if (todoData.category && !this.categories.some(cat => cat.id === todoData.category)) {
                console.warn('Invalid category specified, setting to null');
                todoData.category = null;
            }

            // Validate due date if provided
            if (todoData.dueDate) {
                const dueDate = new Date(todoData.dueDate);
                if (isNaN(dueDate.getTime())) {
                    console.warn('Invalid due date specified, setting to null');
                    todoData.dueDate = null;
                } else {
                    todoData.dueDate = dueDate.toISOString();
                }
            }

            const now = new Date().toISOString();
            const newTodo = this.normalizeTodo({
                id: this.generateId(),
                title: todoData.title,
                description: todoData.description || '',
                completed: false,
                category: todoData.category || null,
                dueDate: todoData.dueDate || null,
                createdAt: now,
                updatedAt: now
            });

            // Add to array
            this.todos.unshift(newTodo); // Add to beginning for newest-first order

            // Save to storage
            if (this.saveToStorage()) {
                this.notifyObservers('todo:add', newTodo);
                console.log('Todo added successfully:', newTodo.title);
                return newTodo;
            } else {
                // Rollback if save failed
                this.todos.shift();
                throw new Error('Failed to save todo');
            }
        } catch (error) {
            console.error('Failed to add todo:', error.message);
            return null;
        }
    }

    /**
     * Update an existing todo
     * @param {string} id - Todo ID
     * @param {Object} updates - Updates to apply
     * @returns {Object|null} Updated todo or null if failed
     */
    updateTodo(id, updates) {
        try {
            const index = this.todos.findIndex(todo => todo.id === id);
            if (index === -1) {
                throw new Error('Todo not found');
            }

            const originalTodo = { ...this.todos[index] };
            const updatedTodo = { ...originalTodo };

            // Apply updates with validation
            if (updates.title !== undefined) {
                if (!updates.title || typeof updates.title !== 'string' || !updates.title.trim()) {
                    throw new Error('Todo title cannot be empty');
                }
                updatedTodo.title = updates.title.trim();
            }

            if (updates.description !== undefined) {
                updatedTodo.description = (updates.description || '').trim();
            }

            if (updates.completed !== undefined) {
                updatedTodo.completed = Boolean(updates.completed);
            }

            if (updates.category !== undefined) {
                if (updates.category && !this.categories.some(cat => cat.id === updates.category)) {
                    console.warn('Invalid category specified, setting to null');
                    updatedTodo.category = null;
                } else {
                    updatedTodo.category = updates.category;
                }
            }

            if (updates.dueDate !== undefined) {
                if (updates.dueDate) {
                    const dueDate = new Date(updates.dueDate);
                    if (isNaN(dueDate.getTime())) {
                        console.warn('Invalid due date specified, keeping original');
                    } else {
                        updatedTodo.dueDate = dueDate.toISOString();
                    }
                } else {
                    updatedTodo.dueDate = null;
                }
            }

            // Update timestamp
            updatedTodo.updatedAt = new Date().toISOString();

            // Normalize the updated todo
            const normalizedTodo = this.normalizeTodo(updatedTodo);

            // Update in array
            this.todos[index] = normalizedTodo;

            // Save to storage
            if (this.saveToStorage()) {
                this.notifyObservers('todo:update', { original: originalTodo, updated: normalizedTodo });
                console.log('Todo updated successfully:', normalizedTodo.title);
                return normalizedTodo;
            } else {
                // Rollback if save failed
                this.todos[index] = originalTodo;
                throw new Error('Failed to save updated todo');
            }
        } catch (error) {
            console.error('Failed to update todo:', error.message);
            return null;
        }
    }

    /**
     * Delete a todo
     * @param {string} id - Todo ID
     * @returns {boolean} True if deleted successfully
     */
    deleteTodo(id) {
        try {
            const index = this.todos.findIndex(todo => todo.id === id);
            if (index === -1) {
                throw new Error('Todo not found');
            }

            const deletedTodo = this.todos[index];

            // Remove from array
            this.todos.splice(index, 1);

            // Save to storage
            if (this.saveToStorage()) {
                this.notifyObservers('todo:delete', deletedTodo);
                console.log('Todo deleted successfully:', deletedTodo.title);
                return true;
            } else {
                // Rollback if save failed
                this.todos.splice(index, 0, deletedTodo);
                throw new Error('Failed to save after deletion');
            }
        } catch (error) {
            console.error('Failed to delete todo:', error.message);
            return false;
        }
    }

    /**
     * Toggle todo completion status
     * @param {string} id - Todo ID
     * @returns {Object|null} Updated todo or null if failed
     */
    toggleComplete(id) {
        const todo = this.todos.find(t => t.id === id);
        if (!todo) {
            console.error('Todo not found for toggle');
            return null;
        }

        return this.updateTodo(id, { completed: !todo.completed });
    }

    /**
     * Get todo by ID
     * @param {string} id - Todo ID
     * @returns {Object|null} Todo or null if not found
     */
    getTodoById(id) {
        return this.todos.find(todo => todo.id === id) || null;
    }

    /**
     * Get all todos with optional filtering
     * @param {Object} options - Filter options
     * @returns {Array} Filtered todos
     */
    getTodos(options = {}) {
        let filteredTodos = [...this.todos];

        // Filter by completion status
        if (options.filter) {
            switch (options.filter) {
                case 'active':
                    filteredTodos = filteredTodos.filter(todo => !todo.completed);
                    break;
                case 'completed':
                    filteredTodos = filteredTodos.filter(todo => todo.completed);
                    break;
                case 'all':
                default:
                    // No filtering needed
                    break;
            }
        }

        // Filter by category
        if (options.category) {
            filteredTodos = filteredTodos.filter(todo => todo.category === options.category);
        }

        // Filter by search query
        if (options.search && options.search.trim()) {
            const query = options.search.trim().toLowerCase();
            filteredTodos = filteredTodos.filter(todo =>
                todo.title.toLowerCase().includes(query) ||
                todo.description.toLowerCase().includes(query)
            );
        }

        // Filter by due date range
        if (options.dueDateRange) {
            const now = new Date();
            filteredTodos = filteredTodos.filter(todo => {
                if (!todo.dueDate) return options.dueDateRange === 'none';

                const dueDate = new Date(todo.dueDate);
                const daysDiff = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));

                switch (options.dueDateRange) {
                    case 'overdue':
                        return daysDiff < 0;
                    case 'today':
                        return daysDiff === 0;
                    case 'tomorrow':
                        return daysDiff === 1;
                    case 'week':
                        return daysDiff >= 0 && daysDiff <= 7;
                    case 'month':
                        return daysDiff >= 0 && daysDiff <= 30;
                    default:
                        return true;
                }
            });
        }

        // Sort todos
        if (options.sortBy) {
            filteredTodos.sort((a, b) => {
                let aValue, bValue;

                switch (options.sortBy) {
                    case 'title':
                        aValue = a.title.toLowerCase();
                        bValue = b.title.toLowerCase();
                        return aValue.localeCompare(bValue);

                    case 'dueDate':
                        // Handle null due dates (put them at the end)
                        if (!a.dueDate && !b.dueDate) return 0;
                        if (!a.dueDate) return 1;
                        if (!b.dueDate) return -1;
                        aValue = new Date(a.dueDate);
                        bValue = new Date(b.dueDate);
                        return aValue - bValue;

                    case 'category':
                        aValue = a.category || '';
                        bValue = b.category || '';
                        return aValue.localeCompare(bValue);

                    case 'completed':
                        return a.completed === b.completed ? 0 : (a.completed ? 1 : -1);

                    case 'createdAt':
                    default:
                        aValue = new Date(a.createdAt);
                        bValue = new Date(b.createdAt);
                        // Default to newest first
                        return options.sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
                }
            });
        }

        return filteredTodos;
    }

    /**
     * Get todos count by status
     * @returns {Object} Count statistics
     */
    getTodoCounts() {
        const total = this.todos.length;
        const completed = this.todos.filter(todo => todo.completed).length;
        const active = total - completed;

        return {
            total,
            active,
            completed,
            completionRate: total > 0 ? Math.round((completed / total) * 100) : 0
        };
    }

    /**
     * Get overdue todos
     * @returns {Array} Overdue todos
     */
    getOverdueTodos() {
        const now = new Date();
        return this.todos.filter(todo => {
            if (!todo.dueDate || todo.completed) return false;
            return new Date(todo.dueDate) < now;
        });
    }

    /**
     * Get todos due today
     * @returns {Array} Todos due today
     */
    getTodosDueToday() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        return this.todos.filter(todo => {
            if (!todo.dueDate || todo.completed) return false;
            const dueDate = new Date(todo.dueDate);
            return dueDate >= today && dueDate < tomorrow;
        });
    }

    /**
     * Mark all todos as completed
     * @returns {number} Number of todos updated
     */
    markAllComplete() {
        const incompleteTodos = this.todos.filter(todo => !todo.completed);
        let updatedCount = 0;

        incompleteTodos.forEach(todo => {
            if (this.updateTodo(todo.id, { completed: true })) {
                updatedCount++;
            }
        });

        return updatedCount;
    }

    /**
     * Delete all completed todos
     * @returns {number} Number of todos deleted
     */
    deleteAllCompleted() {
        const completedTodos = this.todos.filter(todo => todo.completed);
        let deletedCount = 0;

        completedTodos.forEach(todo => {
            if (this.deleteTodo(todo.id)) {
                deletedCount++;
            }
        });

        return deletedCount;
    }

    /**
     * Clear all todos (for data reset)
     * @returns {boolean} True if successful
     */
    clearAllTodos() {
        try {
            const originalTodos = [...this.todos];
            this.todos = [];

            if (this.saveToStorage()) {
                this.notifyObservers('todos:clear', { count: originalTodos.length });
                console.log('All todos cleared');
                return true;
            } else {
                // Rollback if save failed
                this.todos = originalTodos;
                throw new Error('Failed to save after clearing todos');
            }
        } catch (error) {
            console.error('Failed to clear todos:', error.message);
            return false;
        }
    }
}