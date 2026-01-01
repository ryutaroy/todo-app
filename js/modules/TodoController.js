/**
 * TodoController - Application Coordination Layer
 * Handles user interactions and coordinates between Model and View
 */

export class TodoController {
    constructor(model, view, categoryManager) {
        this.model = model;
        this.view = view;
        this.categoryManager = categoryManager;

        // Current state
        this.currentFilter = 'all';
        this.currentSearch = '';
        this.currentSort = 'createdAt';

        // Debounce timers
        this.searchDebounceTimer = null;

        // Initialize the application
        this.init();
    }

    /**
     * Initialize the application
     */
    init() {
        // Bind event listeners
        this.bindEvents();

        // Subscribe to model changes
        this.subscribeToModelChanges();

        // Initial render
        this.renderAll();

        console.log('TodoController initialized');
    }

    /**
     * Bind all event listeners
     */
    bindEvents() {
        // Todo form submission
        if (this.view.todoForm) {
            this.view.todoForm.addEventListener('submit', this.handleAddTodo.bind(this));
        }

        // Category form submission
        if (this.view.categoryForm) {
            this.view.categoryForm.addEventListener('submit', this.handleAddCategory.bind(this));
        }

        // Edit form submission
        if (this.view.editForm) {
            this.view.editForm.addEventListener('submit', this.handleEditTodo.bind(this));
        }

        // Filter buttons
        this.view.filterButtons.forEach(button => {
            button.addEventListener('click', this.handleFilterChange.bind(this));
        });

        // Search input
        if (this.view.searchInput) {
            this.view.searchInput.addEventListener('input', this.handleSearch.bind(this));
        }

        // Sort select
        if (this.view.sortSelect) {
            this.view.sortSelect.addEventListener('change', this.handleSortChange.bind(this));
        }

        // Todo list interactions (event delegation)
        if (this.view.todoList) {
            this.view.todoList.addEventListener('click', this.handleTodoListClick.bind(this));
        }

        // Category list interactions (event delegation)
        if (this.view.categoriesList) {
            this.view.categoriesList.addEventListener('click', this.handleCategoryListClick.bind(this));
        }

        // Modal interactions
        if (this.view.closeEditModal) {
            this.view.closeEditModal.addEventListener('click', this.handleCloseModal.bind(this));
        }

        if (this.view.cancelEdit) {
            this.view.cancelEdit.addEventListener('click', this.handleCloseModal.bind(this));
        }

        if (this.view.modalOverlay) {
            this.view.modalOverlay.addEventListener('click', this.handleCloseModal.bind(this));
        }

        // Bulk actions
        if (this.view.markAllComplete) {
            this.view.markAllComplete.addEventListener('click', this.handleMarkAllComplete.bind(this));
        }

        if (this.view.deleteCompleted) {
            this.view.deleteCompleted.addEventListener('click', this.handleDeleteCompleted.bind(this));
        }

        // Keyboard shortcuts
        document.addEventListener('keydown', this.handleKeyboard.bind(this));

        // Form input validation
        if (this.view.todoTitle) {
            this.view.todoTitle.addEventListener('input', this.handleTitleInput.bind(this));
            this.view.todoTitle.addEventListener('blur', this.handleTitleBlur.bind(this));
        }

        if (this.view.editTitle) {
            this.view.editTitle.addEventListener('input', this.handleEditTitleInput.bind(this));
        }
    }

    /**
     * Subscribe to model changes
     */
    subscribeToModelChanges() {
        this.model.addObserver(this.handleModelChange.bind(this));

        if (this.categoryManager) {
            this.categoryManager.addObserver(this.handleCategoryChange.bind(this));
        }
    }

    /**
     * Handle model changes
     * @param {Object} change - Change object {type, data, timestamp}
     */
    handleModelChange(change) {
        console.log('Model change:', change.type);

        switch (change.type) {
            case 'todo:add':
                this.view.showNotification('タスクを追加しました', 'success');
                this.view.announceToScreenReader('新しいタスクが追加されました');
                break;

            case 'todo:update':
                this.view.showNotification('タスクを更新しました', 'success');
                break;

            case 'todo:delete':
                this.view.showNotification('タスクを削除しました', 'success');
                this.view.announceToScreenReader('タスクが削除されました');
                break;

            case 'todos:clear':
                this.view.showNotification('すべてのタスクをクリアしました', 'info');
                break;
        }

        // Re-render after any change
        this.renderAll();
    }

