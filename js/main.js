/**
 * Main Application Entry Point
 * Initializes and starts the Todo App
 */

import { TodoModel } from './modules/TodoModel.js';
import { TodoView } from './modules/TodoView.js';
import { TodoController } from './modules/TodoController.js';
import { CategoryManager } from './modules/CategoryManager.js';
import { getStorageInfo, watchStorageChanges } from './utils/storage.js';

// Global app instance for debugging and external access
window.TodoApp = null;

/**
 * Main Application Class
 */
class TodoApp {
    constructor() {
        this.model = null;
        this.view = null;
        this.controller = null;
        this.categoryManager = null;
        this.storageWatcher = null;

        // Application state
        this.isInitialized = false;
        this.isOffline = false;

        // Bind methods
        this.init = this.init.bind(this);
        this.destroy = this.destroy.bind(this);
        this.handleStorageChange = this.handleStorageChange.bind(this);
        this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
        this.handleOnlineStatusChange = this.handleOnlineStatusChange.bind(this);
    }

    /**
     * Initialize the application
     */
    async init() {
        try {
            console.log('Initializing Todo App...');

            // Check if DOM is ready
            if (document.readyState === 'loading') {
                await new Promise(resolve => {
                    document.addEventListener('DOMContentLoaded', resolve);
                });
            }

            // Display loading state
            this.showLoadingScreen();

            // Check storage availability
            this.checkStorageAvailability();

            // Initialize components in order
            await this.initializeComponents();

            // Setup event listeners
            this.setupEventListeners();

            // Setup storage monitoring
            this.setupStorageWatching();

            // Mark as initialized
            this.isInitialized = true;

            // Hide loading screen
            this.hideLoadingScreen();

            // Show welcome message for first-time users
            this.checkFirstTimeUser();

            console.log('Todo App initialized successfully');

        } catch (error) {
            console.error('Failed to initialize Todo App:', error);
            this.showErrorScreen('アプリケーションの初期化に失敗しました');
        }
    }

    /**
     * Initialize all application components
     */
    async initializeComponents() {
        try {
            // Initialize category manager first
            this.categoryManager = new CategoryManager();

            // Initialize data model
            this.model = new TodoModel();

            // Initialize view
            this.view = new TodoView();

            // Initialize controller (coordinates model and view)
            this.controller = new TodoController(this.model, this.view, this.categoryManager);

            console.log('Todo App initialized successfully');

        } catch (error) {
            console.error('Error initializing components:', error);
            throw error;
        }
    }

    /**
     * Setup global event listeners
     */
    setupEventListeners() {
        // Page visibility change (for tab switching)
        document.addEventListener('visibilitychange', this.handleVisibilityChange);

        // Online/offline status
        window.addEventListener('online', this.handleOnlineStatusChange);
        window.addEventListener('offline', this.handleOnlineStatusChange);

        // Window beforeunload (for cleanup)
        window.addEventListener('beforeunload', this.handleBeforeUnload.bind(this));

        // Global error handling
        window.addEventListener('error', this.handleGlobalError.bind(this));
        window.addEventListener('unhandledrejection', this.handleUnhandledRejection.bind(this));

        console.log('Global event listeners setup');
    }

    /**
     * Setup storage change monitoring for multi-tab support
     */
    setupStorageWatching() {
        this.storageWatcher = watchStorageChanges(this.handleStorageChange);
        console.log('Storage watching enabled');
    }

    /**
     * Handle storage changes from other tabs
     * @param {Object} change - Storage change event
     */
    handleStorageChange(change) {
        console.log('Storage changed from another tab:', change.key);

        if (this.view) {
            this.view.showNotification('データが他のタブで更新されました', 'info');
        }

        // Reload data from storage
        if (this.model) {
            this.model.loadFromStorage();
        }

        if (this.categoryManager) {
            this.categoryManager.loadFromStorage();
        }

        // Re-render everything
        if (this.controller) {
            this.controller.renderAll();
        }
    }

    /**
     * Handle page visibility changes
     */
    handleVisibilityChange() {
        if (document.visibilityState === 'visible') {
            // Page became visible - check for data updates
            if (this.isInitialized && this.model && this.categoryManager) {
                // Reload data to ensure we have the latest
                this.model.loadFromStorage();
                this.categoryManager.loadFromStorage();

                if (this.controller) {
                    this.controller.renderAll();
                }
            }
        }
    }

