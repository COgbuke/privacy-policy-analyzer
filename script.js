// ============================================
// DISCLAIMER MODAL LOGIC
// ============================================

const disclaimerModal = document.getElementById('disclaimer-modal');
const acceptDisclaimerBtn = document.getElementById('accept-disclaimer');
const showDisclaimerLink = document.getElementById('show-disclaimer');

// Check if user has already accepted disclaimer
const hasAcceptedDisclaimer = localStorage.getItem('disclaimerAccepted');

if (!hasAcceptedDisclaimer) {
    // Show modal on page load
    if (disclaimerModal) {
        disclaimerModal.classList.add('active');
        
        // Disable main interface until accepted
        const mainContent = document.querySelector('.main-content');
        if (mainContent) {
            mainContent.style.pointerEvents = 'none';
            mainContent.style.opacity = '0.5';
        }
    }
} else {
    // User has accepted, hide modal and enable interface
    if (disclaimerModal) {
        disclaimerModal.classList.remove('active');
    }
}

// Accept disclaimer button
if (acceptDisclaimerBtn) {
    acceptDisclaimerBtn.addEventListener('click', () => {
        // Store acceptance in localStorage
        localStorage.setItem('disclaimerAccepted', 'true');
        localStorage.setItem('disclaimerAcceptedDate', new Date().toISOString());
        
        // Hide modal
        if (disclaimerModal) {
            disclaimerModal.classList.remove('active');
        }
        
        // Enable main interface
        const mainContent = document.querySelector('.main-content');
        if (mainContent) {
            mainContent.style.pointerEvents = 'auto';
            mainContent.style.opacity = '1';
        }
    });
}

// Show disclaimer from footer link
if (showDisclaimerLink) {
    showDisclaimerLink.addEventListener('click', (e) => {
        e.preventDefault();
        if (disclaimerModal) {
            disclaimerModal.classList.add('active');
        }
    });
}



// API Configuration
const API_BASE_URL = 'https://privacy-policy-analyzer-backend.onrender.com';

// DOM Elements
const tabs = document.querySelectorAll('.tab-button');
const tabContents = document.querySelectorAll('.tab-content');
const policyTextArea = document.getElementById('policy-text');
const analyzeTextBtn = document.getElementById('analyze-text-btn');
const uploadArea = document.getElementById('upload-area');
const fileInput = document.getElementById('file-input');
const fileInfo = document.getElementById('file-info');
const fileName = document.getElementById('file-name');
const removeFileBtn = document.getElementById('remove-file-btn');
const analyzeFileBtn = document.getElementById('analyze-file-btn');
const loading = document.getElementById('loading');
const results = document.getElementById('results');
const error = document.getElementById('error');
const summaryContent = document.getElementById('summary-content');
const readingLevel = document.getElementById('reading-level');
const redFlagsGrid = document.getElementById('red-flags-grid');
const analyzeAnotherBtn = document.getElementById('analyze-another-btn');
const downloadReportBtn = document.getElementById('download-report-btn');
const tryAgainBtn = document.getElementById('try-again-btn');
const errorMessage = document.getElementById('error-message');

// State
let selectedFile = null;
let analysisResult = null;

// Red Flag Categories
const RED_FLAG_CATEGORIES = {
    category_1: "Broad Data Collection Rights",
    category_2: "Third-Party Data Sharing/Selling",
    category_3: "Automatic Policy Changes Without Notice",
    category_4: "Limited Liability/Limited Recourse",
    category_5: "Forced Arbitration",
    category_6: "Vague/Indefinite Data Retention",
    category_7: "IP Rights Transfer",
    category_8: "Limited/Nonexistent User Rights",
    category_9: "Vague Language"
};

