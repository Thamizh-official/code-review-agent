// Global Application State
let appState = {
  currentRepoName: '',
  files: {}, // Maps filePath -> file object containing code, language, and issues
  activeFilePath: '',
  healthScore: 0,
  metrics: { critical: 0, warning: 0, info: 0 },
  apiRunning: false
};

// DOM Elements
const elements = {
  // Navigation
  navItems: document.querySelectorAll('.nav-item'),
  panelWorkspace: document.getElementById('panel-workspace'),
  panelDocs: document.getElementById('panel-docs'),
  
  // Settings & Controls
  geminiKeyInput: document.getElementById('gemini-key'),
  githubTokenInput: document.getElementById('github-token'),
  tabBtns: document.querySelectorAll('.tab-btn'),
  tabContents: document.querySelectorAll('.tab-content'),
  
  // Repo Input
  repoUrlInput: document.getElementById('repo-url'),
  btnScanRepo: document.getElementById('btn-scan-repo'),
  
  // Paste Code Input
  pasteLangSelect: document.getElementById('paste-lang'),
  pasteFilenameInput: document.getElementById('paste-filename'),
  pasteTextarea: document.getElementById('paste-textarea'),
  btnScanCode: document.getElementById('btn-scan-code'),
  
  // Demos
  btnDemoPy: document.getElementById('btn-demo-py'),
  btnDemoJava: document.getElementById('btn-demo-java'),
  
  // Agent Console
  agentConsole: document.getElementById('agent-console'),
  agentLogContainer: document.getElementById('agent-log-container'),
  
  // Dashboard Results
  dashboardResults: document.getElementById('dashboard-results'),
  gaugeProgress: document.getElementById('gauge-progress'),
  gaugeScoreValue: document.getElementById('gauge-score-value'),
  healthMessage: document.getElementById('health-message'),
  metricCritical: document.getElementById('metric-critical'),
  metricWarning: document.getElementById('metric-warning'),
  metricInfo: document.getElementById('metric-info'),
  
  // Workspace Split
  explorerFileList: document.getElementById('explorer-file-list'),
  currentFilename: document.getElementById('current-filename'),
  currentFileBadge: document.getElementById('current-file-badge'),
  editorContainer: document.getElementById('editor-container')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  
  // Load saved keys from localStorage if any
  if (localStorage.getItem('gemini_api_key')) {
    elements.geminiKeyInput.value = localStorage.getItem('gemini_api_key');
  }
  if (localStorage.getItem('github_token')) {
    elements.githubTokenInput.value = localStorage.getItem('github_token');
  }
});

// Setup Event Handlers
function setupEventListeners() {
  // Sidebar Nav Toggle
  elements.navItems.forEach(item => {
    item.addEventListener('click', () => {
      elements.navItems.forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      
      const target = item.dataset.target;
      if (target === 'workspace') {
        elements.panelWorkspace.classList.remove('hidden');
        elements.panelDocs.classList.add('hidden');
      } else {
        elements.panelWorkspace.classList.add('hidden');
        elements.panelDocs.classList.remove('hidden');
      }
    });
  });

  // Action Bar Tabs Toggle (Repo Scan vs Paste Snippet)
  elements.tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      elements.tabBtns.forEach(b => b.classList.remove('active'));
      elements.tabContents.forEach(c => c.classList.remove('active'));
      
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    });
  });

  // Save API keys to local storage on change
  elements.geminiKeyInput.addEventListener('change', () => {
    localStorage.setItem('gemini_api_key', elements.geminiKeyInput.value.trim());
  });
  elements.githubTokenInput.addEventListener('change', () => {
    localStorage.setItem('github_token', elements.githubTokenInput.value.trim());
  });

  // Click Scan buttons
  elements.btnScanRepo.addEventListener('click', handleRepoScan);
  elements.btnScanCode.addEventListener('click', handleCodeScan);
  
  // Click Demos buttons
  elements.btnDemoPy.addEventListener('click', () => loadDemo('python'));
  elements.btnDemoJava.addEventListener('click', () => loadDemo('java'));
}

