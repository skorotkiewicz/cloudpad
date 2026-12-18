  // ============ STATE ============
  const state = {
    content: '',
    history: [],
    historyIndex: -1,
    maxHistory: 50,
    theme: 'dark',
    focusMode: false,
    recording: true,
    stats: { words: 0, chars: 0, lines: 1, charsNoSpace: 0 },
    typingParticles: [],
    lastSave: null,
    autoSaveTimer: null,
  };

  // ============ ELEMENTS ============
  const els = {
    textarea: document.getElementById('textarea'),
    shell: document.getElementById('shell'),
    lineNumbers: document.getElementById('lineNumbers'),
    highlights: document.getElementById('highlights'),
    wordCount: document.getElementById('wordCount'),
    charCount: document.getElementById('charCount'),
    lineCol: document.getElementById('lineCol'),
    encoding: document.getElementById('encoding'),
    indentStyle: document.getElementById('indentStyle'),
    recordingStatus: document.getElementById('recordingStatus'),
    actionBar: document.getElementById('actionBar'),
    cmdPalette: document.getElementById('cmdPalette'),
    cmdInput: document.getElementById('cmdInput'),
    cmdList: document.getElementById('cmdList'),
    toastContainer: document.getElementById('toastContainer'),
    fileInput: document.getElementById('fileInput'),
    particles: document.getElementById('particles'),
  };

  // ============ COMMANDS ============
  const commands = [
    { id: 'save', label: 'Save to File', desc: 'Download current content as .txt', keys: 'Ctrl+S', action: saveFile },
    { id: 'load', label: 'Load from File', desc: 'Open a text file', keys: 'Ctrl+O', action: loadFile },
    { id: 'clear', label: 'Clear All', desc: 'Erase everything', keys: 'Ctrl+Shift+X', action: clearAll },
    { id: 'stats', label: 'Show Statistics', desc: 'Detailed text analysis', keys: 'Ctrl+Shift+S', action: showStats },
    { id: 'theme', label: 'Toggle Theme', desc: 'Switch dark/light mode', keys: 'Ctrl+Shift+T', action: toggleTheme },
    { id: 'focus', label: 'Toggle Focus Mode', desc: 'Hide UI chrome', keys: 'F11', action: toggleFocus },
    { id: 'wordcount', label: 'Word Count Details', desc: 'Breakdown of words, chars, lines', keys: '', action: showWordCount },
    { id: 'uppercase', label: 'Convert to UPPERCASE', desc: 'Transform all text', keys: '', action: () => transformText(t => t.toUpperCase()) },
    { id: 'lowercase', label: 'Convert to lowercase', desc: 'Transform all text', keys: '', action: () => transformText(t => t.toLowerCase()) },
    { id: 'titlecase', label: 'Convert to Title Case', desc: 'Capitalize each word', keys: '', action: () => transformText(t => t.replace(/\w\S*/g, w => w.charAt(0).toUpperCase() + w.substr(1).toLowerCase())) },
    { id: 'reverse', label: 'Reverse Text', desc: 'Flip the entire content', keys: '', action: () => transformText(t => t.split('').reverse().join('')) },
    { id: 'shuffle', label: 'Shuffle Lines', desc: 'Randomize line order', keys: '', action: shuffleLines },
    { id: 'sort', label: 'Sort Lines', desc: 'Alphabetically sort lines', keys: '', action: sortLines },
    { id: 'dedupe', label: 'Remove Duplicate Lines', desc: 'Keep only unique lines', keys: '', action: dedupeLines },
    { id: 'trim', label: 'Trim Whitespace', desc: 'Remove leading/trailing spaces per line', keys: '', action: () => transformText(t => t.split('\n').map(l => l.trim()).join('\n')) },
    { id: 'linenos', label: 'Add Line Numbers', desc: 'Prefix each line with number', keys: '', action: addLineNumbers },
    { id: 'timestamp', label: 'Insert Timestamp', desc: 'Add current date/time at cursor', keys: '', action: insertTimestamp },
    { id: 'lorem', label: 'Insert Lorem Ipsum', desc: 'Generate placeholder text', keys: '', action: insertLorem },
    { id: 'zen', label: 'Zen Mode', desc: 'Minimal distraction-free writing', keys: '', action: toggleZen },
    { id: 'export', label: 'Export as HTML', desc: 'Save styled HTML version', keys: '', action: exportHTML },
    { id: 'speak', label: 'Read Aloud', desc: 'Text-to-speech', keys: '', action: speakText },
  ];

  let cmdFilter = '';
  let cmdSelectedIndex = 0;

  // ============ INIT ============
  function init() {
    createBackgroundParticles();
    renderLineNumbers();
    updateStats();
    renderCommands();
    bindEvents();
    loadFromStorage();
    startAutoSave();
    requestAnimationFrame(animateBackground);
  }

  // ============ BACKGROUND ============
  function createBackgroundParticles() {
    const count = 30;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'particle';
      p.style.left = Math.random() * 100 + '%';
      p.style.animationDelay = Math.random() * 8 + 's';
      p.style.animationDuration = (6 + Math.random() * 4) + 's';
      els.particles.appendChild(p);
    }
  }

  function animateBackground() {
    requestAnimationFrame(animateBackground);
  }

  // ============ TYPING PARTICLES ============
  function spawnTypingParticle(x, y) {
    const particle = document.createElement('div');
    particle.className = 'typing-particle';
    particle.style.left = x + 'px';
    particle.style.top = y + 'px';
    const hue = 160 + Math.random() * 40;
    particle.style.background = `hsl(${hue}, 100%, 50%)`;
    particle.style.width = particle.style.height = (2 + Math.random() * 4) + 'px';
    document.body.appendChild(particle);
    setTimeout(() => particle.remove(), 600);
  }

  // ============ RIPPLE ============
  function createRipple(x, y, element) {
    const ripple = document.createElement('div');
    ripple.className = 'ripple';
    const size = Math.max(element.offsetWidth, element.offsetHeight);
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = (x - element.getBoundingClientRect().left - size / 2) + 'px';
    ripple.style.top = (y - element.getBoundingClientRect().top - size / 2) + 'px';
    element.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  }

  // ============ SYNTAX HIGHLIGHTING ============
  function highlightCode(text) {
    // Simple regex-based highlighting for common patterns
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\b(const|let|var|function|return|if|else|for|while|class|import|export|from|async|await|try|catch|finally|new|this|super|extends|implements|interface|type|enum|public|private|protected|static|abstract|default|switch|case|break|continue|do|in|of|instanceof|typeof|void|delete|yield)\b/g, '<span class="token keyword">$1</span>')
      .replace(/\b(true|false|null|undefined)\b/g, '<span class="token keyword">$1</span>')
      .replace(/("([^"\\]|\\.)*"|'([^'\\]|\\.)*'|`([^`\\]|\\.)*`)/g, '<span class="token string">$1</span>')
      .replace(/\b(\d+\.?\d*)\b/g, '<span class="token number">$1</span>')
      .replace(/(\/\/.*$)/gm, '<span class="token comment">$1</span>')
      .replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="token comment">$1</span>')
      .replace(/\b([a-zA-Z_$][\w$]*)\s*(?=\()/g, '<span class="token function">$1</span>')
      .replace(/([{}()\[\]])/g, '<span class="token bracket">$1</span>')
      .replace(/([=+\-*/%<>!&|^~?:])/g, '<span class="token operator">$1</span>');
  }

  // ============ LINE NUMBERS ============
  function renderLineNumbers() {
    const lines = state.content.split('\n');
    const lineCount = Math.max(lines.length, 1);
    let html = '';
    for (let i = 1; i <= lineCount; i++) {
      html += `<div class="line" data-line="${i}">${i}</div>`;
    }
    els.lineNumbers.innerHTML = html;
  }

  function updateActiveLine() {
    const textarea = els.textarea;
    const start = textarea.selectionStart;
    const text = textarea.value.substring(0, start);
    const lineNum = text.split('\n').length;
    document.querySelectorAll('.line').forEach((el, i) => {
      el.classList.toggle('active', i + 1 === lineNum);
    });
    els.lineCol.textContent = `Ln ${lineNum}, Col ${start - text.lastIndexOf('\n')}`;
  }

  // ============ STATS ============
  function updateStats() {
    const text = state.content;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    const lines = text.split('\n').length;
    const charsNoSpace = text.replace(/\s/g, '').length;

    state.stats = { words, chars, lines, charsNoSpace };
    els.wordCount.textContent = words.toLocaleString();
    els.charCount.textContent = chars.toLocaleString();
  }

  // ============ HISTORY ============
  function pushHistory() {
    if (state.history[state.historyIndex] === state.content) return;
    state.history = state.history.slice(0, state.historyIndex + 1);
    state.history.push(state.content);
    if (state.history.length > state.maxHistory) state.history.shift();
    else state.historyIndex++;
  }

  function undo() {
    if (state.historyIndex > 0) {
      state.historyIndex--;
      state.content = state.history[state.historyIndex];
      els.textarea.value = state.content;
      syncAll();
    }
  }

  function redo() {
    if (state.historyIndex < state.history.length - 1) {
      state.historyIndex++;
      state.content = state.history[state.historyIndex];
      els.textarea.value = state.content;
      syncAll();
    }
  }

  // ============ SYNC ============
  function syncAll() {
    renderLineNumbers();
    updateStats();
    updateActiveLine();
    els.highlights.innerHTML = highlightCode(state.content);
    saveToStorage();
  }

  // ============ STORAGE ============
  function saveToStorage() {
    try {
      localStorage.setItem('living-textarea-content', state.content);
      localStorage.setItem('living-textarea-theme', state.theme);
    } catch (e) {}
  }

  function loadFromStorage() {
    try {
      const saved = localStorage.getItem('living-textarea-content');
      const theme = localStorage.getItem('living-textarea-theme');
      if (saved) {
        state.content = saved;
        els.textarea.value = state.content;
        pushHistory();
      }
      if (theme) {
        state.theme = theme;
        document.documentElement.setAttribute('data-theme', theme);
      }
    } catch (e) {}
    syncAll();
  }

  // ============ AUTO SAVE ============
  function startAutoSave() {
    state.autoSaveTimer = setInterval(() => {
      if (state.content && state.content !== localStorage.getItem('living-textarea-content')) {
        saveToStorage();
        state.lastSave = Date.now();
      }
    }, 5000);
  }

  // ============ EVENTS ============
  function bindEvents() {
    // Textarea input
    els.textarea.addEventListener('input', (e) => {
      state.content = e.target.value;
      pushHistory();
      syncAll();
      spawnParticlesAtCursor();
    });

    els.textarea.addEventListener('keydown', (e) => {
      // Shortcuts
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); saveFile(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'o') { e.preventDefault(); loadFile(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); openCmdPalette(); }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'X') { e.preventDefault(); clearAll(); }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'S') { e.preventDefault(); showStats(); }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'T') { e.preventDefault(); toggleTheme(); }
      if (e.key === 'F11') { e.preventDefault(); toggleFocus(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        if (e.shiftKey) redo(); else undo();
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        insertAtCursor('  ');
      }
      if (e.key === 'Enter') {
        // Auto-indent
        const start = els.textarea.selectionStart;
        const text = els.textarea.value;
        const lineStart = text.lastIndexOf('\n', start - 1) + 1;
        const currentLine = text.slice(lineStart, start);
        const indent = currentLine.match(/^\s*/)[0];
        if (indent) {
          e.preventDefault();
          insertAtCursor('\n' + indent);
        }
      }
    });

    els.textarea.addEventListener('keyup', updateActiveLine);
    els.textarea.addEventListener('click', updateActiveLine);
    els.textarea.addEventListener('scroll', () => {
      els.lineNumbers.scrollTop = els.textarea.scrollTop;
      els.highlights.scrollTop = els.textarea.scrollTop;
    });

    // Buttons
    document.getElementById('btnSave').addEventListener('click', saveFile);
    document.getElementById('btnLoad').addEventListener('click', loadFile);
    document.getElementById('btnClear').addEventListener('click', clearAll);
    document.getElementById('btnStats').addEventListener('click', showStats);
    document.getElementById('btnTheme').addEventListener('click', toggleTheme);
    document.getElementById('btnFocus').addEventListener('click', toggleFocus);
    document.getElementById('btnCmd').addEventListener('click', openCmdPalette);

    // Ripple on button click
    document.querySelectorAll('.btn').forEach(btn => {
      btn.addEventListener('click', (e) => createRipple(e.clientX, e.clientY, btn));
    });

    // Command palette
    els.cmdInput.addEventListener('input', (e) => {
      cmdFilter = e.target.value.toLowerCase();
      cmdSelectedIndex = 0;
      renderCommands();
    });
    els.cmdInput.addEventListener('keydown', (e) => {
      const items = els.cmdList.querySelectorAll('.cmd-item:not([hidden])');
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        cmdSelectedIndex = Math.min(cmdSelectedIndex + 1, items.length - 1);
        renderCommands();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        cmdSelectedIndex = Math.max(cmdSelectedIndex - 1, 0);
        renderCommands();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (items[cmdSelectedIndex]) items[cmdSelectedIndex].click();
      } else if (e.key === 'Escape') {
        closeCmdPalette();
      }
    });

    // Close palette on outside click
    document.addEventListener('click', (e) => {
      if (els.cmdPalette.classList.contains('open') && !els.cmdPalette.contains(e.target) && e.target !== document.getElementById('btnCmd')) {
        closeCmdPalette();
      }
    });

    // Focus mode escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.focusMode) toggleFocus();
    });
  }

  // ============ COMMAND PALETTE ============
  function renderCommands() {
    const filtered = commands.filter(c =>
      c.label.toLowerCase().includes(cmdFilter) ||
      c.desc.toLowerCase().includes(cmdFilter) ||
      c.keys.toLowerCase().includes(cmdFilter)
    );
    els.cmdList.innerHTML = filtered.map((cmd, i) => `
      <div class="cmd-item ${i === cmdSelectedIndex ? 'selected' : ''}" data-id="${cmd.id}" tabindex="-1">
        <span>${cmd.label}</span>
        ${cmd.keys ? `<kbd>${cmd.keys}</kbd>` : ''}
      </div>
    `).join('');

    els.cmdList.querySelectorAll('.cmd-item').forEach(item => {
      item.addEventListener('click', () => {
        const cmd = commands.find(c => c.id === item.dataset.id);
        if (cmd) { cmd.action(); closeCmdPalette(); }
      });
    });
  }

  function openCmdPalette() {
    els.cmdPalette.classList.add('open');
    els.cmdInput.value = '';
    cmdFilter = '';
    cmdSelectedIndex = 0;
    renderCommands();
    setTimeout(() => els.cmdInput.focus(), 50);
  }

  function closeCmdPalette() {
    els.cmdPalette.classList.remove('open');
    els.textarea.focus();
  }

  // ============ ACTIONS ============
  function saveFile() {
    const blob = new Blob([state.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `living-textarea-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Saved!', 'File downloaded', 'success');
  }

  function loadFile() {
    els.fileInput.click();
  }

  els.fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      state.content = evt.target.result;
      els.textarea.value = state.content;
      pushHistory();
      syncAll();
      showToast('Loaded!', file.name, 'success');
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  function clearAll() {
    if (state.content && !confirm('Clear all content? This cannot be undone.')) return;
    state.content = '';
    els.textarea.value = '';
    pushHistory();
    syncAll();
    showToast('Cleared', 'All content removed', 'info');
  }

  function showStats() {
    const s = state.stats;
    const readingTime = Math.ceil(s.words / 200);
    const speakingTime = Math.ceil(s.words / 130);
    showToast(
      `Stats: ${s.words.toLocaleString()} words, ${s.chars.toLocaleString()} chars, ${s.lines} lines`,
      `~${readingTime} min read • ~${speakingTime} min speak`,
      'info'
    );
  }

  function showWordCount() {
    showStats();
  }

  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    saveToStorage();
    showToast('Theme', `Switched to ${state.theme} mode`, 'success');
  }

  function toggleFocus() {
    state.focusMode = !state.focusMode;
    document.body.classList.toggle('focus-mode', state.focusMode);
    els.actionBar.style.display = state.focusMode ? 'none' : 'flex';
    els.header.style.display = state.focusMode ? 'none' : 'block';
    showToast(state.focusMode ? 'Focus Mode On' : 'Focus Mode Off', state.focusMode ? 'UI hidden - press Esc to exit' : 'UI restored', 'info');
  }

  function toggleZen() {
    toggleFocus();
    els.statusBar = document.querySelector('.status-bar');
    if (els.statusBar) els.statusBar.style.display = state.focusMode ? 'none' : 'flex';
  }

  function transformText(fn) {
    state.content = fn(state.content);
    els.textarea.value = state.content;
    pushHistory();
    syncAll();
    showToast('Transformed', 'Text modified', 'success');
  }

  function shuffleLines() {
    const lines = state.content.split('\n');
    for (let i = lines.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lines[i], lines[j]] = [lines[j], lines[i]];
    }
    state.content = lines.join('\n');
    els.textarea.value = state.content;
    pushHistory();
    syncAll();
    showToast('Shuffled', 'Lines randomized', 'success');
  }

  function sortLines() {
    const lines = state.content.split('\n').sort((a, b) => a.localeCompare(b));
    state.content = lines.join('\n');
    els.textarea.value = state.content;
    pushHistory();
    syncAll();
    showToast('Sorted', 'Lines alphabetized', 'success');
  }

  function dedupeLines() {
    const lines = state.content.split('\n');
    const seen = new Set();
    const unique = lines.filter(l => {
      if (seen.has(l)) return false;
      seen.add(l);
      return true;
    });
    state.content = unique.join('\n');
    els.textarea.value = state.content;
    pushHistory();
    syncAll();
    showToast('Deduplicated', `${lines.length - unique.length} duplicate lines removed`, 'success');
  }

  function addLineNumbers() {
    const lines = state.content.split('\n');
    state.content = lines.map((l, i) => `${String(i + 1).padStart(String(lines.length).length, '0')}. ${l}`).join('\n');
    els.textarea.value = state.content;
    pushHistory();
    syncAll();
    showToast('Line Numbers Added', 'Each line prefixed', 'success');
  }

  function insertTimestamp() {
    const now = new Date();
    const stamp = now.toISOString().replace('T', ' ').slice(0, 19);
    insertAtCursor(stamp);
    showToast('Timestamp Inserted', stamp, 'success');
  }

  function insertLorem() {
    const lorem = `Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.`;
    insertAtCursor(lorem);
    showToast('Lorem Ipsum Inserted', 'Placeholder text added', 'success');
  }

  function exportHTML() {
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Exported from Living Textarea</title>
<style>
  body { font-family: 'JetBrains Mono', monospace; max-width: 800px; margin: 2rem auto; padding: 0 1rem; line-height: 1.7; }
  pre { background: #1e1e2e; padding: 1.5rem; border-radius: 8px; overflow-x: auto; }
</style>
</head>
<body>
<pre>${state.content.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>
</body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `living-textarea-export-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported as HTML', 'Styled HTML file downloaded', 'success');
  }

  function speakText() {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(state.content || 'Nothing to read');
      utter.rate = 1;
      utter.pitch = 1;
      speechSynthesis.speak(utter);
      showToast('Reading Aloud', 'Text-to-speech started', 'success');
    } else {
      showToast('Not Supported', 'Speech synthesis unavailable', 'error');
    }
  }

  // ============ HELPERS ============
  function insertAtCursor(text) {
    const ta = els.textarea;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    state.content = state.content.slice(0, start) + text + state.content.slice(end);
    ta.value = state.content;
    ta.setSelectionRange(start + text.length, start + text.length);
    pushHistory();
    syncAll();
    ta.focus();
  }

  function spawnParticlesAtCursor() {
    const ta = els.textarea;
    const rect = ta.getBoundingClientRect();
    const start = ta.selectionStart;
    const text = ta.value.substring(0, start);
    const lines = text.split('\n');
    const lineHeight = 22.4; // 14px * 1.6
    const paddingTop = 16; // 1rem
    const x = rect.left + 60 + (lines[lines.length - 1].length * 8.4); // approximate char width
    const y = rect.top + paddingTop + (lines.length - 1) * lineHeight;
    if (Math.random() < 0.3) spawnTypingParticle(x, y);
  }

  function showToast(title, desc, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <strong>${title}</strong>
      <span>${desc}</span>
    `;
    els.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'toastIn 0.3s ease-out reverse';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ============ START ============
  init();