// Test backend connection on page load
window.addEventListener('DOMContentLoaded', async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/health`);
        const data = await response.json();
        
        if (data.success) {
            console.log('✅ Backend connected:', data.message);
            showConnectionStatus('Backend connected', 'success');
        }
    } catch (err) {
        console.error('❌ Backend connection failed:', err);
        showConnectionStatus('Cannot connect to backend. Make sure server is running on port 3000.', 'error');
    }
});

// Show connection status
function showConnectionStatus(message, type) {
    const statusDiv = document.createElement('div');
    statusDiv.className = `connection-status ${type}`;
    statusDiv.textContent = message;
    statusDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 8px;
        font-weight: 500;
        z-index: 1000;
        animation: slideIn 0.3s ease;
        ${type === 'success' ? 'background: #d1fae5; color: #065f46; border: 1px solid #10b981;' : 'background: #fee2e2; color: #991b1b; border: 1px solid #ef4444;'}
    `;
    document.body.appendChild(statusDiv);
    
    setTimeout(() => {
        statusDiv.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => statusDiv.remove(), 300);
    }, 3000);
}

// Tab Switching
tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const tabName = tab.dataset.tab;
        
        // Update active tab
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        // Update active content
        tabContents.forEach(content => {
            content.classList.remove('active');
            if (content.id === `${tabName}-tab`) {
                content.classList.add('active');
            }
        });
    });
});

// File Upload - Click to browse
uploadArea.addEventListener('click', () => {
    fileInput.click();
});

// File Upload - Handle file selection
fileInput.addEventListener('change', (e) => {
    handleFileSelection(e.target.files[0]);
});

// File Upload - Drag and drop
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
    
    const file = e.dataTransfer.files[0];
    handleFileSelection(file);
});

// Handle File Selection
function handleFileSelection(file) {
    if (!file) return;
    
    // Validate file type
    const validTypes = ['.txt', '.pdf', '.docx'];
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
    
    if (!validTypes.includes(fileExtension)) {
        showError('Invalid file type. Please upload a .txt, .pdf, or .docx file.');
        return;
    }
    
    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
        showError('File too large. Maximum size is 10MB.');
        return;
    }
    
    selectedFile = file;
    fileName.textContent = `📄 ${file.name} (${formatFileSize(file.size)})`;
    uploadArea.style.display = 'none';
    fileInfo.style.display = 'flex';
    analyzeFileBtn.style.display = 'block';
}

// Remove File
removeFileBtn.addEventListener('click', () => {
    selectedFile = null;
    fileInput.value = '';
    uploadArea.style.display = 'block';
    fileInfo.style.display = 'none';
    analyzeFileBtn.style.display = 'none';
});

// Analyze Text
analyzeTextBtn.addEventListener('click', () => {
    const text = policyTextArea.value.trim();
    
    if (!text) {
        showError('Please paste some text to analyze.');
        return;
    }
    
    if (text.length < 100) {
        showError('Text too short. Please paste a complete privacy policy (minimum 100 characters).');
        return;
    }
    
    analyzePolicy({ type: 'text', content: text });
});

// Analyze File
analyzeFileBtn.addEventListener('click', () => {
    if (!selectedFile) {
        showError('Please select a file to analyze.');
        return;
    }
    
    analyzePolicy({ type: 'file', content: selectedFile });
});

// Analyze Policy (Main Function)
async function analyzePolicy(data) {
    // Hide previous results/errors
    hideAllStates();
    
    // Show loading
    loading.style.display = 'block';
    
    try {
        let response;
        
        if (data.type === 'text') {
            // Send text to API
            response = await fetch(`${API_BASE_URL}/api/analyze`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ policyText: data.content })
            });
        } else {
            // Send file to API
            const formData = new FormData();
            formData.append('file', data.content);
            
            response = await fetch(`${API_BASE_URL}/api/analyze`, {
                method: 'POST',
                body: formData
            });
        }
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
        }
        
        const result = await response.json();
        
        if (result.success) {
            analysisResult = result.data;
            displayResults(result.data);
        } else {
            throw new Error(result.error || 'Analysis failed');
        }
        
    } catch (err) {
        console.error('Analysis error:', err);
        let errorMsg = err.message || 'Failed to analyze policy. Please try again.';
        
        // Add helpful context for common errors
        if (err.message.includes('Failed to fetch')) {
            errorMsg = 'Cannot connect to backend server. Make sure the server is running on http://localhost:3000';
        } else if (err.message.includes('quota')) {
            errorMsg = 'OpenAI API quota exceeded. Please check your API credits or use an alternative provider (see QUOTA_SOLUTIONS.md).';
        }
        
        showError(errorMsg);
    } finally {
        loading.style.display = 'none';
    }
}