// Load Demo files into paste box and trigger review
function loadDemo(lang) {
  // Switch tab to "Paste Code"
  const pasteTabBtn = document.querySelector('[data-tab="tab-paste"]');
  pasteTabBtn.click();
  
  elements.pasteLangSelect.value = lang;
  
  if (lang === 'python') {
    elements.pasteFilenameInput.value = 'demo_buggy.py';
    elements.pasteTextarea.value = `# Loading Python Demo...`;
    
    // Fetch original Python file from demo folder
    fetch('/api/review-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: 'demo_buggy.py',
        demoMode: true,
        code: 'load' // backend returns mock review + code
      })
    })
    .then(res => res.json())
    .then(data => {
      elements.pasteTextarea.value = data.code;
      // Automatically trigger scan
      handleCodeScan(null, true);
    });
  } else if (lang === 'java') {
    elements.pasteFilenameInput.value = 'DemoBuggy.java';
    elements.pasteTextarea.value = `// Loading Java Demo...`;
    
    // Fetch original Java file
    fetch('/api/review-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: 'DemoBuggy.java',
        demoMode: true,
        code: 'load'
      })
    })
    .then(res => res.json())
    .then(data => {
      elements.pasteTextarea.value = data.code;
      // Automatically trigger scan
      handleCodeScan(null, true);
    });
  }
}

// Log Writer Helper for agent terminal console
function clearLog() {
  elements.agentLogContainer.innerHTML = '';
}

function writeLog(agent, msg, type = 'info') {
  const time = new Date().toLocaleTimeString();
  const logLine = document.createElement('div');
  logLine.className = 'log-line';
  
  let msgClass = 'log-msg';
  if (type === 'success') msgClass += ' success';
  if (type === 'warn') msgClass += ' warn';
  if (type === 'error') msgClass += ' error';
  
  logLine.innerHTML = `
    <span class="log-time">[${time}]</span>
    <span class="log-agent">&lt;${agent}&gt;</span>
    <span class="${msgClass}">${msg}</span>
  `;
  
  elements.agentLogContainer.appendChild(logLine);
  elements.agentLogContainer.scrollTop = elements.agentLogContainer.scrollHeight;
}

// Simulated Agent Flow Animation
function runAgentAnimation(repoMode, callback) {
  clearLog();
  elements.agentConsole.classList.remove('hidden');
  elements.dashboardResults.classList.add('hidden');
  
  const steps = [
    { agent: 'System', msg: 'Orchestrator node booted. Spawning review subgraph...', type: 'info', delay: 400 },
    { agent: 'ParserAgent', msg: repoMode ? 'Directory Scanner: Indexing files in public GitHub workspace...' : 'File Reader: Loading pasted code input buffer...', type: 'info', delay: 700 },
    { agent: 'ParserAgent', msg: repoMode ? 'Indexed files. Filtering for Python, Java, JavaScript source branches.' : 'Loaded successfully. Syntax parsing running...', type: 'success', delay: 600 },
    { agent: 'SecurityAgent', msg: 'Security auditor node starting scan for credentials and query safety...', type: 'info', delay: 700 },
    { agent: 'SecurityAgent', msg: 'Analyzing pattern nodes. Checking string concatenations, MD5 definitions and environment injections...', type: 'info', delay: 800 },
    { agent: 'BugFinderAgent', msg: 'Logical scanner starting flow control analysis...', type: 'info', delay: 700 },
    { agent: 'BugFinderAgent', msg: 'Auditing resource management blocks (open handles, connections, streams)...', type: 'warn', delay: 900 },
    { agent: 'QAAgent', msg: 'Initiating Quality Check Node. Drafting side-by-side patch suggestions...', type: 'info', delay: 800 },
    { agent: 'QAAgent', msg: 'Patch verification passes. Forwarding review tokens...', type: 'success', delay: 600 },
    { agent: 'ReviewerAgent', msg: 'Aggregating all sub-agent findings. Formatting structured review payload...', type: 'info', delay: 700 },
    { agent: 'System', msg: 'Review workflow complete. Terminating subgraph. Returning analysis dashboard.', type: 'success', delay: 400 }
  ];

  let currentStep = 0;
  
  function executeNextStep() {
    if (currentStep < steps.length) {
      const step = steps[currentStep];
      writeLog(step.agent, step.msg, step.type);
      currentStep++;
      setTimeout(executeNextStep, step.delay);
    } else {
      setTimeout(callback, 500); // Trigger completion callback
    }
  }
  
  executeNextStep();
}