    /**
     * Handle online/offline status changes
     */
    handleOnlineStatusChange() {
        this.isOffline = !navigator.onLine;

        if (this.view) {
            if (this.isOffline) {
                this.view.showNotification('オフラインモードです', 'warning');
            } else {
                this.view.showNotification('オンラインに復帰しました', 'success');
            }
        }

        console.log('Network status changed:', this.isOffline ? 'offline' : 'online');
    }

    /**
     * Handle page beforeunload
     * @param {Event} event - Beforeunload event
     */
    handleBeforeUnload(event) {
        // Perform any necessary cleanup
        // Note: Most browsers don't allow custom messages anymore
        if (this.model && this.categoryManager) {
            // Ensure data is saved
            this.model.saveToStorage();
            this.categoryManager.saveToStorage();
        }
    }

    /**
     * Handle global JavaScript errors
     * @param {ErrorEvent} event - Error event
     */
    handleGlobalError(event) {
        console.error('Global error:', event.error);

        if (this.view) {
            this.view.showNotification('予期しないエラーが発生しました', 'error');
        }

        // In production, you might want to send error reports to a logging service
    }

    /**
     * Handle unhandled promise rejections
     * @param {PromiseRejectionEvent} event - Unhandled rejection event
     */
    handleUnhandledRejection(event) {
        console.error('Unhandled promise rejection:', event.reason);

        if (this.view) {
            this.view.showNotification('処理中にエラーが発生しました', 'error');
        }

        // Prevent the default console error
        event.preventDefault();
    }

    /**
     * Check storage availability and show warnings if needed
     */
    checkStorageAvailability() {
        const storageInfo = getStorageInfo();

        if (!storageInfo.available) {
            console.warn('localStorage is not available - data will not persist');
            if (this.view) {
                this.view.showNotification('データの保存ができません（プライベートモード等）', 'warning');
            }
        } else if (storageInfo.availableSpace < 1024) { // Less than 1KB available
            console.warn('Storage space is running low');
            if (this.view) {
                this.view.showNotification('ストレージの容量が不足しています', 'warning');
            }
        }
    }

    /**
     * Check if this is a first-time user and show welcome message
     */
    checkFirstTimeUser() {
        if (!this.model || !this.categoryManager) return;

        const todos = this.model.getTodos();
        const categories = this.categoryManager.getCategories();

        // If no todos and only default categories, show welcome
        if (todos.length === 0 && categories.length <= 3) {
            setTimeout(() => {
                if (this.view) {
                    this.view.showNotification('Todo アプリへようこそ！新しいタスクを追加してみましょう', 'info');
                }
            }, 1000);
        }
    }

    /**
     * Show loading screen
     */
    showLoadingScreen() {
        const loadingElement = document.getElementById('loadingState');
        if (loadingElement) {
            loadingElement.hidden = false;
        }
    }

    /**
     * Hide loading screen
     */
    hideLoadingScreen() {
        const loadingElement = document.getElementById('loadingState');
        if (loadingElement) {
            loadingElement.hidden = true;
        }
    }

    /**
     * Show error screen
     * @param {string} message - Error message to display
     */
    showErrorScreen(message) {
        console.error('Application error:', message);

        // Try to show error in UI
        if (this.view) {
            this.view.showNotification(message, 'error');
        } else {
            // Fallback - show alert
            alert(`エラー: ${message}`);
        }
    }

    /**
     * Get application statistics
     * @returns {Object} App statistics
     */
    getStats() {
        if (!this.model || !this.categoryManager) {
            return null;
        }

        const todos = this.model.getTodos();
        const categories = this.categoryManager.getCategories();
        const storageInfo = getStorageInfo();

        return {
            todos: {
                total: todos.length,
                ...this.model.getTodoCounts()
            },
            categories: {
                total: categories.length,
                ...this.categoryManager.getCategoryStats(todos)
            },
            storage: storageInfo,
            app: {
                initialized: this.isInitialized,
                offline: this.isOffline,
                version: '1.0.0'
            }
        };
    }