// Display Results
function displayResults(data) {
    // Display summary
    summaryContent.textContent = data.summary || 'No summary available.';
    
    // Display reading level (if available)
    if (data.readingLevel) {
        readingLevel.textContent = `Grade ${data.readingLevel}`;
    }
    
    // Display red flags
    displayRedFlags(data.red_flags || {});
    
    // Show results
    results.style.display = 'block';
    
    // Scroll to results
    results.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Display Red Flags
function displayRedFlags(redFlags) {
    redFlagsGrid.innerHTML = '';
    
    let totalFlags = 0;
    
    // Count total flags
    Object.values(redFlags).forEach(category => {
        totalFlags += category.count || 0;
    });
    
    // If no red flags
    if (totalFlags === 0) {
        redFlagsGrid.innerHTML = `
            <div class="no-red-flags">
                <div style="font-size: 3rem;">✅</div>
                <p>No concerning red flags detected in this policy!</p>
            </div>
        `;
        return;
    }
    
    // Display each category
    Object.entries(redFlags).forEach(([categoryKey, categoryData]) => {
        const categoryName = RED_FLAG_CATEGORIES[categoryKey] || categoryKey;
        const count = categoryData.count || 0;
        const examples = categoryData.examples || [];
        
        // Determine severity
        let severity = 'low';
        if (count >= 3) severity = 'high';
        else if (count >= 1) severity = 'medium';
        
        const card = document.createElement('div');
        card.className = `red-flag-card severity-${severity}`;
        
        card.innerHTML = `
            <div class="red-flag-header">
                <div class="red-flag-title">${categoryName}</div>
                <div class="red-flag-count count-${count}">${count}</div>
            </div>
            <div class="red-flag-examples">
                ${examples.length > 0 ? 
                    examples.slice(0, 2).map(ex => 
                        `<div class="red-flag-example">"${escapeHtml(ex)}"</div>`
                    ).join('') 
                    : '<p style="color: #9ca3af; font-style: italic;">No examples found</p>'
                }
            </div>
        `;
        
        redFlagsGrid.appendChild(card);
    });
}

// Analyze Another
analyzeAnotherBtn.addEventListener('click', () => {
    hideAllStates();
    policyTextArea.value = '';
    selectedFile = null;
    fileInput.value = '';
    uploadArea.style.display = 'block';
    fileInfo.style.display = 'none';
    analyzeFileBtn.style.display = 'none';
    
    // Switch to paste tab
    tabs[0].click();
});

// Download Report
downloadReportBtn.addEventListener('click', () => {
    if (!analysisResult) return;
    
    // Create text report
    let report = 'PRIVACY POLICY ANALYSIS REPORT\n';
    report += '='.repeat(50) + '\n\n';
    report += `Generated: ${new Date().toLocaleString()}\n\n`;
    report += 'DISCLAIMER: This analysis is generated by AI and should not be considered legal advice.\n';
    report += 'Always consult qualified legal professionals for privacy matters.\n';
    report += '='.repeat(50) + '\n\n';
    report += 'SUMMARY\n';
    report += '-'.repeat(50) + '\n';
    report += analysisResult.summary + '\n\n';
    report += 'RED FLAGS DETECTED\n';
    report += '-'.repeat(50) + '\n';
    
    Object.entries(analysisResult.red_flags || {}).forEach(([key, data]) => {
        const categoryName = RED_FLAG_CATEGORIES[key] || key;
        report += `\n${categoryName}: ${data.count} issue(s)\n`;
        if (data.examples && data.examples.length > 0) {
            data.examples.forEach(ex => {
                report += `  - "${ex}"\n`;
            });
        }
    });
    
    // Download
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `privacy-policy-analysis-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
});

// Try Again (after error)
tryAgainBtn.addEventListener('click', () => {
    hideAllStates();
});

// Show Error
function showError(message) {
    hideAllStates();
    errorMessage.textContent = message;
    error.style.display = 'block';
}

// Hide All States
function hideAllStates() {
    loading.style.display = 'none';
    results.style.display = 'none';
    error.style.display = 'none';
}

// Helper: Format File Size
function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// Helper: Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Add CSS for connection status animation
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);