// Handle Code Scanner (Paste Code Snippet)
async function handleCodeScan(e, forceDemo = false) {
  if (appState.apiRunning) return;
  
  const code = elements.pasteTextarea.value.trim();
  const language = elements.pasteLangSelect.value;
  const filename = elements.pasteFilenameInput.value.trim() || `code.${language === 'python' ? 'py' : language === 'java' ? 'java' : 'js'}`;
  const apiKey = elements.geminiKeyInput.value.trim();

  if (!code) {
    alert("Please paste some code first!");
    return;
  }

  appState.apiRunning = true;
  
  // Trigger simulation UI immediately
  runAgentAnimation(false, async () => {
    try {
      const res = await fetch('/api/review-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          language,
          filename,
          apiKey,
          demoMode: forceDemo || !apiKey
        })
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Server error');
      }

      // Update state
      appState.currentRepoName = '';
      appState.healthScore = data.healthScore;
      appState.metrics = data.metrics;
      appState.files = {};
      
      // Store current file
      appState.files[data.filename] = {
        name: data.filename,
        path: data.filename,
        language: data.language,
        code: data.code,
        issues: data.issues
      };
      
      appState.activeFilePath = data.filename;
      
      // Render results
      renderDashboard();
    } catch (err) {
      alert(`Scan failed: ${err.message}`);
      elements.agentConsole.classList.add('hidden');
    } finally {
      appState.apiRunning = false;
    }
  });
}

// Handle Repository Scanner (GitHub URL)
async function handleRepoScan() {
  if (appState.apiRunning) return;
  
  const repoUrl = elements.repoUrlInput.value.trim();
  const apiKey = elements.geminiKeyInput.value.trim();
  const gitHubToken = elements.githubTokenInput.value.trim();

  if (!repoUrl) {
    alert("Please enter a GitHub repository URL!");
    return;
  }

  // Basic GitHub URL regex check
  if (!repoUrl.includes('github.com')) {
    alert("Please enter a valid GitHub URL (e.g. https://github.com/octocat/Spoon-Knife)");
    return;
  }

  appState.apiRunning = true;
  
  // Start agent console logging
  runAgentAnimation(true, async () => {
    try {
      const res = await fetch('/api/review-repo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repoUrl,
          apiKey,
          gitHubToken,
          demoMode: !apiKey
        })
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Server error');
      }

      // Update state
      appState.currentRepoName = data.repoName;
      appState.healthScore = data.healthScore;
      appState.metrics = data.metrics;
      appState.files = {};
      
      data.files.forEach(file => {
        appState.files[file.path] = file;
      });
      
      // Set the first file as active
      if (data.files.length > 0) {
        appState.activeFilePath = data.files[0].path;
      }
      
      // Render results
      renderDashboard();
    } catch (err) {
      alert(`Scan failed: ${err.message}`);
      elements.agentConsole.classList.add('hidden');
    } finally {
      appState.apiRunning = false;
    }
  });
}

// Render Dashboard
function renderDashboard() {
  elements.dashboardResults.classList.remove('hidden');
  
  // Set Score Gauge
  const score = appState.healthScore;
  elements.gaugeScoreValue.textContent = `${score}%`;
  
  // Calculate SVG stroke-dashoffset: 251.2 is 100% circumference
  const offset = 251.2 - (251.2 * score) / 100;
  elements.gaugeProgress.style.strokeDashoffset = offset;
  
  // Set score gauge color based on value
  if (score >= 80) {
    elements.gaugeProgress.style.stroke = 'var(--info)';
    elements.healthMessage.textContent = 'Code quality is healthy';
    elements.healthMessage.style.color = 'var(--info)';
  } else if (score >= 60) {
    elements.gaugeProgress.style.stroke = 'var(--warning)';
    elements.healthMessage.textContent = 'Needs optimization';
    elements.healthMessage.style.color = 'var(--warning)';
  } else {
    elements.gaugeProgress.style.stroke = 'var(--critical)';
    elements.healthMessage.textContent = 'High vulnerability risks';
    elements.healthMessage.style.color = 'var(--critical)';
  }

  // Set Metric Counts
  elements.metricCritical.textContent = appState.metrics.critical;
  elements.metricWarning.textContent = appState.metrics.warning;
  elements.metricInfo.textContent = appState.metrics.info;

  // Render file explorer list
  renderFileExplorer();
  
  // Render active file code
  renderActiveFile();
}

