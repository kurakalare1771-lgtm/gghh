// Main Application Controller
class MidGenAIApp {
    constructor() {
        this.currentTab = 'home';
        this.imageHistory = [];
        this.chatHistory = [];
        this.currentChat = [];
        this.settings = this.loadSettings();
        this.api = new MidGenAIService();
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.setupTheme();
        this.hideLoadingScreen();
    }

    bindEvents() {
        // Tab Navigation
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
        });

        // User Menu
        document.getElementById('userMenuBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleUserMenu();
        });

        document.addEventListener('click', () => {
            this.hideUserMenu();
        });

        // Clear History
        document.getElementById('clearHistoryBtn').addEventListener('click', () => {
            this.clearHistory();
        });

        // Image Generation
        document.getElementById('generateImageBtn').addEventListener('click', () => {
            this.generateImage();
        });

        document.getElementById('clearPromptBtn').addEventListener('click', () => {
            this.clearPrompt();
        });

        document.getElementById('clearResultsBtn').addEventListener('click', () => {
            this.clearImageResults();
        });

        // Chat
        document.getElementById('sendMessageBtn').addEventListener('click', () => {
            this.sendChatMessage();
        });

        document.getElementById('clearChatBtn').addEventListener('click', () => {
            this.clearChat();
        });

        document.getElementById('chatInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendChatMessage();
            }
        });

        // Quick Prompts
        document.querySelectorAll('.quick-prompt').forEach(prompt => {
            prompt.addEventListener('click', () => {
                this.useQuickPrompt(prompt.dataset.prompt);
            });
        });

        // Quick Actions
        document.querySelectorAll('.action-card').forEach(action => {
            action.addEventListener('click', () => {
                this.switchTab(action.dataset.tab);
            });
        });

        // History Tabs
        document.querySelectorAll('.history-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.switchHistoryTab(btn.dataset.historyType);
            });
        });

        // Settings
        document.getElementById('saveSettingsBtn').addEventListener('click', () => {
            this.saveSettings();
        });

        document.getElementById('resetSettingsBtn').addEventListener('click', () => {
            this.resetSettings();
        });

        // Ratio Buttons
        document.querySelectorAll('.ratio-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.selectRatio(btn);
            });
        });

        // Random Seed
        document.getElementById('randomSeedBtn').addEventListener('click', () => {
            this.generateRandomSeed();
        });

        // Character Count
        document.getElementById('promptInput').addEventListener('input', () => {
            this.updateCharCount();
        });

        // Window Events
        window.addEventListener('resize', () => this.handleResize());
    }

    hideLoadingScreen() {
        setTimeout(() => {
            document.getElementById('loadingScreen').style.opacity = '0';
            document.getElementById('loadingScreen').style.visibility = 'hidden';
        }, 1000);
    }

    switchTab(tabId) {
        // Update navigation
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.tab === tabId) {
                btn.classList.add('active');
            }
        });

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.classList.remove('active');
        });
        document.getElementById(`${tabId}Tab`).classList.add('active');

        // Update current tab
        this.currentTab = tabId;

        // Special handling for history tab
        if (tabId === 'history') {
            this.loadHistory();
        }

        this.showToast(`Switched to ${tabId} tab`, 'info');
    }

    toggleUserMenu() {
        const dropdown = document.getElementById('userDropdown');
        dropdown.classList.toggle('show');
    }

    hideUserMenu() {
        document.getElementById('userDropdown').classList.remove('show');
    }

    async generateImage() {
        const prompt = document.getElementById('promptInput').value.trim();
        if (!prompt) {
            this.showToast('Please enter an image description', 'error');
            return;
        }

        const aspectRatio = document.querySelector('.ratio-btn.active').dataset.ratio;
        const negativePrompt = document.getElementById('negativePrompt').value;
        const seed = document.getElementById('seedInput').value || Math.floor(Math.random() * 1000000);

        // Show loading
        document.getElementById('imageLoading').style.display = 'flex';
        document.getElementById('emptyResults').style.display = 'none';
        document.getElementById('imagesGrid').innerHTML = '';

        try {
            const imageData = await this.api.generateImage(prompt, negativePrompt, aspectRatio);
            
            if (imageData) {
                // Create image URL from blob
                const imageUrl = URL.createObjectURL(new Blob([imageData], { type: 'image/jpeg' }));
                
                // Add to history
                const imageItem = {
                    id: Date.now(),
                    prompt,
                    aspectRatio,
                    timestamp: new Date().toISOString(),
                    imageUrl
                };
                
                this.imageHistory.unshift(imageItem);
                this.saveImageHistory();
                
                // Display image
                this.displayImage(imageItem);
                
                this.showToast('Image generated successfully!', 'success');
            } else {
                throw new Error('Failed to generate image');
            }
        } catch (error) {
            this.showToast('Failed to generate image: ' + error.message, 'error');
        } finally {
            document.getElementById('imageLoading').style.display = 'none';
        }
    }

    displayImage(imageItem) {
        const imagesGrid = document.getElementById('imagesGrid');
        const emptyResults = document.getElementById('emptyResults');
        
        if (emptyResults.style.display !== 'none') {
            emptyResults.style.display = 'none';
        }

        const imageCard = document.createElement('div');
        imageCard.className = 'image-card';
        imageCard.innerHTML = `
            <div class="image-preview">
                <img src="${imageItem.imageUrl}" alt="${imageItem.prompt}" loading="lazy">
            </div>
            <div class="image-info">
                <h4 title="${imageItem.prompt}">${imageItem.prompt.substring(0, 50)}${imageItem.prompt.length > 50 ? '...' : ''}</h4>
                <div class="image-meta">
                    <span>${imageItem.aspectRatio}</span>
                    <span>${new Date(imageItem.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
            </div>
        `;

        imagesGrid.insertBefore(imageCard, imagesGrid.firstChild);
    }

    clearPrompt() {
        document.getElementById('promptInput').value = '';
        this.updateCharCount();
    }

    clearImageResults() {
        document.getElementById('imagesGrid').innerHTML = '';
        document.getElementById('emptyResults').style.display = 'flex';
        this.showToast('All images cleared', 'info');
    }

    async sendChatMessage() {
        const input = document.getElementById('chatInput');
        const message = input.value.trim();
        
        if (!message) {
            this.showToast('Please enter a message', 'error');
            return;
        }

        // Add user message to chat
        this.addChatMessage('user', message);
        input.value = '';

        // Show typing indicator
        this.showTypingIndicator();

        try {
            const response = await this.api.chatWithAI(message);
            
            // Remove typing indicator
            this.removeTypingIndicator();
            
            if (response) {
                this.addChatMessage('ai', response);
                this.updateChatStats();
                this.saveChatHistory();
            } else {
                throw new Error('No response from AI');
            }
        } catch (error) {
            this.removeTypingIndicator();
            this.showToast('Failed to get response: ' + error.message, 'error');
        }
    }

    addChatMessage(sender, content) {
        const chatMessages = document.getElementById('chatMessages');
        const message = document.createElement('div');
        message.className = `message ${sender}-message`;
        
        const timestamp = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        
        message.innerHTML = `
            <div class="message-avatar">
                <i class="fas fa-${sender === 'user' ? 'user' : 'robot'}"></i>
            </div>
            <div class="message-content">
                <div class="message-header">
                    <span class="message-sender">${sender === 'user' ? 'You' : 'MidGenAI'}</span>
                    <span class="message-time">${timestamp}</span>
                </div>
                <div class="message-text">${content}</div>
            </div>
        `;

        chatMessages.appendChild(message);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        
        // Add to current chat
        this.currentChat.push({ sender, content, timestamp });
    }

    showTypingIndicator() {
        const chatMessages = document.getElementById('chatMessages');
        const typingIndicator = document.createElement('div');
        typingIndicator.className = 'message ai-message typing-indicator';
        typingIndicator.id = 'typingIndicator';
        typingIndicator.innerHTML = `
            <div class="message-avatar">
                <i class="fas fa-robot"></i>
            </div>
            <div class="message-content">
                <div class="message-header">
                    <span class="message-sender">MidGenAI</span>
                    <span class="message-time">Just now</span>
                </div>
                <div class="typing-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
            </div>
        `;

        chatMessages.appendChild(typingIndicator);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    removeTypingIndicator() {
        const typingIndicator = document.getElementById('typingIndicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }

    clearChat() {
        const chatMessages = document.getElementById('chatMessages');
        chatMessages.innerHTML = `
            <div class="message ai-message">
                <div class="message-avatar">
                    <i class="fas fa-robot"></i>
                </div>
                <div class="message-content">
                    <div class="message-header">
                        <span class="message-sender">MidGenAI</span>
                        <span class="message-time">Just now</span>
                    </div>
                    <div class="message-text">
                        Hello! I'm your AI assistant. I can help you with creative tasks, answer questions, and generate images. What would you like to do today?
                    </div>
                </div>
            </div>
        `;
        
        this.currentChat = [{
            sender: 'ai',
            content: 'Hello! I\'m your AI assistant. I can help you with creative tasks, answer questions, and generate images. What would you like to do today?',
            timestamp: new Date().toISOString()
        }];
        
        this.updateChatStats();
        this.showToast('Chat cleared', 'info');
    }

    useQuickPrompt(prompt) {
        document.getElementById('chatInput').value = prompt;
        this.sendChatMessage();
    }

    selectRatio(button) {
        document.querySelectorAll('.ratio-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        button.classList.add('active');
        this.showToast(`Aspect ratio set to ${button.dataset.ratio}`, 'info');
    }

    generateRandomSeed() {
        const seed = Math.floor(Math.random() * 1000000);
        document.getElementById('seedInput').value = seed;
        this.showToast(`Random seed generated: ${seed}`, 'info');
    }

    updateCharCount() {
        const textarea = document.getElementById('promptInput');
        const charCount = document.getElementById('charCount');
        const count = textarea.value.length;
        charCount.textContent = `${count}/500`;
        
        if (count > 500) {
            charCount.style.color = 'var(--error)';
        } else if (count > 400) {
            charCount.style.color = 'var(--warning)';
        } else {
            charCount.style.color = 'var(--text-light)';
        }
    }

    updateChatStats() {
        const messageCount = document.getElementById('messageCount');
        const contextLength = document.getElementById('contextLength');
        
        const totalMessages = this.currentChat.length;
        const contextUsed = Math.min(totalMessages, 10);
        
        messageCount.textContent = `${totalMessages} message${totalMessages !== 1 ? 's' : ''}`;
        contextLength.textContent = `Context: ${contextUsed}/10`;
    }

    switchHistoryTab(type) {
        document.querySelectorAll('.history-tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        document.querySelectorAll('.history-section').forEach(section => {
            section.classList.remove('active');
        });
        
        document.querySelector(`[data-history-type="${type}"]`).classList.add('active');
        document.getElementById(`${type}History`).classList.add('active');
        
        this.loadHistoryTab(type);
    }

    loadHistory() {
        this.loadImageHistory();
        this.loadChatHistory();
    }

    loadHistoryTab(type) {
        if (type === 'images') {
            this.loadImageHistory();
        } else {
            this.loadChatHistory();
        }
    }

    loadImageHistory() {
        this.imageHistory = this.loadImageHistoryFromStorage();
        const historyGrid = document.getElementById('historyImagesGrid');
        const emptyIndicator = document.getElementById('emptyImagesHistory');
        
        if (this.imageHistory.length === 0) {
            historyGrid.innerHTML = '';
            emptyIndicator.style.display = 'flex';
            return;
        }
        
        emptyIndicator.style.display = 'none';
        historyGrid.innerHTML = '';
        
        this.imageHistory.forEach(item => {
            const imageCard = document.createElement('div');
            imageCard.className = 'image-card';
            imageCard.innerHTML = `
                <div class="image-preview">
                    <img src="${item.imageUrl}" alt="${item.prompt}" loading="lazy">
                </div>
                <div class="image-info">
                    <h4 title="${item.prompt}">${item.prompt.substring(0, 30)}${item.prompt.length > 30 ? '...' : ''}</h4>
                    <div class="image-meta">
                        <span>${item.aspectRatio}</span>
                        <span>${new Date(item.timestamp).toLocaleDateString()}</span>
                    </div>
                </div>
            `;
            historyGrid.appendChild(imageCard);
        });
    }

    loadChatHistory() {
        this.chatHistory = this.loadChatHistoryFromStorage();
        const chatList = document.getElementById('historyChatsList');
        const emptyIndicator = document.getElementById('emptyChatsHistory');
        
        if (this.chatHistory.length === 0) {
            chatList.innerHTML = '';
            emptyIndicator.style.display = 'flex';
            return;
        }
        
        emptyIndicator.style.display = 'none';
        chatList.innerHTML = '';
        
        this.chatHistory.forEach(chat => {
            const chatItem = document.createElement('div');
            chatItem.className = 'recent-chat';
            chatItem.innerHTML = `
                <strong>${new Date(chat.timestamp).toLocaleDateString()}</strong>
                <p>${chat.preview}</p>
            `;
            chatList.appendChild(chatItem);
        });
    }

    clearHistory() {
        if (confirm('Are you sure you want to clear all history? This cannot be undone.')) {
            localStorage.removeItem('midgenai_image_history');
            localStorage.removeItem('midgenai_chat_history');
            this.imageHistory = [];
            this.chatHistory = [];
            
            // Update UI
            if (this.currentTab === 'history') {
                this.loadHistory();
            }
            
            this.showToast('All history cleared', 'success');
        }
    }

    setupTheme() {
        const theme = this.settings.theme || 'light';
        if (theme === 'dark') {
            document.body.classList.add('dark-theme');
        } else if (theme === 'light') {
            document.body.classList.remove('dark-theme');
        } else {
            // Auto theme based on system preference
            if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
                document.body.classList.add('dark-theme');
            }
        }
    }

    loadSettings() {
        const defaultSettings = {
            theme: 'auto',
            language: 'en',
            notifications: {
                image: true,
                chat: true,
                email: false
            }
        };
        
        const saved = localStorage.getItem('midgenai_settings');
        return saved ? {...defaultSettings, ...JSON.parse(saved)} : defaultSettings;
    }

    saveSettings() {
        const settings = {
            theme: document.querySelector('.theme-btn.active').dataset.theme,
            language: document.querySelector('.language-select').value,
            notifications: {
                image: document.querySelectorAll('.switch input')[0].checked,
                chat: document.querySelectorAll('.switch input')[1].checked,
                email: document.querySelectorAll('.switch input')[2].checked
            }
        };
        
        localStorage.setItem('midgenai_settings', JSON.stringify(settings));
        this.settings = settings;
        this.setupTheme();
        this.showToast('Settings saved successfully', 'success');
    }

    resetSettings() {
        if (confirm('Reset all settings to default values?')) {
            localStorage.removeItem('midgenai_settings');
            this.settings = this.loadSettings();
            this.setupTheme();
            this.showToast('Settings reset to defaults', 'info');
            
            // Reload page to reflect changes
            setTimeout(() => location.reload(), 1000);
        }
    }

    saveImageHistory() {
        const toSave = this.imageHistory.slice(0, 20); // Keep last 20 images
        localStorage.setItem('midgenai_image_history', JSON.stringify(toSave));
    }

    loadImageHistoryFromStorage() {
        const saved = localStorage.getItem('midgenai_image_history');
        return saved ? JSON.parse(saved) : [];
    }

    saveChatHistory() {
        // Save current chat as recent chat
        if (this.currentChat.length > 1) {
            const chatSummary = {
                id: Date.now(),
                timestamp: new Date().toISOString(),
                preview: this.currentChat[this.currentChat.length - 1].content.substring(0, 100),
                messageCount: this.currentChat.length
            };
            
            this.chatHistory.unshift(chatSummary);
            this.chatHistory = this.chatHistory.slice(0, 10); // Keep last 10 chats
            
            localStorage.setItem('midgenai_chat_history', JSON.stringify(this.chatHistory));
        }
    }

    loadChatHistoryFromStorage() {
        const saved = localStorage.getItem('midgenai_chat_history');
        return saved ? JSON.parse(saved) : [];
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <div class="toast-icon">
                <i class="fas fa-${type === 'success' ? 'check' : type === 'error' ? 'exclamation' : type === 'warning' ? 'exclamation-triangle' : 'info'}"></i>
            </div>
            <div class="toast-content">
                <h4>${type.charAt(0).toUpperCase() + type.slice(1)}</h4>
                <p>${message}</p>
            </div>
            <button class="toast-close">
                <i class="fas fa-times"></i>
            </button>
        `;

        container.appendChild(toast);

        // Close button
        toast.querySelector('.toast-close').addEventListener('click', () => {
            toast.style.transform = 'translateX(100%)';
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        });

        // Auto remove
        setTimeout(() => {
            if (toast.parentNode) {
                toast.style.transform = 'translateX(100%)';
                toast.style.opacity = '0';
                setTimeout(() => toast.remove(), 300);
            }
        }, 5000);
    }

    handleResize() {
        // Handle responsive behaviors
        if (window.innerWidth < 768) {
            document.querySelector('.chat-sidebar')?.style.setProperty('display', 'none');
        } else {
            document.querySelector('.chat-sidebar')?.style.setProperty('display', 'flex');
        }
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new MidGenAIApp();
});