    /**
     * Export all application data
     * @returns {Object} Exported data
     */
    exportData() {
        if (!this.model || !this.categoryManager) {
            console.error('Cannot export - app not initialized');
            return null;
        }

        return {
            todos: this.model.getTodos(),
            categories: this.categoryManager.getCategories(),
            exportDate: new Date().toISOString(),
            version: '1.0.0'
        };
    }

    /**
     * Import application data
     * @param {Object} data - Data to import
     * @returns {boolean} Success status
     */
    importData(data) {
        if (!this.model || !this.categoryManager) {
            console.error('Cannot import - app not initialized');
            return false;
        }

        try {
            // Import categories first
            if (data.categories && Array.isArray(data.categories)) {
                this.categoryManager.importCategories(data.categories);
            }

            // Then import todos
            if (data.todos && Array.isArray(data.todos)) {
                // Clear existing todos
                this.model.clearAllTodos();

                // Import new todos
                data.todos.forEach(todoData => {
                    this.model.addTodo(todoData);
                });
            }

            if (this.view) {
                this.view.showNotification('データをインポートしました', 'success');
            }

            return true;

        } catch (error) {
            console.error('Error importing data:', error);
            if (this.view) {
                this.view.showNotification('データのインポートに失敗しました', 'error');
            }
            return false;
        }
    }

    /**
     * Reset all application data
     * @returns {boolean} Success status
     */
    resetAllData() {
        if (!this.model || !this.categoryManager) {
            console.error('Cannot reset - app not initialized');
            return false;
        }

        if (!confirm('すべてのデータを削除しますか？この操作は元に戻せません。')) {
            return false;
        }

        try {
            this.model.clearAllTodos();
            this.categoryManager.clearAllCategories();

            if (this.view) {
                this.view.showNotification('すべてのデータを削除しました', 'info');
            }

            return true;

        } catch (error) {
            console.error('Error resetting data:', error);
            if (this.view) {
                this.view.showNotification('データの削除に失敗しました', 'error');
            }
            return false;
        }
    }

    /**
     * Destroy the application instance
     */
    destroy() {
        try {
            // Remove event listeners
            document.removeEventListener('visibilitychange', this.handleVisibilityChange);
            window.removeEventListener('online', this.handleOnlineStatusChange);
            window.removeEventListener('offline', this.handleOnlineStatusChange);

            // Stop storage watching
            if (this.storageWatcher) {
                this.storageWatcher();
                this.storageWatcher = null;
            }

            // Clean up components
            if (this.model) {
                this.model = null;
            }

            if (this.view) {
                this.view = null;
            }

            if (this.controller) {
                this.controller = null;
            }

            if (this.categoryManager) {
                this.categoryManager = null;
            }

            this.isInitialized = false;

            console.log('Todo App destroyed');

        } catch (error) {
            console.error('Error destroying app:', error);
        }
    }
}

/**
 * Initialize the application when DOM is ready
 */
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // Create and initialize the app
        const app = new TodoApp();
        await app.init();

        // Make app globally accessible for debugging
        window.TodoApp = app;

    } catch (error) {
        console.error('Failed to start Todo App:', error);

        // Show fallback error message
        const errorElement = document.createElement('div');
        errorElement.innerHTML = `
            <div style="
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: #fee;
                border: 1px solid #fcc;
                border-radius: 8px;
                padding: 20px;
                text-align: center;
                color: #c33;
                font-family: -apple-system, BlinkMacSystemFont, sans-serif;
            ">
                <h2>エラーが発生しました</h2>
                <p>Todo アプリケーションを開始できませんでした。</p>
                <p>ページを再読み込みしてお試しください。</p>
                <button onclick="location.reload()" style="
                    margin-top: 10px;
                    padding: 8px 16px;
                    background: #c33;
                    color: white;
                    border: none;
                    border-radius: 4px;
                    cursor: pointer;
                ">
                    再読み込み
                </button>
            </div>
        `;
        document.body.appendChild(errorElement);
    }
});

// Handle browser refresh/close
window.addEventListener('beforeunload', () => {
    if (window.TodoApp) {
        window.TodoApp.destroy();
    }
});

// Export for module environments
export { TodoApp };