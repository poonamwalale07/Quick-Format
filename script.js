document.addEventListener('DOMContentLoaded', () => {
    const inputText = document.getElementById('input-text');
    const outputText = document.getElementById('output-text');
    const formatBtn = document.getElementById('format-btn');
    const clearBtn = document.getElementById('clear-btn');
    const copyBtn = document.getElementById('copy-btn');
    const themeToggle = document.getElementById('theme-toggle');
    const charCount = document.getElementById('char-count');
    const toastContainer = document.getElementById('toast-container');
    const historyList = document.getElementById('history-list');
    const clearHistoryBtn = document.getElementById('clear-history-btn');
    const loader = document.querySelector('.loader');
    const btnText = document.querySelector('.btn-text');

    // Theme logic
    const savedTheme = localStorage.getItem('theme') || 'light';
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
        themeToggle.textContent = '☀️';
    }

    themeToggle.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        const isDark = document.body.classList.contains('dark-mode');
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
        themeToggle.textContent = isDark ? '☀️' : '🌙';
        showToast(`${isDark ? 'Dark' : 'Light'} mode enabled`);
    });

    // History Logic
    let history = JSON.parse(localStorage.getItem('quickformat-history')) || [];
    renderHistory();

    function saveToHistory(text) {
        const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        // Don't save if it's identical to the last one
        if (history.length > 0 && history[0].text === text) return;

        history.unshift({ text, timestamp });
        history = history.slice(0, 5); // Keep last 5
        localStorage.setItem('quickformat-history', JSON.stringify(history));
        renderHistory();
    }

    function renderHistory() {
        if (history.length === 0) {
            historyList.innerHTML = '<p class="empty-msg">No recent edits yet.</p>';
            return;
        }

        historyList.innerHTML = history.map((item, index) => `
            <div class="history-item" data-index="${index}">
                <span class="history-item-text">${item.text.substring(0, 60)}${item.text.length > 60 ? '...' : ''}</span>
                <span class="history-item-date">${item.timestamp}</span>
            </div>
        `).join('');

        document.querySelectorAll('.history-item').forEach(item => {
            item.addEventListener('click', () => {
                const index = item.getAttribute('data-index');
                outputText.value = history[index].text;
                showToast('History item loaded');
            });
        });
    }

    clearHistoryBtn.addEventListener('click', () => {
        history = [];
        localStorage.removeItem('quickformat-history');
        renderHistory();
        showToast('History cleared');
    });

    // Update character count
    inputText.addEventListener('input', () => {
        const count = inputText.value.length;
        charCount.textContent = `${count} character${count !== 1 ? 's' : ''}`;
    });

    // Format Text
    formatBtn.addEventListener('click', async () => {
        const text = inputText.value.trim();
        if (!text) {
            showToast('Please enter some text to format');
            return;
        }

        // Show loading state
        formatBtn.disabled = true;
        loader.hidden = false;
        btnText.style.opacity = '0';

        // Simulate a small delay for the "micro-animation" effect
        await new Promise(resolve => setTimeout(resolve, 600));

        try {
            const formatted = formatContent(text);
            outputText.value = formatted;
            saveToHistory(formatted);
            showToast('Text formatted successfully!');
        } catch (error) {
            showToast('An error occurred while formatting');
            console.error(error);
        } finally {
            formatBtn.disabled = false;
            loader.hidden = true;
            btnText.style.opacity = '1';
        }
    });

    // Clear All
    clearBtn.addEventListener('click', () => {
        inputText.value = '';
        outputText.value = '';
        charCount.textContent = '0 characters';
        showToast('Cleared all text');
    });

    // Copy to Clipboard
    copyBtn.addEventListener('click', () => {
        const text = outputText.value;
        if (!text) {
            showToast('Nothing to copy');
            return;
        }

        navigator.clipboard.writeText(text).then(() => {
            showToast('Copied to clipboard!');
        }).catch(err => {
            showToast('Failed to copy');
            console.error(err);
        });
    });

    /**
     * Core Formatting Logic
     */
    function formatContent(text) {
        let result = text;

        // 1. Normalize line breaks (replace multiple newlines with at most two)
        result = result.replace(/\n\s*\n\s*\n+/g, '\n\n');

        // 2. Split into lines for per-line processing
        let lines = result.split('\n');

        lines = lines.map(line => {
            // Trim leading/trailing spaces for each line
            let trimmedLine = line.trim();

            // 3. Normalize bullet points
            // Matches: -, *, +, 1., 2), etc. at the start of a line
            const bulletRegex = /^(\d+[\.\)]|[\-\*\+])\s+/;
            if (bulletRegex.test(trimmedLine)) {
                // Replace any bullet type with a standard "• "
                trimmedLine = trimmedLine.replace(bulletRegex, '• ');
            }

            // 4. Remove extra spaces within the line (multiple spaces -> single space)
            trimmedLine = trimmedLine.replace(/\s\s+/g, ' ');

            return trimmedLine;
        });

        // 5. Rejoin and handle paragraph normalization
        result = lines.join('\n');

        // Ensure there's only one blank line between paragraphs
        result = result.replace(/\n{3,}/g, '\n\n');

        return result.trim();
    }

    /**
     * Toast Notification
     */
    function showToast(message) {
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;
        toastContainer.appendChild(toast);

        // Remove toast after animation ends
        setTimeout(() => {
            toast.remove();
        }, 2500);
    }
});