    /**
     * Handle category changes
     * @param {Object} change - Change object
     */
    handleCategoryChange(change) {
        console.log('Category change:', change.type);

        switch (change.type) {
            case 'category:add':
                this.view.showNotification('カテゴリを追加しました', 'success');
                break;

            case 'category:delete':
                this.view.showNotification('カテゴリを削除しました', 'success');
                break;
        }

        // Update category-related UI
        this.renderCategories();
        this.renderTodos();
    }

    /**
     * Handle add todo form submission
     * @param {Event} event - Form submit event
     */
    handleAddTodo(event) {
        event.preventDefault();
        this.view.clearError();

        const formData = this.view.getTodoFormData();

        // Validate form data
        if (!formData.title) {
            this.view.showError('タスクのタイトルを入力してください');
            this.view.todoTitle?.focus();
            return;
        }

        if (formData.title.length > 100) {
            this.view.showError('タイトルは100文字以内で入力してください');
            this.view.todoTitle?.focus();
            return;
        }

        // Add todo through model
        const newTodo = this.model.addTodo(formData);

        if (newTodo) {
            // Clear form on success
            this.view.clearTodoForm();
            this.view.todoTitle?.focus();
        } else {
            this.view.showError('タスクの追加に失敗しました');
        }
    }

    /**
     * Handle add category form submission
     * @param {Event} event - Form submit event
     */
    handleAddCategory(event) {
        event.preventDefault();

        const formData = this.view.getCategoryFormData();

        if (!formData.name) {
            this.view.showNotification('カテゴリ名を入力してください', 'error');
            this.view.categoryName?.focus();
            return;
        }

        if (!this.categoryManager) {
            this.view.showNotification('カテゴリ管理機能が利用できません', 'error');
            return;
        }

        // Check for duplicate names
        const categories = this.categoryManager.getCategories();
        if (categories.some(cat => cat.name.toLowerCase() === formData.name.toLowerCase())) {
            this.view.showNotification('そのカテゴリ名は既に存在します', 'error');
            this.view.categoryName?.focus();
            return;
        }

        // Add category
        const newCategory = this.categoryManager.addCategory(formData.name, formData.color);

        if (newCategory) {
            this.view.clearCategoryForm();
            this.view.categoryName?.focus();
        } else {
            this.view.showNotification('カテゴリの追加に失敗しました', 'error');
        }
    }

    /**
     * Handle edit todo form submission
     * @param {Event} event - Form submit event
     */
    handleEditTodo(event) {
        event.preventDefault();

        const todoId = this.view.getCurrentEditingTodoId();
        if (!todoId) {
            this.view.showNotification('編集するタスクが見つかりません', 'error');
            return;
        }

        const formData = this.view.getEditFormData();

        // Validate form data
        if (!formData.title) {
            this.view.showNotification('タスクのタイトルを入力してください', 'error');
            this.view.editTitle?.focus();
            return;
        }

        if (formData.title.length > 100) {
            this.view.showNotification('タイトルは100文字以内で入力してください', 'error');
            this.view.editTitle?.focus();
            return;
        }

        // Update todo through model
        const updatedTodo = this.model.updateTodo(todoId, formData);

        if (updatedTodo) {
            this.view.closeEditModal();
        } else {
            this.view.showNotification('タスクの更新に失敗しました', 'error');
        }
    }

    /**
     * Handle filter button clicks
     * @param {Event} event - Click event
     */
    handleFilterChange(event) {
        const button = event.target.closest('.filter-btn');
        if (!button) return;

        this.currentFilter = button.dataset.filter;
        this.view.setActiveFilter(this.currentFilter);
        this.renderTodos();

        // Announce filter change
        const filterNames = {
            all: 'すべてのタスク',
            active: '未完了のタスク',
            completed: '完了済みのタスク'
        };
        this.view.announceToScreenReader(`${filterNames[this.currentFilter]}を表示中`);
    }

    /**
     * Handle search input
     * @param {Event} event - Input event
     */
    handleSearch(event) {
        // Debounce search to avoid excessive filtering
        clearTimeout(this.searchDebounceTimer);

        this.searchDebounceTimer = setTimeout(() => {
            this.currentSearch = event.target.value.trim();
            this.renderTodos();

            // Announce search results
            if (this.currentSearch) {
                const results = this.getFilteredTodos();
                this.view.announceToScreenReader(`${results.length}件のタスクが見つかりました`);
            }
        }, 300);
    }

