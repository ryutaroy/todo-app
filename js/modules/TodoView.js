/**
 * TodoView - UI Rendering Layer
 * Handles DOM manipulation and UI updates for the Todo App
 */

export class TodoView {
    constructor() {
        // Initialize DOM elements
        this.initializeElements();

        // Bind methods to preserve context
        this.renderTodos = this.renderTodos.bind(this);
        this.renderCategories = this.renderCategories.bind(this);
        this.updateStats = this.updateStats.bind(this);
        this.showError = this.showError.bind(this);
        this.clearError = this.clearError.bind(this);
    }

    /**
     * Initialize DOM element references
     */
    initializeElements() {
        // Forms
        this.todoForm = document.getElementById('todoForm');
        this.categoryForm = document.getElementById('categoryForm');
        this.editForm = document.getElementById('editForm');

        // Input fields
        this.todoTitle = document.getElementById('todoTitle');
        this.todoDescription = document.getElementById('todoDescription');
        this.todoCategory = document.getElementById('todoCategory');
        this.todoDueDate = document.getElementById('todoDueDate');

        this.categoryName = document.getElementById('categoryName');
        this.categoryColor = document.getElementById('categoryColor');

        this.editTitle = document.getElementById('editTitle');
        this.editDescription = document.getElementById('editDescription');
        this.editCategory = document.getElementById('editCategory');
        this.editDueDate = document.getElementById('editDueDate');

        // Lists and containers
        this.todoList = document.getElementById('todoList');
        this.categoriesList = document.getElementById('categoriesList');

        // Filters and search
        this.filterButtons = document.querySelectorAll('.filter-btn');
        this.searchInput = document.getElementById('searchInput');
        this.sortSelect = document.getElementById('sortSelect');

        // Counts and stats
        this.countAll = document.getElementById('count-all');
        this.countActive = document.getElementById('count-active');
        this.countCompleted = document.getElementById('count-completed');
        this.totalCount = document.getElementById('totalCount');
        this.completionRate = document.getElementById('completionRate');

        // States
        this.emptyState = document.getElementById('emptyState');
        this.loadingState = document.getElementById('loadingState');

        // Verify critical elements are found
        if (!this.emptyState) {
            console.warn('Empty state element not found');
        }
        if (!this.todoList) {
            console.warn('Todo list element not found');
        }

        // Modal
        this.editModal = document.getElementById('editModal');
        this.modalOverlay = document.getElementById('modalOverlay');
        this.closeEditModal = document.getElementById('closeEditModal');
        this.cancelEdit = document.getElementById('cancelEdit');

        // Bulk actions
        this.markAllComplete = document.getElementById('markAllComplete');
        this.deleteCompleted = document.getElementById('deleteCompleted');

        // Error display
        this.titleError = document.getElementById('titleError');

        // Track current editing todo
        this.currentEditingTodo = null;
    }

    /**
     * Show loading state
     */
    showLoading() {
        if (this.loadingState) {
            this.loadingState.hidden = false;
        }
        if (this.emptyState) {
            this.emptyState.hidden = true;
        }
        if (this.todoList) {
            this.todoList.style.display = 'none';
        }
    }

    /**
     * Hide loading state
     */
    hideLoading() {
        if (this.loadingState) {
            this.loadingState.hidden = true;
        }
        if (this.todoList) {
            this.todoList.style.display = '';  // Reset to CSS default
        }
    }

    /**
     * Show empty state
     */
    showEmptyState() {
        if (this.emptyState) {
            this.emptyState.hidden = false;
        }
        if (this.todoList) {
            this.todoList.style.display = 'none';
        }
        this.hideLoading();
    }

    /**
     * Hide empty state
     */
    hideEmptyState() {
        if (this.emptyState) {
            this.emptyState.hidden = true;
        }
        if (this.todoList) {
            this.todoList.style.display = '';  // Reset to CSS default
        }
    }

    /**
     * Show error message
     * @param {string} message - Error message
     * @param {HTMLElement} container - Error container element
     */
    showError(message, container = this.titleError) {
        if (container) {
            container.textContent = message;
            container.style.display = 'block';
        }
    }