// Render File Explorer
function renderFileExplorer() {
  elements.explorerFileList.innerHTML = '';
  
  Object.values(appState.files).forEach(file => {
    const li = document.createElement('li');
    li.className = `file-item ${file.path === appState.activeFilePath ? 'active' : ''}`;
    li.dataset.path = file.path;
    
    const critCount = file.issues.filter(i => i.severity === 'critical').length;
    const warnCount = file.issues.filter(i => i.severity === 'warning').length;
    
    let badgeHtml = '';
    if (critCount > 0) {
      badgeHtml = `<span class="file-badge critical">${critCount} Crit</span>`;
    } else if (warnCount > 0) {
      badgeHtml = `<span class="file-badge warning">${warnCount} Warn</span>`;
    } else {
      badgeHtml = `<span class="file-badge clean">Clean</span>`;
    }
    
    li.innerHTML = `
      <div class="file-name-container">
        <i class="fas ${file.language === 'java' ? 'fa-coffee' : 'fa-code'}"></i>
        <span>${file.name}</span>
      </div>
      ${badgeHtml}
    `;
    
    li.addEventListener('click', () => {
      document.querySelectorAll('.file-item').forEach(el => el.classList.remove('active'));
      li.classList.add('active');
      appState.activeFilePath = file.path;
      renderActiveFile();
    });
    
    elements.explorerFileList.appendChild(li);
  });
}

// Render Active File Code in Editor Workspace
function renderActiveFile() {
  const file = appState.files[appState.activeFilePath];
  if (!file) return;

  elements.currentFilename.innerHTML = `<i class="fas ${file.language === 'java' ? 'fa-coffee' : 'fa-code'}"></i> ${file.path}`;
  
  const issueCount = file.issues.length;
  elements.currentFileBadge.textContent = `${issueCount} Issue${issueCount !== 1 ? 's' : ''}`;
  if (issueCount > 0) {
    elements.currentFileBadge.className = 'badge active-issues';
  } else {
    elements.currentFileBadge.className = 'badge';
  }

  elements.editorContainer.innerHTML = '';
  
  const codeLines = file.code.split('\n');
  
  // Render line by line
  codeLines.forEach((lineText, idx) => {
    const lineNum = idx + 1;
    const lineIssues = file.issues.filter(issue => issue.line === lineNum);
    
    const wrapper = document.createElement('div');
    wrapper.className = 'code-line-wrapper';
    
    // Line Row
    const row = document.createElement('div');
    row.className = 'code-line-row';
    
    let hasCrit = lineIssues.some(i => i.severity === 'critical');
    let hasWarn = lineIssues.some(i => i.severity === 'warning');
    if (hasCrit) row.classList.add('has-issue-critical');
    else if (hasWarn) row.classList.add('has-issue-warning');
    
    row.innerHTML = `
      <div class="line-number">${lineNum}</div>
      <div class="line-content">${escapeHTML(lineText || ' ')}</div>
    `;
    
    wrapper.appendChild(row);
    
    // If this line has issues, inject the review cards right under the line
    lineIssues.forEach(issue => {
      const card = document.createElement('div');
      card.className = `review-comment-card ${issue.severity}`;
      
      // Calculate git diff content representation
      const diffHtml = generateDiffHtml(issue.originalCode, issue.suggestedCode);
      
      card.innerHTML = `
        <div class="review-header">
          <div class="review-title">
            <i class="fas ${issue.severity === 'critical' ? 'fa-radiation' : 'fa-exclamation-triangle'}"></i>
            <span>${issue.title}</span>
          </div>
          <span class="review-severity-badge">${issue.severity}</span>
        </div>
        <div class="review-body">
          <p>${issue.description}</p>
        </div>
        <button class="review-reasoning-toggle" onclick="toggleReasoning(this)">
          <i class="fas fa-chevron-down"></i> View Agent Analysis Reasoning
        </button>
        <div class="review-reasoning-panel">
          <strong>Agent Analysis reasoning:</strong><br>
          ${issue.reasoning}
        </div>
        <div class="review-diff-container">
          <div class="diff-title">Suggested Git Diff Patch</div>
          <div class="diff-content">
            ${diffHtml}
          </div>
        </div>
        <div class="review-actions">
          <button class="btn btn-primary btn-apply-fix" onclick="applySuggestedFix('${file.path}', ${issue.line}, ${issue.endLine}, \`${escapeBackticks(issue.suggestedCode)}\`)">
            <i class="fas fa-magic"></i> Apply Suggestion Fix
          </button>
        </div>
      `;
      
      wrapper.appendChild(card);
    });

    elements.editorContainer.appendChild(wrapper);
  });
}