    /**
     * Handle sort change
     * @param {Event} event - Change event
     */
    handleSortChange(event) {
        this.currentSort = event.target.value;
        this.renderTodos();

        // Announce sort change
        const sortNames = {
            createdAt: '作成日順',
            dueDate: '期限順',
            title: 'タイトル順',
            category: 'カテゴリ順'
        };
        this.view.announceToScreenReader(`${sortNames[this.currentSort]}で並び替えました`);
    }

    /**
     * Handle todo list clicks (event delegation)
     * @param {Event} event - Click event
     */
    handleTodoListClick(event) {
        const action = event.target.dataset.action;
        const todoItem = event.target.closest('.todo-item');

        if (!todoItem || !action) return;

        const todoId = todoItem.dataset.id;
        if (!todoId) return;

        switch (action) {
            case 'toggle':
                this.handleToggleTodo(todoId);
                break;

            case 'edit':
                this.handleEditTodoClick(todoId);
                break;

            case 'delete':
                this.handleDeleteTodo(todoId);
                break;
        }
    }

    /**
     * Handle category list clicks (event delegation)
     * @param {Event} event - Click event
     */
    handleCategoryListClick(event) {
        const action = event.target.dataset.action;
        const categoryItem = event.target.closest('.category-item');

        if (!categoryItem || !action) return;

        const categoryId = categoryItem.dataset.id;
        if (!categoryId) return;

        switch (action) {
            case 'delete':
                this.handleDeleteCategory(categoryId);
                break;
        }
    }

    /**
     * Handle toggle todo completion
     * @param {string} todoId - Todo ID
     */
    handleToggleTodo(todoId) {
        const updatedTodo = this.model.toggleComplete(todoId);

        if (updatedTodo) {
            const status = updatedTodo.completed ? '完了' : '未完了';
            this.view.announceToScreenReader(`タスクを${status}にしました`);
        }
    }

    /**
     * Handle edit todo button click
     * @param {string} todoId - Todo ID
     */
    handleEditTodoClick(todoId) {
        const todo = this.model.getTodoById(todoId);
        if (todo) {
            this.view.openEditModal(todo);
        }
    }

    /**
     * Handle delete todo
     * @param {string} todoId - Todo ID
     */
    handleDeleteTodo(todoId) {
        const todo = this.model.getTodoById(todoId);
        if (!todo) return;

        if (confirm(`「${todo.title}」を削除しますか？`)) {
            const success = this.model.deleteTodo(todoId);
            if (!success) {
                this.view.showNotification('タスクの削除に失敗しました', 'error');
            }
        }
    }

    /**
     * Handle delete category
     * @param {string} categoryId - Category ID
     */
    handleDeleteCategory(categoryId) {
        if (!this.categoryManager) return;

        const category = this.categoryManager.getCategoryById(categoryId);
        if (!category) return;

        // Check if category is in use
        const todosWithCategory = this.model.getTodos().filter(todo => todo.category === categoryId);
        let message = `「${category.name}」を削除しますか？`;

        if (todosWithCategory.length > 0) {
            message += `\n\nこのカテゴリを使用している${todosWithCategory.length}件のタスクからカテゴリが削除されます。`;
        }

        if (confirm(message)) {
            const success = this.categoryManager.deleteCategory(categoryId);
            if (success) {
                // Update todos that had this category
                todosWithCategory.forEach(todo => {
                    this.model.updateTodo(todo.id, { category: null });
                });
            } else {
                this.view.showNotification('カテゴリの削除に失敗しました', 'error');
            }
        }
    }

    /**
     * Handle modal close
     */
    handleCloseModal() {
        this.view.closeEditModal();
    }

    /**
     * Handle mark all complete
     */
    handleMarkAllComplete() {
        const incompleteTodos = this.model.getTodos({ filter: 'active' });

        if (incompleteTodos.length === 0) {
            this.view.showNotification('完了していないタスクがありません', 'info');
            return;
        }

        if (confirm(`${incompleteTodos.length}件のタスクをすべて完了にしますか？`)) {
            const updatedCount = this.model.markAllComplete();
            this.view.showNotification(`${updatedCount}件のタスクを完了にしました`, 'success');
        }
    }