    /**
     * Clear error message
     * @param {HTMLElement} container - Error container element
     */
    clearError(container = this.titleError) {
        if (container) {
            container.textContent = '';
            container.style.display = 'none';
        }
    }

    /**
     * Format date for display
     * @param {string} dateString - ISO date string
     * @returns {string} Formatted date
     */
    formatDate(dateString) {
        if (!dateString) return '';

        const date = new Date(dateString);
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        // Reset time for comparison
        const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const tomorrowOnly = new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate());

        if (dateOnly.getTime() === todayOnly.getTime()) {
            return '今日';
        } else if (dateOnly.getTime() === tomorrowOnly.getTime()) {
            return '明日';
        } else {
            return date.toLocaleDateString('ja-JP', {
                month: 'short',
                day: 'numeric'
            });
        }
    }

    /**
     * Get due date class for styling
     * @param {string} dueDate - ISO date string
     * @returns {string} CSS class name
     */
    getDueDateClass(dueDate) {
        if (!dueDate) return '';

        const now = new Date();
        const due = new Date(dueDate);
        const diffHours = (due - now) / (1000 * 60 * 60);

        if (diffHours < 0) {
            return 'todo-due-date--overdue';
        } else if (diffHours < 24) {
            return 'todo-due-date--today';
        } else if (diffHours < 168) { // 7 days
            return 'todo-due-date--upcoming';
        }

        return '';
    }

    /**
     * Create todo item HTML
     * @param {Object} todo - Todo object
     * @param {Array} categories - Available categories
     * @returns {string} HTML string
     */
    createTodoItemHTML(todo, categories) {
        const category = categories.find(cat => cat.id === todo.category);
        const dueDateClass = this.getDueDateClass(todo.dueDate);
        const formattedDate = this.formatDate(todo.dueDate);

        return `
            <li class="todo-item ${todo.completed ? 'todo-item--completed' : ''} ${dueDateClass ? 'todo-item--overdue' : ''}"
                data-id="${todo.id}"
                role="listitem">

                <button class="todo-checkbox ${todo.completed ? 'todo-checkbox--checked' : ''}"
                        aria-label="${todo.completed ? 'Mark as incomplete' : 'Mark as complete'}"
                        data-action="toggle">
                </button>

                <div class="todo-content">
                    <h3 class="todo-title">${this.escapeHTML(todo.title)}</h3>

                    ${todo.description ? `
                        <p class="todo-description">${this.escapeHTML(todo.description)}</p>
                    ` : ''}

                    <div class="todo-meta">
                        ${category ? `
                            <span class="todo-category" style="background-color: ${category.color}20; color: ${category.color};">
                                <span class="todo-category-dot" style="background-color: ${category.color};"></span>
                                ${this.escapeHTML(category.name)}
                            </span>
                        ` : ''}

                        ${todo.dueDate ? `
                            <span class="todo-due-date ${dueDateClass}">
                                📅 ${formattedDate}
                            </span>
                        ` : ''}
                    </div>
                </div>

                <div class="todo-actions">
                    <button class="todo-action-btn todo-action-btn--edit"
                            aria-label="Edit todo"
                            data-action="edit"
                            title="編集">
                        ✏️
                    </button>
                    <button class="todo-action-btn todo-action-btn--delete"
                            aria-label="Delete todo"
                            data-action="delete"
                            title="削除">
                        🗑️
                    </button>
                </div>
            </li>
        `;
    }

    /**
     * Create category item HTML
     * @param {Object} category - Category object
     * @param {number} count - Todo count for this category
     * @returns {string} HTML string
     */
    createCategoryItemHTML(category, count) {
        return `
            <div class="category-item" data-id="${category.id}">
                <div class="category-info">
                    <span class="todo-category-dot" style="background-color: ${category.color};"></span>
                    <span class="category-name" title="${this.escapeHTML(category.name)}">${this.escapeHTML(category.name)}</span>
                    <span class="category-count">${count}</span>
                </div>
                <div class="category-actions">
                    <button class="category-action-btn category-action-btn--delete"
                            aria-label="Delete category"
                            data-action="delete"
                            title="削除">
                        ×
                    </button>
                </div>
            </div>
        `;
    }

    /**
     * Escape HTML to prevent XSS
     * @param {string} text - Text to escape
     * @returns {string} Escaped text
     */
    escapeHTML(text) {
        if (typeof text !== 'string') return '';

        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Render todos list
     * @param {Array} todos - Array of todo objects
     * @param {Array} categories - Array of category objects
     */
    renderTodos(todos, categories = []) {
        this.hideLoading();

        if (!todos || todos.length === 0) {
            this.showEmptyState();
            return;
        }

        this.hideEmptyState();

        const todosHTML = todos
            .map(todo => this.createTodoItemHTML(todo, categories))
            .join('');

        if (this.todoList) {
            this.todoList.innerHTML = todosHTML;

            // Add ARIA attributes for accessibility
            this.todoList.setAttribute('aria-live', 'polite');
            this.todoList.setAttribute('aria-label', `${todos.length}件のタスク`);
        }
    }

    /**
     * Render categories list
     * @param {Array} categories - Array of category objects
     * @param {Array} todos - Array of todos for counting
     */
    renderCategories(categories, todos = []) {
        if (!this.categoriesList) return;

        if (!categories || categories.length === 0) {
            this.categoriesList.innerHTML = '<p class="text-muted">カテゴリがありません</p>';
            return;
        }

        // Count todos per category
        const categoryCounts = categories.map(category => {
            const count = todos.filter(todo => todo.category === category.id).length;
            return { ...category, count };
        });

        const categoriesHTML = categoryCounts
            .map(category => this.createCategoryItemHTML(category, category.count))
            .join('');

        this.categoriesList.innerHTML = categoriesHTML;
    }

    /**
     * Update category select options
     * @param {Array} categories - Array of category objects
     */
    updateCategoryOptions(categories) {
        const selects = [this.todoCategory, this.editCategory];

        selects.forEach(select => {
            if (!select) return;

            const currentValue = select.value;

            // Clear existing options except the first one
            select.innerHTML = '<option value="">カテゴリなし</option>';

            // Add category options
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.id;
                option.textContent = category.name;
                select.appendChild(option);
            });

            // Restore selected value if it still exists
            if (currentValue && categories.some(cat => cat.id === currentValue)) {
                select.value = currentValue;
            }
        });
    }

    /**
     * Update filter button counts
     * @param {Object} counts - Count object {total, active, completed}
     */
    updateFilterCounts(counts) {
        if (this.countAll) this.countAll.textContent = counts.total;
        if (this.countActive) this.countActive.textContent = counts.active;
        if (this.countCompleted) this.countCompleted.textContent = counts.completed;
    }

    /**
     * Update statistics display
     * @param {Object} stats - Statistics object
     */
    updateStats(stats) {
        if (this.totalCount) this.totalCount.textContent = stats.total;
        if (this.completionRate) this.completionRate.textContent = `${stats.completionRate}%`;

        // Update bulk action button states
        if (this.markAllComplete) {
            this.markAllComplete.disabled = stats.active === 0;
        }

        if (this.deleteCompleted) {
            this.deleteCompleted.disabled = stats.completed === 0;
        }
    }

    /**
     * Set active filter button
     * @param {string} filter - Filter name ('all', 'active', 'completed')
     */
    setActiveFilter(filter) {
        this.filterButtons.forEach(btn => {
            const isActive = btn.dataset.filter === filter;
            btn.classList.toggle('filter-btn--active', isActive);
            btn.setAttribute('aria-pressed', isActive);
        });
    }

    /**
     * Clear todo form
     */
    clearTodoForm() {
        if (this.todoForm) {
            this.todoForm.reset();
            this.clearError();
        }
    }

    /**
     * Clear category form
     */
    clearCategoryForm() {
        if (this.categoryForm) {
            this.categoryForm.reset();
        }
    }

    /**
     * Get todo form data
     * @returns {Object} Form data
     */
    getTodoFormData() {
        return {
            title: this.todoTitle?.value?.trim() || '',
            description: this.todoDescription?.value?.trim() || '',
            category: this.todoCategory?.value || null,
            dueDate: this.todoDueDate?.value || null
        };
    }

    /**
     * Get category form data
     * @returns {Object} Form data
     */
    getCategoryFormData() {
        return {
            name: this.categoryName?.value?.trim() || '',
            color: this.categoryColor?.value || '#3b82f6'
        };
    }

    /**
     * Open edit modal
     * @param {Object} todo - Todo to edit
     */
    openEditModal(todo) {
        if (!this.editModal || !todo) return;

        this.currentEditingTodo = todo;

        // Populate form fields
        if (this.editTitle) this.editTitle.value = todo.title;
        if (this.editDescription) this.editDescription.value = todo.description || '';
        if (this.editCategory) this.editCategory.value = todo.category || '';
        if (this.editDueDate) this.editDueDate.value = todo.dueDate ? todo.dueDate.split('T')[0] : '';

        // Show modal
        this.editModal.hidden = false;
        this.editModal.setAttribute('aria-hidden', 'false');

        // Focus on title field
        setTimeout(() => {
            if (this.editTitle) this.editTitle.focus();
        }, 100);

        // Prevent body scroll
        document.body.style.overflow = 'hidden';
    }

    /**
     * Close edit modal
     */
    closeEditModal() {
        if (!this.editModal) return;

        this.editModal.hidden = true;
        this.editModal.setAttribute('aria-hidden', 'true');
        this.currentEditingTodo = null;

        // Restore body scroll
        document.body.style.overflow = '';

        // Clear form
        if (this.editForm) {
            this.editForm.reset();
        }
    }

    /**
     * Get edit form data
     * @returns {Object} Form data
     */
    getEditFormData() {
        return {
            title: this.editTitle?.value?.trim() || '',
            description: this.editDescription?.value?.trim() || '',
            category: this.editCategory?.value || null,
            dueDate: this.editDueDate?.value || null
        };
    }

    /**
     * Get current editing todo ID
     * @returns {string|null} Todo ID or null
     */
    getCurrentEditingTodoId() {
        return this.currentEditingTodo?.id || null;
    }

    /**
     * Set search input value
     * @param {string} value - Search value
     */
    setSearchValue(value) {
        if (this.searchInput) {
            this.searchInput.value = value;
        }
    }

    /**
     * Get search input value
     * @returns {string} Search value
     */
    getSearchValue() {
        return this.searchInput?.value?.trim() || '';
    }

    /**
     * Set sort select value
     * @param {string} value - Sort value
     */
    setSortValue(value) {
        if (this.sortSelect) {
            this.sortSelect.value = value;
        }
    }

    /**
     * Get sort select value
     * @returns {string} Sort value
     */
    getSortValue() {
        return this.sortSelect?.value || 'createdAt';
    }

    /**
     * Show notification/toast message
     * @param {string} message - Message to show
     * @param {string} type - Message type ('success', 'error', 'info')
     */
    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification--${type}`;
        notification.textContent = message;
        notification.setAttribute('role', 'alert');
        notification.setAttribute('aria-live', 'polite');

        // Add styles
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '12px 20px',
            borderRadius: '8px',
            color: 'white',
            fontSize: '14px',
            fontWeight: '500',
            zIndex: '1000',
            animation: 'slideInFromRight 0.3s ease',
            maxWidth: '300px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
        });

        // Set background color based on type
        const colors = {
            success: '#22c55e',
            error: '#ef4444',
            warning: '#f59e0b',
            info: '#3b82f6'
        };
        notification.style.backgroundColor = colors[type] || colors.info;

        // Add to page
        document.body.appendChild(notification);

        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOutToRight 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    /**
     * Handle accessibility announcements
     * @param {string} message - Message to announce
     */
    announceToScreenReader(message) {
        const announcement = document.createElement('div');
        announcement.setAttribute('aria-live', 'polite');
        announcement.setAttribute('aria-atomic', 'true');
        announcement.className = 'visually-hidden';
        announcement.textContent = message;

        document.body.appendChild(announcement);

        // Remove after announcement
        setTimeout(() => {
            if (announcement.parentNode) {
                announcement.parentNode.removeChild(announcement);
            }
        }, 1000);
    }
}