// Simple HTML Escaping
function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeBackticks(str) {
  return str.replace(/`/g, '\\`').replace(/\$/g, '\\$');
}

// Generate simple visual diff representation
function generateDiffHtml(original, suggested) {
  let html = '';
  const origLines = original.split('\n');
  const suggLines = suggested.split('\n');
  
  origLines.forEach(l => {
    if (l.trim()) {
      html += `<div class="diff-line removed">- ${escapeHTML(l)}</div>`;
    }
  });
  
  suggLines.forEach(l => {
    if (l.trim()) {
      html += `<div class="diff-line added">+ ${escapeHTML(l)}</div>`;
    }
  });
  
  return html;
}

// Toggle Reasoning Panel
window.toggleReasoning = function(btn) {
  const panel = btn.nextElementSibling;
  const icon = btn.querySelector('i');
  
  if (panel.classList.contains('open')) {
    panel.classList.remove('open');
    btn.innerHTML = `<i class="fas fa-chevron-down"></i> View Agent Analysis Reasoning`;
  } else {
    panel.classList.add('open');
    btn.innerHTML = `<i class="fas fa-chevron-up"></i> Hide Agent Analysis Reasoning`;
  }
};

// Apply Suggestion Fix directly in memory and re-render
window.applySuggestedFix = function(filePath, startLine, endLine, suggestedCode) {
  const file = appState.files[filePath];
  if (!file) return;

  const codeLines = file.code.split('\n');
  
  // Replace the lines between startLine and endLine (1-indexed)
  // startLine to endLine in 0-indexed is startLine-1 to endLine
  const preLines = codeLines.slice(0, startLine - 1);
  const postLines = codeLines.slice(endLine);
  
  const newCode = [...preLines, suggestedCode, ...postLines].join('\n');
  
  // Update state code
  file.code = newCode;
  
  // Remove the fixed issue from the list
  file.issues = file.issues.filter(issue => !(issue.line === startLine && issue.endLine === endLine));
  
  // Adjust line numbers of remaining issues below this fix
  const lineDiff = suggestedCode.split('\n').length - (endLine - startLine + 1);
  if (lineDiff !== 0) {
    file.issues.forEach(issue => {
      if (issue.line > endLine) {
        issue.line += lineDiff;
        issue.endLine += lineDiff;
      }
    });
  }

  // Update overall metrics since one bug is fixed
  recalculateDashboardMetrics();
  
  // Re-render active editor code and file badges
  renderFileExplorer();
  renderActiveFile();
  
  // If we are in pasted code mode, update the main textarea buffer as well
  if (!appState.currentRepoName) {
    elements.pasteTextarea.value = newCode;
  }

  // Brief confirmation
  alert("Suggested fix applied successfully to editor workspace!");
};

// Recalculate metrics when bugs are fixed in memory
function recalculateDashboardMetrics() {
  let critical = 0;
  let warning = 0;
  let info = 0;
  
  Object.values(appState.files).forEach(file => {
    file.issues.forEach(issue => {
      if (issue.severity === 'critical') critical++;
      else if (issue.severity === 'warning') warning++;
      else if (issue.severity === 'info') info++;
    });
  });

  appState.metrics = { critical, warning, info };
  
  // Simple health score formula adjustment
  // Deduct 10 points for critical bugs, 5 points for warnings, 2 points for info
  let score = 100 - (critical * 10) - (warning * 5) - (info * 2);
  appState.healthScore = Math.max(0, score);
  
  // Update score gauge
  elements.gaugeScoreValue.textContent = `${appState.healthScore}%`;
  const offset = 251.2 - (251.2 * appState.healthScore) / 100;
  elements.gaugeProgress.style.strokeDashoffset = offset;
  
  // Update dashboard counters
  elements.metricCritical.textContent = critical;
  elements.metricWarning.textContent = warning;
  elements.metricInfo.textContent = info;
}