    /**
     * Handle delete completed
     */
    handleDeleteCompleted() {
        const completedTodos = this.model.getTodos({ filter: 'completed' });

        if (completedTodos.length === 0) {
            this.view.showNotification('完了済みのタスクがありません', 'info');
            return;
        }

        if (confirm(`${completedTodos.length}件の完了済みタスクを削除しますか？`)) {
            const deletedCount = this.model.deleteAllCompleted();
            this.view.showNotification(`${deletedCount}件のタスクを削除しました`, 'success');
        }
    }

    /**
     * Handle keyboard shortcuts
     * @param {Event} event - Keydown event
     */
    handleKeyboard(event) {
        // Ignore if typing in input/textarea
        if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
            // Handle modal-specific keyboard shortcuts
            if (event.key === 'Escape' && !this.view.editModal?.hidden) {
                this.handleCloseModal();
                return;
            }
            return;
        }

        // Global keyboard shortcuts
        switch (event.key) {
            case 'n':
            case 'N':
                // Focus on new todo input
                this.view.todoTitle?.focus();
                break;

            case 'Escape':
                if (!this.view.editModal?.hidden) {
                    this.handleCloseModal();
                }
                break;

            case '/':
                // Focus on search input
                event.preventDefault();
                this.view.searchInput?.focus();
                break;
        }
    }

    /**
     * Handle title input validation
     * @param {Event} event - Input event
     */
    handleTitleInput(event) {
        const title = event.target.value.trim();
        this.view.clearError();

        if (title.length > 100) {
            this.view.showError('タイトルは100文字以内で入力してください');
        }
    }

    /**
     * Handle title blur validation
     * @param {Event} event - Blur event
     */
    handleTitleBlur(event) {
        const title = event.target.value.trim();
        if (title && title.length <= 100) {
            this.view.clearError();
        }
    }

    /**
     * Handle edit title input validation
     * @param {Event} event - Input event
     */
    handleEditTitleInput(event) {
        const title = event.target.value.trim();

        if (title.length > 100) {
            this.view.showNotification('タイトルは100文字以内で入力してください', 'warning');
        }
    }

    /**
     * Get filtered todos based on current state
     * @returns {Array} Filtered todos
     */
    getFilteredTodos() {
        return this.model.getTodos({
            filter: this.currentFilter,
            search: this.currentSearch,
            sortBy: this.currentSort
        });
    }

    /**
     * Render all components
     */
    renderAll() {
        this.renderTodos();
        this.renderCategories();
        this.renderStats();
    }

    /**
     * Render todos list
     */
    renderTodos() {
        const todos = this.getFilteredTodos();
        const categories = this.categoryManager ? this.categoryManager.getCategories() : [];

        this.view.renderTodos(todos, categories);
        this.view.updateCategoryOptions(categories);

        // Update filter counts
        const counts = this.model.getTodoCounts();
        this.view.updateFilterCounts(counts);
    }

    /**
     * Render categories
     */
    renderCategories() {
        if (!this.categoryManager) return;

        const categories = this.categoryManager.getCategories();
        const todos = this.model.getTodos();

        this.view.renderCategories(categories, todos);
        this.view.updateCategoryOptions(categories);
    }

    /**
     * Render statistics
     */
    renderStats() {
        const stats = this.model.getTodoCounts();
        this.view.updateStats(stats);
    }

    /**
     * Set search value programmatically
     * @param {string} search - Search query
     */
    setSearch(search) {
        this.currentSearch = search;
        this.view.setSearchValue(search);
        this.renderTodos();
    }

    /**
     * Set filter programmatically
     * @param {string} filter - Filter type
     */
    setFilter(filter) {
        this.currentFilter = filter;
        this.view.setActiveFilter(filter);
        this.renderTodos();
    }

    /**
     * Set sort programmatically
     * @param {string} sort - Sort type
     */
    setSort(sort) {
        this.currentSort = sort;
        this.view.setSortValue(sort);
        this.renderTodos();
    }

    /**
     * Reset all filters and search
     */
    resetFilters() {
        this.setFilter('all');
        this.setSearch('');
        this.setSort('createdAt');
    }

    /**
     * Get application state
     * @returns {Object} Current application state
     */
    getState() {
        return {
            filter: this.currentFilter,
            search: this.currentSearch,
            sort: this.currentSort,
            todos: this.model.getTodos(),
            categories: this.categoryManager ? this.categoryManager.getCategories() : []
        };
    }
}