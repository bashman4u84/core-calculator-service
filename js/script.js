/**
 * CosmoCalc - Core JavaScript Engine
 * Handles math computations, keyboard events, theme toggling,
 * history panel drawer, and UI status updates.
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  const mainDisplay = document.getElementById('main-display');
  const formulaDisplay = document.getElementById('formula-display');
  const themeToggle = document.getElementById('theme-toggle');
  const sunIcon = themeToggle.querySelector('.sun-icon');
  const moonIcon = themeToggle.querySelector('.moon-icon');
  const historyToggle = document.getElementById('history-toggle');
  const historyDrawer = document.getElementById('history-drawer');
  const historyItems = document.getElementById('history-items');
  const clearHistoryBtn = document.getElementById('clear-history');
  
  // Status indicator elements
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');

  // --- State Variables ---
  let currentInput = '0';
  let previousInput = '';
  let activeOperator = null;
  let formula = '';
  let shouldResetDisplay = false;
  let history = JSON.parse(localStorage.getItem('cosmo_calc_history')) || [];

  // --- Initialize App ---
  initApp();

  function initApp() {
    // 1. Mark status as Online since script loaded successfully
    if (statusDot && statusText) {
      statusDot.classList.remove('status-offline');
      statusDot.classList.add('status-online');
      statusText.textContent = 'Script Status: Online (Ready)';
    }

    // 2. Load preferred theme
    loadTheme();

    // 3. Render calculation history
    renderHistory();

    // 4. Attach event listeners
    setupKeypadListeners();
    setupControlsListeners();
    setupKeyboardListeners();
  }

  // --- Theme Logic ---
  function loadTheme() {
    const savedTheme = localStorage.getItem('cosmo_calc_theme') || 'dark';
    if (savedTheme === 'light') {
      document.body.classList.remove('dark-theme');
      document.body.classList.add('light-theme');
      sunIcon.style.display = 'none';
      moonIcon.style.display = 'block';
    } else {
      document.body.classList.remove('light-theme');
      document.body.classList.add('dark-theme');
      sunIcon.style.display = 'block';
      moonIcon.style.display = 'none';
    }
  }

  function toggleTheme() {
    if (document.body.classList.contains('dark-theme')) {
      document.body.classList.remove('dark-theme');
      document.body.classList.add('light-theme');
      sunIcon.style.display = 'none';
      moonIcon.style.display = 'block';
      localStorage.setItem('cosmo_calc_theme', 'light');
    } else {
      document.body.classList.remove('light-theme');
      document.body.classList.add('dark-theme');
      sunIcon.style.display = 'block';
      moonIcon.style.display = 'none';
      localStorage.setItem('cosmo_calc_theme', 'dark');
    }
  }

  // --- Keypad & Input Handling ---
  function setupKeypadListeners() {
    const keys = document.querySelectorAll('.key');
    keys.forEach(key => {
      key.addEventListener('click', () => {
        const digit = key.textContent.trim();
        
        // Visual click effect (scale bounce is handled by CSS, but can add micro effects)
        animateKeyPress(key);

        if (key.classList.contains('digit-key')) {
          handleDigit(digit);
        } else if (key.classList.contains('operator-key')) {
          const op = key.getAttribute('data-operator');
          handleOperator(op);
        } else if (key.classList.contains('action-key')) {
          const action = key.getAttribute('data-action');
          handleAction(action);
        } else if (key.classList.contains('equals-key')) {
          handleCalculate();
        }
      });
    });
  }

  function animateKeyPress(element) {
    element.style.transform = 'scale(0.9)';
    setTimeout(() => {
      element.style.transform = '';
    }, 100);
  }

  function handleDigit(digit) {
    // Prevent multiple decimals
    if (digit === '.' && currentInput.includes('.')) return;

    if (currentInput === '0' && digit !== '.') {
      currentInput = digit;
    } else if (shouldResetDisplay) {
      currentInput = digit;
      shouldResetDisplay = false;
    } else {
      // Limit number length to prevent UI overflow
      if (currentInput.length >= 12) return;
      currentInput += digit;
    }
    updateDisplay();
  }

  function handleOperator(op) {
    const operatorSymbols = {
      add: '+',
      subtract: '−',
      multiply: '×',
      divide: '÷'
    };

    if (activeOperator && !shouldResetDisplay) {
      // Calculate intermediate result first
      const result = compute();
      currentInput = String(result);
      previousInput = currentInput;
    } else {
      previousInput = currentInput;
    }

    activeOperator = op;
    shouldResetDisplay = true;
    formula = `${previousInput} ${operatorSymbols[op]}`;
    updateDisplay();
  }

  function handleAction(action) {
    switch (action) {
      case 'clear':
        clearAll();
        break;
      case 'toggle-sign':
        if (currentInput === '0') return;
        currentInput = String(parseFloat(currentInput) * -1);
        updateDisplay();
        break;
      case 'percent':
        currentInput = String(parseFloat(currentInput) / 100);
        updateDisplay();
        break;
      case 'backspace':
        if (shouldResetDisplay) return;
        if (currentInput.length > 1) {
          currentInput = currentInput.slice(0, -1);
        } else {
          currentInput = '0';
        }
        updateDisplay();
        break;
    }
  }

  function clearAll() {
    currentInput = '0';
    previousInput = '';
    activeOperator = null;
    formula = '';
    shouldResetDisplay = false;
    updateDisplay();
  }

  function handleCalculate() {
    if (!activeOperator || shouldResetDisplay) return;

    const val1 = parseFloat(previousInput);
    const val2 = parseFloat(currentInput);
    const result = compute();
    
    // Format operators for display
    const operatorSymbols = {
      add: '+',
      subtract: '−',
      multiply: '×',
      divide: '÷'
    };
    
    const formattedFormula = `${previousInput} ${operatorSymbols[activeOperator]} ${currentInput} =`;
    const finalResult = String(result);
    
    // Save to History
    addHistoryItem(formattedFormula, finalResult);

    formulaDisplay.textContent = formattedFormula;
    currentInput = finalResult;
    activeOperator = null;
    shouldResetDisplay = true;
    updateDisplay();
  }

  function compute() {
    const prev = parseFloat(previousInput);
    const curr = parseFloat(currentInput);
    
    if (isNaN(prev) || isNaN(curr)) return curr;

    let result = 0;
    switch (activeOperator) {
      case 'add':
        result = prev + curr;
        break;
      case 'subtract':
        result = prev - curr;
        break;
      case 'multiply':
        result = prev * curr;
        break;
      case 'divide':
        if (curr === 0) {
          alert("Error: Division by zero");
          clearAll();
          return 0;
        }
        result = prev / curr;
        break;
      default:
        return curr;
    }

    // Fix precision floating point issues (e.g. 0.1 + 0.2 = 0.3)
    return parseFloat(result.toFixed(8));
  }

  function updateDisplay() {
    mainDisplay.textContent = formatDisplayNumber(currentInput);
    formulaDisplay.textContent = formula;
  }

  function formatDisplayNumber(numStr) {
    if (numStr === 'Error' || numStr === 'Infinity' || numStr === '-Infinity') return numStr;
    
    // Split into integer and decimal parts
    const parts = numStr.split('.');
    let integerPart = parts[0];
    const decimalPart = parts.length > 1 ? '.' + parts[1] : '';

    // Add commas to integer part
    const nf = new Intl.NumberFormat('en-US');
    const parsedInteger = parseFloat(integerPart);
    if (!isNaN(parsedInteger)) {
      integerPart = nf.format(parsedInteger);
    }

    return integerPart + decimalPart;
  }

  // --- Keyboard Support ---
  function setupKeyboardListeners() {
    document.addEventListener('keydown', (e) => {
      const key = e.key;

      if (key >= '0' && key <= '9') {
        handleDigit(key);
      } else if (key === '.') {
        handleDigit('.');
      } else if (key === '+') {
        handleOperator('add');
      } else if (key === '-') {
        handleOperator('subtract');
      } else if (key === '*' || key.toLowerCase() === 'x') {
        handleOperator('multiply');
      } else if (key === '/') {
        e.preventDefault(); // Prevent browser search key trigger
        handleOperator('divide');
      } else if (key === 'Enter' || key === '=') {
        e.preventDefault();
        handleCalculate();
      } else if (key === 'Backspace') {
        handleAction('backspace');
      } else if (key === 'Escape') {
        clearAll();
      } else if (key === '%') {
        handleAction('percent');
      }
      
      // Find key on screen to trigger click animation
      highlightScreenButton(key);
    });
  }

  function highlightScreenButton(keyChar) {
    let query = '';
    if (keyChar >= '0' && keyChar <= '9') {
      // Find digit key
      const buttons = Array.from(document.querySelectorAll('.digit-key'));
      const btn = buttons.find(b => b.textContent.trim() === keyChar);
      if (btn) animateKeyPress(btn);
    } else {
      // Map other keys
      const keyMap = {
        '+': '.operator-key[data-operator="add"]',
        '-': '.operator-key[data-operator="subtract"]',
        '*': '.operator-key[data-operator="multiply"]',
        '/': '.operator-key[data-operator="divide"]',
        'Enter': '.equals-key',
        '=': '.equals-key',
        'Backspace': '.action-key[data-action="backspace"]',
        'Escape': '.action-key[data-action="clear"]',
        '%': '.action-key[data-action="percent"]'
      };
      
      const selector = keyMap[keyChar];
      if (selector) {
        const btn = document.querySelector(selector);
        if (btn) animateKeyPress(btn);
      }
    }
  }

  // --- Controls & Panel Toggle Listeners ---
  function setupControlsListeners() {
    themeToggle.addEventListener('click', toggleTheme);
    
    historyToggle.addEventListener('click', () => {
      historyDrawer.classList.toggle('open');
    });

    clearHistoryBtn.addEventListener('click', () => {
      history = [];
      localStorage.removeItem('cosmo_calc_history');
      renderHistory();
    });

    // Close history drawer when clicking outside card or display
    document.addEventListener('click', (e) => {
      if (!historyDrawer.contains(e.target) && 
          !historyToggle.contains(e.target) && 
          historyDrawer.classList.contains('open')) {
        historyDrawer.classList.remove('open');
      }
    });
  }

  // --- History Database Logic ---
  function addHistoryItem(itemFormula, itemResult) {
    const newItem = {
      id: Date.now(),
      formula: itemFormula,
      result: itemResult
    };
    
    // Add to top of list
    history.unshift(newItem);
    
    // Keep only last 15 items
    if (history.length > 15) history.pop();
    
    localStorage.setItem('cosmo_calc_history', JSON.stringify(history));
    renderHistory();
  }

  function renderHistory() {
    if (!historyItems) return;
    
    if (history.length === 0) {
      historyItems.innerHTML = '<div class="empty-history">No calculations yet</div>';
      return;
    }

    historyItems.innerHTML = history.map(item => `
      <div class="history-item" data-formula="${item.formula}" data-result="${item.result}">
        <span class="history-item-formula">${item.formula}</span>
        <span class="history-item-result">${formatDisplayNumber(item.result)}</span>
      </div>
    `).join('');

    // Attach click listeners to history items
    const items = historyItems.querySelectorAll('.history-item');
    items.forEach(item => {
      item.addEventListener('click', () => {
        const itemResult = item.getAttribute('data-result');
        currentInput = itemResult;
        formula = '';
        activeOperator = null;
        updateDisplay();
        historyDrawer.classList.remove('open');
      });
    });
  }
});
