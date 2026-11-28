/**
 * Agrawal Client, Vendor & Invoice Management System
 * Minimalist, Vanilla JavaScript with Supabase Cloud Sync & LocalStorage Support.
 * Strictly conforms to DESIGN.md (Awesomic Zinc Editorial).
 */

// ================= SUPABASE CLOUD CONFIGURATION =================
// Configure your Supabase Project URL and Anon Public Key below:
const SUPABASE_CONFIG = {
  url: 'https://uzbqnrsvcwymgbfuuqbv.supabase.co', // e.g. 'https://xyzcompany.supabase.co'
  key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV6YnFucnN2Y3d5bWdiZnV1cWJ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI0NzA4MjEsImV4cCI6MjEwODA0NjgyMX0.PEuKr2-wUP2v2Z1TC63mmcbJn3qHTMRVGiupNf_qbcU'  // e.g. 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
};

// ================= STORAGE KEYS =================
const KEYS = {
  SETTINGS: 'agrawal_settings_data',
  CLIENTS: 'agrawal_clients_data',
  VENDORS: 'agrawal_vendors_data',
  CLIENT_INVOICES: 'agrawal_client_invoices_data',
  VENDOR_INVOICES: 'agrawal_vendor_invoices_data',
  CLIENT_PAYMENTS: 'agrawal_client_payments_data',
  VENDOR_PAYMENTS: 'agrawal_vendor_payments_data'
};

// ================= DEFAULT INITIAL DATA =================
const DEFAULT_SETTINGS = {
  id: 1,
  company_name: 'Agrawal Stationery & Printers',
  tagline: 'शासकीय आर्डर सप्लायर्स',
  full_address: 'कन्हैया हजारी का बाड़ा माधवगंज, विदिशा (म.प्र.) 464001',
  mobile_number: '94065 50160',
  gstin: '23AHUPA8808P1ZQ',
  header_logo_url: '',
  predefined_units: 'Nos, Pcs, Box, Kg, Pkt, Bundle, Set, Roll, Mtr',
  default_gst_rate: 18,
  payment_modes: 'Cash, UPI, Bank Transfer, Cheque, RTGS/NEFT',
  bank_name: 'BANK OF BARODA',
  account_no: '31370500002933',
  ifsc_branch: 'VIDISHA & BARB0VIDISH'
};

// Initial state holders
let appState = {
  settings: { ...DEFAULT_SETTINGS },
  clients: [],
  vendors: [],
  clientInvoices: [],
  vendorInvoices: [],
  clientPayments: [],
  vendorPayments: []
};

let supabaseClient = null;
let currentLedgerEntity = null; // { type: 'client'|'vendor', id: string }
let currentBuilderEntityType = 'client';
let clientInvoiceFilter = 'all';
let vendorInvoiceFilter = 'all';

// ================= 0. GLOBAL LANGUAGE SWITCH & KRUTI DEV (REMINGTON) KEYBOARD ENGINE =================
/**
 * Kruti Dev 010 (Remington GAIL) Keyboard Engine:
 * - Controlled via Top Navbar segmented switch [ EN | कृती देव ] and Ctrl+G / Cmd+G.
 * - Instant, keystroke-level typing producing standard Unicode Devanagari based on
 *   traditional Kruti Dev 010 Remington typewriter mechanics.
 * - 100% Complete coverage of all 4 keyboard rows, Shift layers, and Alt codes.
 * - Special rules:
 *   1. Chhoti 'i' prefix rule (typing 'f' then consonant -> consonant + ि; e.g. f+d = कि).
 *   2. Stem bar 'k' rule ([ + k = ख, ? + k = घ, F + k = थ, / + k = ध, H + k = भ, ' + k = श, . + k = ण).
 *   3. Double 'k' rule ([ + k + k = खा).
 *   4. Foot Rakar 'z' (क्र, ग्र, प्र) & Flying Reph 'Z' (कार्य, धर्म, प्रिंटर्स).
 *   5. Vowel combinations (v = अ, vk = आ, vks = ओ, vkS = औ, , = ए, ,s = ऐ, m = उ, mw = ऊ, b = इ, bZ = ई).
 *   6. Smart Exemption: Technical fields (GSTIN, mobile, IFSC, rates, numbers) remain strictly in English.
 */

// Global language state (defaults to 'en' or saved choice)
appState.inputLanguage = localStorage.getItem('agrawal_input_language') || 'en';

const KrutiDevEngine = (() => {
  // Technical fields that should NEVER be typed in Hindi
  const EXCLUDED_IDS = new Set([
    'company-gstin', 'client-gstin', 'vendor-gstin', 'builder-party-gst',
    'company-mobile', 'client-mobile', 'vendor-mobile', 'builder-party-mobile',
    'client-email', 'vendor-email',
    'client-keyword', 'vendor-keyword',
    'setting-account-no', 'setting-ifsc',
    'setting-default-gst',
    'builder-order-no', 'builder-invoice-no',
    'builder-due-date', 'builder-order-date', 'builder-invoice-date',
    'analytics-date-from', 'analytics-date-to'
  ]);

  // Check whether an input element is eligible for Kruti Dev typing
  function isEligible(input) {
    if (appState.inputLanguage !== 'hi') return false;
    if (!input || input.readOnly || input.disabled) return false;
    const tag = (input.tagName || '').toUpperCase();
    if (tag !== 'INPUT' && tag !== 'TEXTAREA') return false;

    // Disallow non-text input types
    const type = (input.type || 'text').toLowerCase();
    if (['email', 'date', 'number', 'tel', 'file', 'password', 'checkbox', 'radio'].includes(type)) return false;

    // Disallow numeric table cell inputs in invoice builder
    if (input.classList.contains('row-qty') || input.classList.contains('row-rate') || input.classList.contains('row-gst-rate')) {
      return false;
    }

    // Disallow explicitly exempted technical IDs
    if (input.id && EXCLUDED_IDS.has(input.id)) return false;

    return true;
  }

  // Normal Unshifted Layer (Kruti Dev 010)
  const NORMAL_MAP = {
    '`': '़', // Nukta
    '1': '1', '2': '2', '3': '3', '4': '4', '5': '5',
    '6': '6', '7': '7', '8': '8', '9': '9', '0': '0',
    '-': 'ऋ', '=': 'त्र',
    'q': 'ु', 'w': 'ू', 'e': 'म', 'r': 'त', 't': 'ज',
    'y': 'ल', 'u': 'न', 'i': 'प', 'o': 'व', 'p': 'च',
    '[': 'ख्', ']': ',', '\\': '.',
    'a': 'ं', 's': 'े', 'd': 'क', 'f': 'ि', 'g': 'ह',
    'h': 'ी', 'j': 'र', 'k': 'ा', 'l': 'स', ';': 'य',
    "'": 'श्',
    'z': '्र', 'x': 'ग', 'c': 'ब', 'v': 'अ', 'b': 'इ',
    'n': 'द', 'm': 'उ', ',': 'ए', '.': 'ण्', '/': 'ध्'
  };

  // Shift Layer (Kruti Dev 010)
  const SHIFT_MAP = {
    '~': '्', '!': '!', '@': '/', '#': 'रु', '$': '+',
    '%': 'ः', '^': '‘', '&': '-', '*': '’', '(': ';',
    ')': 'द्ध', '_': '.', '+': 'ऋ',
    'Q': 'फ', 'W': 'ँ', 'E': 'म्', 'R': 'त्', 'T': 'ज्',
    'Y': 'ल्', 'U': 'न्', 'I': 'प्', 'O': 'व्', 'P': 'च्',
    '{': 'क्ष', '}': 'द्व', '|': 'द्य',
    'A': '।', 'S': 'ै', 'D': 'क्', 'F': 'थ्', 'G': 'ळ',
    'H': 'भ्', 'J': 'श्र', 'K': 'ज्ञ', 'L': 'स्', ':': 'रू',
    '"': 'ष्',
    'Z': 'र्', 'X': 'ग्', 'C': 'ब्', 'V': 'ट', 'B': 'ठ',
    'N': 'छ', 'M': 'ड', '<': 'ढ', '>': 'झ', '?': 'घ्'
  };

  // Alt Codes (Numpad shortcut mappings)
  const ALT_CODES = {
    '033': '!',
    '034': 'ष्',
    '035': 'रु',
    '037': 'ः',
    '041': 'द्र',
    '0161': 'ठ',
    '0165': 'ञ',
    '0170': '्र',
    '0179': 'ङ',
    '0182': 'ट्ट',
    '0183': 'ट्ठ',
    '0184': 'ठ्ठ',
    '0188': '¼',
    '0189': '½',
    '0190': '¾',
    '0204': 'ष्ट',
    '0205': 'ष्ठ',
    '0206': 'ह्न',
    '0216': 'क्र',
    '0217': 'फ्र',
    '0221': 'ह्य',
    '0224': 'क्त',
    '0225': 'द्ध',
    '0226': 'द्य',
    '0227': 'त्त',
    '0228': 'द्ब',
    '0230': 'द्भ',
    '0233': 'ट्र',
    '0234': 'ठ्र',
    '0235': 'ड्र',
    '0236': 'ढ्र'
  };

  // Half-letter consonants with vertical stem upgraded by 'k'
  const STEM_HALF_TO_FULL = {
    'ख्': 'ख',
    'घ्': 'घ',
    'थ्': 'थ',
    'ध्': 'ध',
    'भ्': 'भ',
    'श्': 'श',
    'ण्': 'ण',
    'ष्': 'ष'
  };

  // State management for current active input
  let activeInput = null;
  let pendingChhotiI = false;
  let halfBuffer = '';
  let altBuffer = '';
  let altKeyDown = false;

  // Insert text into input/textarea at current cursor position
  function insertAtCursor(input, textToInsert, replaceLen = 0) {
    const start = input.selectionStart != null ? input.selectionStart : input.value.length;
    const end = input.selectionEnd != null ? input.selectionEnd : input.value.length;
    const val = input.value || '';

    const actualStart = Math.max(0, start - replaceLen);
    const before = val.substring(0, actualStart);
    const after = val.substring(end);
    input.value = before + textToInsert + after;

    const newPos = actualStart + textToInsert.length;
    if (typeof input.setSelectionRange === 'function') {
      input.setSelectionRange(newPos, newPos);
    }

    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // Handle keydown events
  function handleKeyDown(e) {
    const input = e.target;
    if (!isEligible(input)) return;
    activeInput = input;

    // Preserve browser shortcuts (Ctrl+C, Ctrl+V, Ctrl+A, Ctrl+Z, Ctrl+G, etc.)
    if (e.ctrlKey || e.metaKey) return;

    // Alt code capturing
    if (e.altKey) {
      altKeyDown = true;
      if (e.code && e.code.startsWith('Numpad')) {
        const digit = e.code.replace('Numpad', '');
        if (/^[0-9]$/.test(digit)) {
          e.preventDefault();
          altBuffer += digit;
          return;
        }
      } else if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        altBuffer += e.key;
        return;
      }
      return;
    }

    const key = e.key;

    // Navigation and control keys that must pass through natively
    if ([
      'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
      'Home', 'End', 'PageUp', 'PageDown',
      'Tab', 'Escape', 'Enter',
      'Shift', 'Control', 'Alt', 'CapsLock'
    ].includes(key) || key.startsWith('F')) {
      return;
    }

    // Backspace: if pendingChhotiI was active, reset it without deleting previous character
    if (key === 'Backspace') {
      if (pendingChhotiI) {
        pendingChhotiI = false;
        halfBuffer = '';
        e.preventDefault();
        return;
      }
      return; // Let standard Backspace proceed natively
    }

    // 1. Chhoti 'i' prefix rule ('f')
    if (!e.shiftKey && key === 'f') {
      e.preventDefault();
      pendingChhotiI = true;
      halfBuffer = '';
      return;
    }

    // 2. Space key
    if (key === ' ' || e.code === 'Space') {
      if (pendingChhotiI) {
        e.preventDefault();
        insertAtCursor(input, halfBuffer + 'ि ');
        pendingChhotiI = false;
        halfBuffer = '';
        return;
      }
      return; // Allow standard space
    }

    // Determine target character from Normal or Shift map
    const map = e.shiftKey ? SHIFT_MAP : NORMAL_MAP;
    const target = map[key];
    if (!target) return; // Unmapped keys pass through natively

    e.preventDefault();

    const curPos = input.selectionStart || 0;
    const val = input.value || '';

    // 3. Stem 'k' rule: check if preceding char is a half stem letter
    if (!e.shiftKey && key === 'k') {
      const prev2 = val.substring(curPos - 2, curPos);
      if (STEM_HALF_TO_FULL[prev2]) {
        const full = STEM_HALF_TO_FULL[prev2];
        if (pendingChhotiI) {
          insertAtCursor(input, full + 'ि', 2);
          pendingChhotiI = false;
          halfBuffer = '';
        } else {
          insertAtCursor(input, full, 2);
        }
        return;
      }

      // Check if preceding char is 'अ' -> 'आ'
      const prev1 = val.substring(curPos - 1, curPos);
      if (prev1 === 'अ') {
        insertAtCursor(input, 'आ', 1);
        return;
      }
    }

    // 4. Vowel & Matra modifications: 'ा'+'े' = 'ो', 'ा'+'ै' = 'ौ', 'आ'+'े' = 'ओ', 'आ'+'ै' = 'औ', 'ए'+'े' = 'ऐ', 'उ'+'ू' = 'ऊ', 'इ'+'र्' = 'ई'
    const prev1 = val.substring(curPos - 1, curPos);
    if (!e.shiftKey && key === 's') { // 'े'
      if (prev1 === 'ा') {
        insertAtCursor(input, 'ो', 1);
        return;
      }
      if (prev1 === 'आ') {
        insertAtCursor(input, 'ओ', 1);
        return;
      }
      if (prev1 === 'ए') {
        insertAtCursor(input, 'ऐ', 1);
        return;
      }
    }
    if (e.shiftKey && key === 'S') { // 'ै'
      if (prev1 === 'ा') {
        insertAtCursor(input, 'ौ', 1);
        return;
      }
      if (prev1 === 'आ') {
        insertAtCursor(input, 'औ', 1);
        return;
      }
    }
    if (!e.shiftKey && key === 'w') { // 'ू'
      if (prev1 === 'उ') {
        insertAtCursor(input, 'ऊ', 1);
        return;
      }
    }
    if (e.shiftKey && key === 'Z') { // 'र्'
      if (prev1 === 'इ') {
        insertAtCursor(input, 'ई', 1);
        return;
      }
    }

    // 5. Flying Reph 'Z' (Shift+z)
    if (e.shiftKey && key === 'Z') {
      const textBefore = val.substring(0, curPos);
      const match = textBefore.match(/([\u0915-\u0939\u0958-\u095F][\u093E-\u094C\u0902\u0903\u0901]?)$/);
      if (match) {
        const matchedStr = match[1];
        insertAtCursor(input, 'र्' + matchedStr, matchedStr.length);
        return;
      }
    }

    // 6. Foot Rakar 'z'
    if (!e.shiftKey && key === 'z') {
      const textBefore = val.substring(0, curPos);
      const matraMatch = textBefore.match(/([\u0915-\u0939])([\u093E-\u094C\u0902\u0903\u0901]+)$/);
      if (matraMatch) {
        const cons = matraMatch[1];
        const matras = matraMatch[2];
        insertAtCursor(input, cons + '्र' + matras, cons.length + matras.length);
        return;
      }
      insertAtCursor(input, '्र');
      return;
    }

    // 7. Chhoti 'i' attachment to consonant or cluster
    if (pendingChhotiI) {
      if (target.endsWith('्')) {
        // Half consonant: buffer it and insert so user sees typing progress
        insertAtCursor(input, target);
        halfBuffer += target;
        return;
      } else {
        // Full consonant completes cluster
        insertAtCursor(input, target + 'ि');
        pendingChhotiI = false;
        halfBuffer = '';
        return;
      }
    }

    // Direct insertion of mapped character
    insertAtCursor(input, target);
  }

  // Handle keyup events (primarily for releasing Alt key with buffered Alt-codes)
  function handleKeyUp(e) {
    if (e.key === 'Alt' || !e.altKey) {
      if (altBuffer.length >= 2 && activeInput && isEligible(activeInput)) {
        let code = altBuffer;
        if (code.length === 3 && !code.startsWith('0')) code = '0' + code;
        if (ALT_CODES[code]) {
          insertAtCursor(activeInput, ALT_CODES[code]);
        }
      }
      altBuffer = '';
      altKeyDown = false;
    }
  }

  // Handle focusout: flush pending chhoti 'i' if user clicks away
  function handleFocusOut(e) {
    const input = e.target;
    if (input === activeInput && pendingChhotiI) {
      insertAtCursor(input, halfBuffer + 'ि');
      pendingChhotiI = false;
      halfBuffer = '';
    }
  }

  function initGlobalListeners() {
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('keyup', handleKeyUp, true);
    document.addEventListener('focusout', handleFocusOut, true);
  }

  return {
    init: initGlobalListeners,
    isEligible,
    NORMAL_MAP,
    SHIFT_MAP,
    ALT_CODES,
    hidePopup: () => {} // Compatibility stub
  };
})();

// Backward compatibility bridge for any existing references
const HindiIME = KrutiDevEngine;

/**
 * GlobalLangManager — Manages the top navbar language segmented control
 * [ EN | हिन्दी ] and keyboard shortcut (Ctrl+G / Cmd+G).
 */
const GlobalLangManager = (() => {
  function applyLanguageToUI(lang, showToastNotice = false) {
    appState.inputLanguage = lang;
    localStorage.setItem('agrawal_input_language', lang);
    document.body.setAttribute('data-global-lang', lang);

    // Update active class on navbar segmented buttons
    const btnEn = document.getElementById('btn-lang-en');
    const btnHi = document.getElementById('btn-lang-hi');

    if (btnEn) btnEn.classList.toggle('active', lang === 'en');
    if (btnHi) btnHi.classList.toggle('active', lang === 'hi');

    if (lang !== 'hi') {
      HindiIME.hidePopup();
    }

    if (showToastNotice) {
      if (lang === 'hi') {
        showToast('⌨️ Typing Language: कृती देव (Kruti Dev 010) — Remington Keyboard Active', 'info');
      } else {
        showToast('🌐 Typing Language: English', 'info');
      }
    }
  }

  function setLanguage(lang) {
    applyLanguageToUI(lang, true);
  }

  function toggleLanguage() {
    const nextLang = appState.inputLanguage === 'hi' ? 'en' : 'hi';
    setLanguage(nextLang);
  }

  function openKdGuideModal() {
    const modal = document.getElementById('modal-kd-guide');
    if (modal) modal.classList.add('open');
  }

  function closeKdGuideModal() {
    const modal = document.getElementById('modal-kd-guide');
    if (modal) modal.classList.remove('open');
  }

  function init() {
    const saved = localStorage.getItem('agrawal_input_language') || 'en';
    applyLanguageToUI(saved, false);

    // Wire navbar buttons
    const btnEn = document.getElementById('btn-lang-en');
    const btnHi = document.getElementById('btn-lang-hi');
    const btnGuide = document.getElementById('btn-kd-guide');

    if (btnEn) {
      btnEn.addEventListener('click', (e) => {
        e.preventDefault();
        setLanguage('en');
      });
    }

    if (btnHi) {
      btnHi.addEventListener('click', (e) => {
        e.preventDefault();
        setLanguage('hi');
      });
    }

    if (btnGuide) {
      btnGuide.addEventListener('click', (e) => {
        e.preventDefault();
        openKdGuideModal();
      });
    }

    // Modal close button and backdrop click
    const modal = document.getElementById('modal-kd-guide');
    if (modal) {
      modal.querySelectorAll('.kd-modal-close, .modal-backdrop').forEach(el => {
        el.addEventListener('click', closeKdGuideModal);
      });
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeKdGuideModal();
      });
    }

    // Global keyboard shortcut: Ctrl+G or Cmd+G to toggle language
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'g' || e.key === 'G')) {
        e.preventDefault();
        toggleLanguage();
      }
      if (e.key === 'Escape') {
        closeKdGuideModal();
      }
    });

    // Initialize global IME delegation
    HindiIME.init();
  }

  return { init, setLanguage, toggleLanguage, openKdGuideModal, closeKdGuideModal };
})();

// ================= 1. INDIAN CURRENCY NUMBER TO WORDS =================
function numberToWordsIndian(num) {
  const n = parseFloat(num);
  if (isNaN(n) || n <= 0) return 'Zero Only';

  const singleDigits = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const twoDigits = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tensMultiple = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertTwoDigits(n) {
    if (n < 10) return singleDigits[n];
    if (n >= 10 && n < 20) return twoDigits[n - 10];
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    return tensMultiple[tens] + (ones > 0 ? ' ' + singleDigits[ones] : '');
  }

  function convertThreeDigits(n) {
    let str = '';
    const hundred = Math.floor(n / 100);
    const rest = n % 100;
    if (hundred > 0) {
      str += singleDigits[hundred] + ' Hundred';
      if (rest > 0) str += ' and ';
    }
    if (rest > 0) {
      str += convertTwoDigits(rest);
    }
    return str;
  }

  const integerPart = Math.floor(n);
  const decimalPart = Math.round((n - integerPart) * 100);

  let result = '';
  let temp = integerPart;

  const crore = Math.floor(temp / 10000000);
  temp %= 10000000;
  const lakh = Math.floor(temp / 100000);
  temp %= 100000;
  const thousand = Math.floor(temp / 1000);
  temp %= 1000;
  const hundredAndRest = temp;

  if (crore > 0) result += convertTwoDigits(crore) + ' Crore ';
  if (lakh > 0) result += convertTwoDigits(lakh) + ' Lakh ';
  if (thousand > 0) result += convertTwoDigits(thousand) + ' Thousand ';
  if (hundredAndRest > 0) result += convertThreeDigits(hundredAndRest) + ' ';

  result = result.trim() + ' Rupees';

  if (decimalPart > 0) {
    result += ' and ' + convertTwoDigits(decimalPart) + ' Paise';
  }

  return result + ' Only';
}

// ================= 2. TOAST NOTIFICATIONS =================
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 200);
  }, 3200);
}

// ================= 3. SUPABASE INITIALIZATION & SYNC =================
function initSupabase(url = SUPABASE_CONFIG.url, key = SUPABASE_CONFIG.key) {
  const statusBadge = document.getElementById('nav-cloud-status');

  if (!url || !key) {
    supabaseClient = null;
    if (statusBadge) {
      statusBadge.classList.remove('connected');
      statusBadge.querySelector('.status-label').textContent = 'Local Storage';
    }
    return null;
  }

  try {
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      supabaseClient = window.supabase.createClient(url.trim(), key.trim());
      if (statusBadge) {
        statusBadge.classList.add('connected');
        statusBadge.querySelector('.status-label').textContent = 'Cloud Connected';
      }
      return supabaseClient;
    }
  } catch (err) {
    console.error('Supabase connection error:', err);
  }
  return null;
}

// Synchronize all data from Supabase if connected
async function syncFromCloud() {
  if (!supabaseClient) return;

  try {
    // 1. Settings
    const { data: setRes } = await supabaseClient.from('company_settings').select('*').eq('id', 1).single();
    if (setRes) {
      appState.settings = { ...appState.settings, ...setRes };
      localStorage.setItem(KEYS.SETTINGS, JSON.stringify(appState.settings));
      applySettingsToUI();
    }

    // 2. Clients
    const { data: clRes } = await supabaseClient.from('clients').select('*').order('created_at', { ascending: false });
    if (clRes) {
      appState.clients = clRes;
      localStorage.setItem(KEYS.CLIENTS, JSON.stringify(clRes));
      renderClients();
    }

    // 3. Vendors
    const { data: vnRes } = await supabaseClient.from('vendors').select('*').order('created_at', { ascending: false });
    if (vnRes) {
      appState.vendors = vnRes;
      localStorage.setItem(KEYS.VENDORS, JSON.stringify(vnRes));
      renderVendors();
    }

    // 4. Client Invoices
    const { data: cinvRes } = await supabaseClient.from('client_invoices').select('*').order('created_at', { ascending: false });
    if (cinvRes) {
      appState.clientInvoices = cinvRes;
      localStorage.setItem(KEYS.CLIENT_INVOICES, JSON.stringify(cinvRes));
      renderClientInvoices();
    }

    // 5. Vendor Invoices
    const { data: vinvRes } = await supabaseClient.from('vendor_invoices').select('*').order('created_at', { ascending: false });
    if (vinvRes) {
      appState.vendorInvoices = vinvRes;
      localStorage.setItem(KEYS.VENDOR_INVOICES, JSON.stringify(vinvRes));
      renderVendorInvoices();
    }

    // 6. Client Payments
    const { data: cpayRes } = await supabaseClient.from('client_payments').select('*').order('created_at', { ascending: false });
    if (cpayRes) {
      appState.clientPayments = cpayRes;
      localStorage.setItem(KEYS.CLIENT_PAYMENTS, JSON.stringify(cpayRes));
    }

    // 7. Vendor Payments
    const { data: vpayRes } = await supabaseClient.from('vendor_payments').select('*').order('created_at', { ascending: false });
    if (vpayRes) {
      appState.vendorPayments = vpayRes;
      localStorage.setItem(KEYS.VENDOR_PAYMENTS, JSON.stringify(vpayRes));
    }

    updateMainDashboard();
  } catch (err) {
    console.warn('Background cloud sync notice:', err.message);
  }
}

// ================= 4. LOCAL DATA LOAD =================
function loadLocalData() {
  // Settings
  const savedSettings = localStorage.getItem(KEYS.SETTINGS);
  if (savedSettings) {
    try { appState.settings = { ...DEFAULT_SETTINGS, ...JSON.parse(savedSettings) }; } catch (e) {}
  }

  // Clients
  const savedClients = localStorage.getItem(KEYS.CLIENTS);
  if (savedClients) {
    try { appState.clients = JSON.parse(savedClients); } catch (e) {}
  } else {
    // Seed initial demo clients for first-time beginner view
    appState.clients = [
      {
        id: 'cl_deo',
        name: 'District Education Office (DEO)',
        keyword: 'deo',
        contact_person: 'Shri Manoj Agrawal',
        mobile: '98260 44123',
        email: 'deo.vidisha@mp.gov.in',
        gstin: '23MPED00001Z9',
        billing_address: 'Collectorate Campus, Vidisha (M.P.)',
        notes: 'Annual stationery tender orders',
        is_archived: false,
        created_at: new Date('2026-08-01').toISOString()
      },
      {
        id: 'cl_mpseb',
        name: 'Madhya Pradesh State Electricity Board',
        keyword: 'mpseb',
        contact_person: 'Er. Rajesh Saxena',
        mobile: '94251 33210',
        email: 'mpseb.vidisha@mp.gov.in',
        gstin: '23MPSEB8890A1Z5',
        billing_address: 'Madhavganj Sub-Division, Vidisha (M.P.)',
        notes: 'Monthly log-book printing orders',
        is_archived: false,
        created_at: new Date('2026-08-05').toISOString()
      }
    ];
    localStorage.setItem(KEYS.CLIENTS, JSON.stringify(appState.clients));
  }

  // Vendors
  const savedVendors = localStorage.getItem(KEYS.VENDORS);
  if (savedVendors) {
    try { appState.vendors = JSON.parse(savedVendors); } catch (e) {}
  } else {
    // Seed initial demo vendors for first-time beginner view
    appState.vendors = [
      {
        id: 'vn_orient',
        name: 'Orient Paper & Mills Suppliers',
        keyword: 'orient',
        contact_person: 'Mr. Pradeep Sharma',
        mobile: '94250 88234',
        email: 'sales@orientmills.in',
        gstin: '23OPMS1234F1Z8',
        billing_address: 'Industrial Area, Govindpura, Bhopal (M.P.)',
        notes: 'Wholesale ledger and paper ream supplier',
        is_archived: false,
        created_at: new Date('2026-08-01').toISOString()
      },
      {
        id: 'vn_apex',
        name: 'Apex Offset & Screen Printing Inks',
        keyword: 'apex',
        contact_person: 'Mr. Sunil Jain',
        mobile: '98270 11928',
        email: 'info@apexinks.in',
        gstin: '23APEX9988D1Z2',
        billing_address: 'Transport Nagar, Indore (M.P.)',
        notes: 'Printing inks and master plates',
        is_archived: false,
        created_at: new Date('2026-08-05').toISOString()
      }
    ];
    localStorage.setItem(KEYS.VENDORS, JSON.stringify(appState.vendors));
  }

  // Client Invoices
  const savedClientInvoices = localStorage.getItem(KEYS.CLIENT_INVOICES);
  if (savedClientInvoices) {
    try { appState.clientInvoices = JSON.parse(savedClientInvoices); } catch (e) {}
  } else {
    appState.clientInvoices = [
      {
        id: 'cinv_demo3',
        invoice_no: '1003',
        invoice_date: '2026-10-12',
        order_no: 'DEO/VID/2026/842',
        order_date: '2026-10-10',
        due_date: '2026-11-10',
        client_id: 'cl_deo',
        party_name: 'District Education Office (DEO)\nCollectorate Campus, Vidisha (M.P.)',
        party_keyword: 'deo',
        party_mobile: '07592-232456',
        party_gstin: '23AAAGD0145P1Z8',
        items: [
          { item_name: 'Executive Ledger Register (Hardbound)', description: '300 Pages, Superior 80 GSM Ledger Paper, Standard Binding', unit: 'Pcs', qty: 60, rate: 350, amount: 21000, gst_rate: 18, cgst: 1890, sgst: 1890, total: 24780 },
          { item_name: 'JK Copier A4 Paper 75 GSM', description: '500 Sheets per Ream, High Brightness White', unit: 'Box', qty: 50, rate: 300, amount: 15000, gst_rate: 18, cgst: 1350, sgst: 1350, total: 17700 }
        ],
        total_qty: 110,
        taxable_amount: 36000,
        cgst_amount: 3240,
        sgst_amount: 3240,
        grand_total: 42480,
        amount_in_words: numberToWordsIndian(42480),
        payment_status: 'unpaid',
        paid_amount: 0,
        created_at: new Date('2026-10-12T10:00:00Z').toISOString()
      },
      {
        id: 'cinv_demo2',
        invoice_no: '1002',
        invoice_date: '2026-09-08',
        order_no: 'MPSEB/PO-441',
        order_date: '2026-09-05',
        due_date: '2026-10-08',
        client_id: 'cl_mpseb',
        party_name: 'Madhya Pradesh State Electricity Board\nMadhavganj Sub-Division, Vidisha (M.P.)',
        party_keyword: 'mpseb',
        party_mobile: '94251 77890',
        party_gstin: '23AAACM1980K1Z2',
        items: [
          { item_name: 'Pre-Printed Meter Reading Books', description: '100 Sheets per Book, Carbonless Duplicating Paper, Numbered 1-100', unit: 'Book', qty: 120, rate: 250, amount: 30000, gst_rate: 18, cgst: 2700, sgst: 2700, total: 35400 },
          { item_name: 'Official Document Legal File Folders', description: 'Heavy Duty Craft Board with Clip & Index Tab', unit: 'Pkt', qty: 40, rate: 300, amount: 12000, gst_rate: 18, cgst: 1080, sgst: 1080, total: 14160 }
        ],
        total_qty: 160,
        taxable_amount: 42000,
        cgst_amount: 3780,
        sgst_amount: 3780,
        grand_total: 49560,
        amount_in_words: numberToWordsIndian(49560),
        payment_status: 'partially_paid',
        paid_amount: 25000,
        created_at: new Date('2026-09-08T10:00:00Z').toISOString()
      },
      {
        id: 'cinv_demo1',
        invoice_no: '1001',
        invoice_date: '2026-08-14',
        order_no: 'DEO/TND-104',
        order_date: '2026-08-12',
        due_date: '2026-09-14',
        client_id: 'cl_deo',
        party_name: 'District Education Office (DEO)\nCollectorate Campus, Vidisha (M.P.)',
        party_keyword: 'deo',
        party_mobile: '07592-232456',
        party_gstin: '23AAAGD0145P1Z8',
        items: [
          { item_name: 'Annual Examination Answer Sheets', description: '32 Pages, 68 GSM High Opacity Ruled Paper, Serialized', unit: 'Bundle', qty: 50, rate: 500, amount: 25000, gst_rate: 18, cgst: 2250, sgst: 2250, total: 29500 }
        ],
        total_qty: 50,
        taxable_amount: 25000,
        cgst_amount: 2250,
        sgst_amount: 2250,
        grand_total: 29500,
        amount_in_words: numberToWordsIndian(29500),
        payment_status: 'paid',
        paid_amount: 29500,
        created_at: new Date('2026-08-14T10:00:00Z').toISOString()
      }
    ];
    localStorage.setItem(KEYS.CLIENT_INVOICES, JSON.stringify(appState.clientInvoices));
  }

  // Vendor Invoices
  const savedVendorInvoices = localStorage.getItem(KEYS.VENDOR_INVOICES);
  if (savedVendorInvoices) {
    try { appState.vendorInvoices = JSON.parse(savedVendorInvoices); } catch (e) {}
  } else {
    appState.vendorInvoices = [
      {
        id: 'vinv_demo2',
        invoice_no: '9085',
        invoice_date: '2026-09-05',
        order_no: 'APX/INV-9085',
        order_date: '2026-09-02',
        due_date: '2026-10-05',
        vendor_id: 'vn_apex',
        party_name: 'Apex Offset & Screen Printing Inks\nTransport Nagar, Indore (M.P.)',
        party_keyword: 'apex',
        party_mobile: '98260 44521',
        party_gstin: '23AABCA4589H1Z3',
        items: [
          { item_name: 'Process Offset Printing Ink Set (CMYK)', description: 'High Gloss Fast Drying Offset Inks, 4 x 2.5 Kg Cans', unit: 'Set', qty: 4, rate: 4000, amount: 16000, gst_rate: 18, cgst: 1440, sgst: 1440, total: 18880 },
          { item_name: 'Black Screen Printing Ink', description: 'Premium Grade Heavy Viscosity Black, 1 Kg Pack', unit: 'Pcs', qty: 12, rate: 500, amount: 6000, gst_rate: 18, cgst: 540, sgst: 540, total: 7080 }
        ],
        total_qty: 16,
        taxable_amount: 22000,
        cgst_amount: 1980,
        sgst_amount: 1980,
        grand_total: 25960,
        amount_in_words: numberToWordsIndian(25960),
        payment_status: 'paid',
        paid_amount: 25960,
        created_at: new Date('2026-09-05T10:00:00Z').toISOString()
      },
      {
        id: 'vinv_demo1',
        invoice_no: '9041',
        invoice_date: '2026-08-10',
        order_no: 'ORN/BILL-9041',
        order_date: '2026-08-08',
        due_date: '2026-09-10',
        vendor_id: 'vn_orient',
        party_name: 'Orient Paper & Mills Suppliers\nIndustrial Area, Govindpura, Bhopal (M.P.)',
        party_keyword: 'orient',
        party_mobile: '94250 11234',
        party_gstin: '23AABCO8812D1Z9',
        items: [
          { item_name: 'Maplitho Printing Paper Sheets (23 x 36 inch)', description: '70 GSM Pure White Virgin Pulp Sheets', unit: 'Bundle', qty: 10, rate: 1800, amount: 18000, gst_rate: 18, cgst: 1620, sgst: 1620, total: 21240 }
        ],
        total_qty: 10,
        taxable_amount: 18000,
        cgst_amount: 1620,
        sgst_amount: 1620,
        grand_total: 21240,
        amount_in_words: numberToWordsIndian(21240),
        payment_status: 'paid',
        paid_amount: 21240,
        created_at: new Date('2026-08-10T10:00:00Z').toISOString()
      }
    ];
    localStorage.setItem(KEYS.VENDOR_INVOICES, JSON.stringify(appState.vendorInvoices));
  }

  // Self-heal demo or legacy invoices in localStorage that lack items[]
  const defaultDemoItemsMap = {
    'cinv_demo3': {
      order_no: 'DEO/VID/2026/842', order_date: '2026-10-10', due_date: '2026-11-10',
      party_mobile: '07592-232456', party_gstin: '23AAAGD0145P1Z8',
      items: [
        { item_name: 'Executive Ledger Register (Hardbound)', description: '300 Pages, Superior 80 GSM Ledger Paper, Standard Binding', unit: 'Pcs', qty: 60, rate: 350, amount: 21000, gst_rate: 18, cgst: 1890, sgst: 1890, total: 24780 },
        { item_name: 'JK Copier A4 Paper 75 GSM', description: '500 Sheets per Ream, High Brightness White', unit: 'Box', qty: 50, rate: 300, amount: 15000, gst_rate: 18, cgst: 1350, sgst: 1350, total: 17700 }
      ]
    },
    'cinv_demo2': {
      order_no: 'MPSEB/PO-441', order_date: '2026-09-05', due_date: '2026-10-08',
      party_mobile: '94251 77890', party_gstin: '23AAACM1980K1Z2',
      items: [
        { item_name: 'Pre-Printed Meter Reading Books', description: '100 Sheets per Book, Carbonless Duplicating Paper, Numbered 1-100', unit: 'Book', qty: 120, rate: 250, amount: 30000, gst_rate: 18, cgst: 2700, sgst: 2700, total: 35400 },
        { item_name: 'Official Document Legal File Folders', description: 'Heavy Duty Craft Board with Clip & Index Tab', unit: 'Pkt', qty: 40, rate: 300, amount: 12000, gst_rate: 18, cgst: 1080, sgst: 1080, total: 14160 }
      ]
    },
    'cinv_demo1': {
      order_no: 'DEO/TND-104', order_date: '2026-08-12', due_date: '2026-09-14',
      party_mobile: '07592-232456', party_gstin: '23AAAGD0145P1Z8',
      items: [
        { item_name: 'Annual Examination Answer Sheets', description: '32 Pages, 68 GSM High Opacity Ruled Paper, Serialized', unit: 'Bundle', qty: 50, rate: 500, amount: 25000, gst_rate: 18, cgst: 2250, sgst: 2250, total: 29500 }
      ]
    },
    'vinv_demo2': {
      order_no: 'APX/INV-9085', order_date: '2026-09-02', due_date: '2026-10-05',
      party_mobile: '98260 44521', party_gstin: '23AABCA4589H1Z3',
      items: [
        { item_name: 'Process Offset Printing Ink Set (CMYK)', description: 'High Gloss Fast Drying Offset Inks, 4 x 2.5 Kg Cans', unit: 'Set', qty: 4, rate: 4000, amount: 16000, gst_rate: 18, cgst: 1440, sgst: 1440, total: 18880 },
        { item_name: 'Black Screen Printing Ink', description: 'Premium Grade Heavy Viscosity Black, 1 Kg Pack', unit: 'Pcs', qty: 12, rate: 500, amount: 6000, gst_rate: 18, cgst: 540, sgst: 540, total: 7080 }
      ]
    },
    'vinv_demo1': {
      order_no: 'ORN/BILL-9041', order_date: '2026-08-08', due_date: '2026-09-10',
      party_mobile: '94250 11234', party_gstin: '23AABCO8812D1Z9',
      items: [
        { item_name: 'Maplitho Printing Paper Sheets (23 x 36 inch)', description: '70 GSM Pure White Virgin Pulp Sheets', unit: 'Bundle', qty: 10, rate: 1800, amount: 18000, gst_rate: 18, cgst: 1620, sgst: 1620, total: 21240 }
      ]
    }
  };

  let clientNeedsUpdate = false;
  appState.clientInvoices.forEach(inv => {
    if (defaultDemoItemsMap[inv.id] && (!Array.isArray(inv.items) || inv.items.length === 0)) {
      Object.assign(inv, defaultDemoItemsMap[inv.id]);
      clientNeedsUpdate = true;
    }
  });
  if (clientNeedsUpdate) {
    localStorage.setItem(KEYS.CLIENT_INVOICES, JSON.stringify(appState.clientInvoices));
  }

  let vendorNeedsUpdate = false;
  appState.vendorInvoices.forEach(inv => {
    if (defaultDemoItemsMap[inv.id] && (!Array.isArray(inv.items) || inv.items.length === 0)) {
      Object.assign(inv, defaultDemoItemsMap[inv.id]);
      vendorNeedsUpdate = true;
    }
  });
  if (vendorNeedsUpdate) {
    localStorage.setItem(KEYS.VENDOR_INVOICES, JSON.stringify(appState.vendorInvoices));
  }

  // Client Payments
  const savedClientPayments = localStorage.getItem(KEYS.CLIENT_PAYMENTS);
  if (savedClientPayments) {
    try { appState.clientPayments = JSON.parse(savedClientPayments); } catch (e) {}
  } else {
    appState.clientPayments = [
      {
        id: 'cpay_demo2',
        client_id: 'cl_mpseb',
        payment_date: '2026-09-18',
        amount: 25000,
        payment_mode: 'Cheque',
        reference_no: 'CHQ-889012',
        notes: 'Part payment against Inv #1002',
        created_at: new Date('2026-09-18T10:00:00Z').toISOString()
      },
      {
        id: 'cpay_demo1',
        client_id: 'cl_deo',
        payment_date: '2026-08-20',
        amount: 29500,
        payment_mode: 'Bank Transfer',
        reference_no: 'IMPS/6241088',
        notes: 'Full settlement of Inv #1001',
        created_at: new Date('2026-08-20T10:00:00Z').toISOString()
      }
    ];
    localStorage.setItem(KEYS.CLIENT_PAYMENTS, JSON.stringify(appState.clientPayments));
  }

  // Vendor Payments
  const savedVendorPayments = localStorage.getItem(KEYS.VENDOR_PAYMENTS);
  if (savedVendorPayments) {
    try { appState.vendorPayments = JSON.parse(savedVendorPayments); } catch (e) {}
  } else {
    appState.vendorPayments = [
      {
        id: 'vpay_demo2',
        vendor_id: 'vn_apex',
        payment_date: '2026-09-10',
        amount: 25960,
        payment_mode: 'UPI',
        reference_no: 'UPI/942508823',
        notes: 'Cleared Inv #9085',
        created_at: new Date('2026-09-10T10:00:00Z').toISOString()
      },
      {
        id: 'vpay_demo1',
        vendor_id: 'vn_orient',
        payment_date: '2026-08-15',
        amount: 21240,
        payment_mode: 'RTGS/NEFT',
        reference_no: 'BARB2608112',
        notes: 'Cleared Inv #9041',
        created_at: new Date('2026-08-15T10:00:00Z').toISOString()
      }
    ];
    localStorage.setItem(KEYS.VENDOR_PAYMENTS, JSON.stringify(appState.vendorPayments));
  }

  // Supabase Cloud Initialization from SUPABASE_CONFIG
  if (SUPABASE_CONFIG.url && SUPABASE_CONFIG.key) {
    initSupabase(SUPABASE_CONFIG.url, SUPABASE_CONFIG.key);
  } else {
    initSupabase('', '');
  }
}

// ================= 5. MASTER SETTINGS LOGIC =================
function applySettingsToUI() {
  const s = appState.settings;

  // Top Navbar
  document.getElementById('nav-brand-name').textContent = s.company_name || 'My Company';
  document.getElementById('nav-brand-tagline').textContent = s.tagline || '';

  // Main Home Badge Panel
  document.getElementById('summary-company').textContent = s.company_name || '-';
  document.getElementById('summary-gstin').textContent = s.gstin || '-';
  document.getElementById('summary-contact').textContent = s.mobile_number || '-';
  document.getElementById('summary-bank').textContent = s.bank_name || '-';

  // Fill Settings Modal Form Inputs
  document.getElementById('company-name').value = s.company_name || '';
  document.getElementById('company-tagline').value = s.tagline || '';
  document.getElementById('company-gstin').value = s.gstin || '';
  document.getElementById('company-mobile').value = s.mobile_number || '';
  document.getElementById('company-address').value = s.full_address || '';
  document.getElementById('setting-default-gst').value = s.default_gst_rate || 18;
  document.getElementById('setting-units').value = s.predefined_units || '';
  document.getElementById('setting-payment-modes').value = s.payment_modes || '';
  renderTagChips('units');
  renderTagChips('payment-modes');
  document.getElementById('setting-bank-name').value = s.bank_name || '';
  document.getElementById('setting-account-no').value = s.account_no || '';
  document.getElementById('setting-ifsc').value = s.ifsc_branch || '';

  // Header Image / Logo Preview
  const logoPreviewBox = document.getElementById('logo-preview-box');
  const logoPreviewImg = document.getElementById('logo-preview-img');
  const removeLogoBtn = document.getElementById('btn-remove-logo');

  if (s.header_logo_url) {
    logoPreviewImg.src = s.header_logo_url;
    logoPreviewBox.style.display = 'block';
    removeLogoBtn.style.display = 'inline-block';
  } else {
    logoPreviewImg.src = '';
    logoPreviewBox.style.display = 'none';
    removeLogoBtn.style.display = 'none';
  }

  // Update Paper Invoice Header Elements
  const paperTextHeader = document.getElementById('paper-text-header');
  const paperImageHeader = document.getElementById('paper-image-header');
  const paperHeaderImg = document.getElementById('paper-header-img');

  if (s.header_logo_url) {
    paperTextHeader.style.display = 'none';
    paperImageHeader.style.display = 'block';
    paperHeaderImg.src = s.header_logo_url;
  } else {
    paperTextHeader.style.display = 'block';
    paperImageHeader.style.display = 'none';
    document.getElementById('paper-tagline').textContent = s.tagline || '';
    document.getElementById('paper-gstin').textContent = s.gstin || '';
    document.getElementById('paper-company-name').textContent = s.company_name || '';
    document.getElementById('paper-address').textContent = s.full_address || '';
    document.getElementById('paper-mobile').textContent = s.mobile_number || '';
  }

  // Paper Bank details
  document.getElementById('paper-bank-name').textContent = s.bank_name || '';
  document.getElementById('paper-account-no').textContent = s.account_no || '';
  document.getElementById('paper-ifsc').textContent = s.ifsc_branch || '';
  document.getElementById('paper-sign-company').textContent = (s.company_name || '').toUpperCase();
}

// Logo image file upload handler (converts to base64 for portable zero-server persistence)
function handleLogoUpload(input) {
  if (input.files && input.files[0]) {
    const file = input.files[0];
    if (file.size > 2 * 1024 * 1024) {
      alert('File size exceeds 2MB limit. Please choose a smaller image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = function (e) {
      appState.settings.header_logo_url = e.target.result;
      document.getElementById('logo-preview-img').src = e.target.result;
      document.getElementById('logo-preview-box').style.display = 'block';
      document.getElementById('btn-remove-logo').style.display = 'inline-block';
    };
    reader.readAsDataURL(file);
  }
}

function removeLogoImage() {
  appState.settings.header_logo_url = '';
  document.getElementById('company-header-logo-input').value = '';
  document.getElementById('logo-preview-img').src = '';
  document.getElementById('logo-preview-box').style.display = 'none';
  document.getElementById('btn-remove-logo').style.display = 'none';
}

// ================= TAG / CHIP MANAGER FOR SETTINGS =================
const tagManagerConfigs = {
  'units': {
    hiddenInputId: 'setting-units',
    chipsWrapperId: 'units-chips-wrapper',
    newInputId: 'new-unit-input',
    addBtnId: 'btn-add-unit'
  },
  'payment-modes': {
    hiddenInputId: 'setting-payment-modes',
    chipsWrapperId: 'payment-modes-chips-wrapper',
    newInputId: 'new-payment-mode-input',
    addBtnId: 'btn-add-payment-mode'
  }
};

function getTagList(type) {
  const cfg = tagManagerConfigs[type];
  if (!cfg) return [];
  const hiddenInput = document.getElementById(cfg.hiddenInputId);
  if (!hiddenInput || !hiddenInput.value) return [];
  return hiddenInput.value
    .split(',')
    .map(t => t.trim())
    .filter(Boolean);
}

function setTagList(type, tags) {
  const cfg = tagManagerConfigs[type];
  if (!cfg) return;
  const hiddenInput = document.getElementById(cfg.hiddenInputId);
  if (!hiddenInput) return;
  // Deduplicate case-insensitively while preserving original casing
  const seen = new Set();
  const uniqueTags = [];
  tags.forEach(t => {
    const key = t.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueTags.push(t);
    }
  });
  hiddenInput.value = uniqueTags.join(', ');
  renderTagChips(type);
}

function renderTagChips(type) {
  const cfg = tagManagerConfigs[type];
  if (!cfg) return;
  const wrapper = document.getElementById(cfg.chipsWrapperId);
  if (!wrapper) return;

  const tags = getTagList(type);
  wrapper.innerHTML = '';

  if (tags.length === 0) {
    wrapper.innerHTML = '<span class="tag-empty-hint">No items configured yet. Add one below.</span>';
    return;
  }

  tags.forEach((tag, idx) => {
    const chip = document.createElement('span');
    chip.className = 'tag-chip';

    const labelSpan = document.createElement('span');
    labelSpan.className = 'tag-chip-label';
    labelSpan.textContent = tag;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'tag-chip-remove';
    removeBtn.title = `Remove ${tag}`;
    removeBtn.innerHTML = '&times;';
    removeBtn.addEventListener('click', () => removeTagItem(type, idx));

    chip.appendChild(labelSpan);
    chip.appendChild(removeBtn);
    wrapper.appendChild(chip);
  });
}

function addTagItem(type, val) {
  if (!val) return;
  const newItems = val.split(',').map(s => s.trim()).filter(Boolean);
  if (newItems.length === 0) return;

  const current = getTagList(type);
  const updated = [...current, ...newItems];
  setTagList(type, updated);
}

function removeTagItem(type, idx) {
  const current = getTagList(type);
  if (idx >= 0 && idx < current.length) {
    current.splice(idx, 1);
    setTagList(type, current);
  }
}

function initTagManagers() {
  ['units', 'payment-modes'].forEach(type => {
    const cfg = tagManagerConfigs[type];
    const addBtn = document.getElementById(cfg.addBtnId);
    const input = document.getElementById(cfg.newInputId);

    if (addBtn && input) {
      const handleAdd = () => {
        const val = input.value.trim();
        if (val) {
          addTagItem(type, val);
          input.value = '';
          input.focus();
        }
      };

      addBtn.addEventListener('click', handleAdd);

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ',') {
          e.preventDefault();
          handleAdd();
        }
      });
    }
  });
}

// Settings Modal Controls
const settingsModal = document.getElementById('settings-modal');
const openSettingsBtn = document.getElementById('open-settings-btn');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const cancelSettingsBtn = document.getElementById('cancel-settings-btn');

function openSettingsModal() {
  settingsModal.classList.add('open');
  settingsModal.setAttribute('aria-hidden', 'false');
  applySettingsToUI();
}

function closeSettingsModal() {
  settingsModal.classList.remove('open');
  settingsModal.setAttribute('aria-hidden', 'true');
}

if (openSettingsBtn) openSettingsBtn.addEventListener('click', openSettingsModal);
if (closeSettingsBtn) closeSettingsBtn.addEventListener('click', closeSettingsModal);
if (cancelSettingsBtn) cancelSettingsBtn.addEventListener('click', closeSettingsModal);

document.getElementById('settings-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  // Auto-add any un-submitted text in the tag inputs
  const newUnitInput = document.getElementById('new-unit-input');
  if (newUnitInput && newUnitInput.value.trim()) {
    addTagItem('units', newUnitInput.value.trim());
    newUnitInput.value = '';
  }
  const newPaymentInput = document.getElementById('new-payment-mode-input');
  if (newPaymentInput && newPaymentInput.value.trim()) {
    addTagItem('payment-modes', newPaymentInput.value.trim());
    newPaymentInput.value = '';
  }

  const statusMsg = document.getElementById('save-status-msg');
  statusMsg.className = 'status-message';
  statusMsg.textContent = 'Saving settings...';
  statusMsg.style.display = 'block';

  const updatedSettings = {
    ...appState.settings,
    id: 1,
    company_name: document.getElementById('company-name').value.trim(),
    tagline: document.getElementById('company-tagline').value.trim(),
    gstin: document.getElementById('company-gstin').value.trim(),
    mobile_number: document.getElementById('company-mobile').value.trim(),
    full_address: document.getElementById('company-address').value.trim(),
    default_gst_rate: parseFloat(document.getElementById('setting-default-gst').value) || 18,
    predefined_units: document.getElementById('setting-units').value.trim(),
    payment_modes: document.getElementById('setting-payment-modes').value.trim(),
    bank_name: document.getElementById('setting-bank-name').value.trim(),
    account_no: document.getElementById('setting-account-no').value.trim(),
    ifsc_branch: document.getElementById('setting-ifsc').value.trim(),
    updated_at: new Date().toISOString()
  };

  appState.settings = updatedSettings;
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(updatedSettings));
  applySettingsToUI();

  // If Supabase is connected via SUPABASE_CONFIG, sync company settings to cloud
  if (supabaseClient) {
    try {
      const { error } = await supabaseClient.from('company_settings').upsert(updatedSettings, { onConflict: 'id' });
      if (error) {
        console.warn('Supabase settings sync error:', error.message);
      }
    } catch (err) {
      console.warn('Supabase settings sync error:', err.message);
    }
  }

  statusMsg.className = 'status-message success';
  statusMsg.textContent = '✓ Master settings updated successfully!';
  showToast('Global settings saved successfully!', 'success');

  setTimeout(() => {
    closeSettingsModal();
    statusMsg.style.display = 'none';
  }, 900);
});

// ================= 6. NAVIGATION & TAB SWITCHING =================
const navTabs = document.querySelectorAll('.bottom-dock .nav-tab');
const pageViews = document.querySelectorAll('.page-view');
const subViews = document.querySelectorAll('.sub-view');

function switchTab(pageId) {
  // Hide any open sub-views
  subViews.forEach(v => v.classList.remove('active'));

  // Switch active page
  pageViews.forEach(page => {
    if (page.id === pageId) {
      page.classList.add('active');
    } else {
      page.classList.remove('active');
    }
  });

  // Switch dock tab highlighting
  navTabs.forEach(tab => {
    if (tab.getAttribute('data-page') === pageId) {
      tab.classList.add('active');
    } else {
      tab.classList.remove('active');
    }
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Refresh relevant tables on tab switch
  if (pageId === 'page-main-home') updateMainDashboard();
  if (pageId === 'page-client-management') renderClients();
  if (pageId === 'page-vendor-management') renderVendors();
  if (pageId === 'page-client-dashboard') renderClientInvoices();
  if (pageId === 'page-vendor-dashboard') renderVendorInvoices();
}

navTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const targetPageId = tab.getAttribute('data-page');
    switchTab(targetPageId);
  });
});

// Close backdrop on outside click
[settingsModal, document.getElementById('client-modal'), document.getElementById('vendor-modal'), document.getElementById('payment-modal')].forEach(modal => {
  if (!modal) return;
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
  });
});

// ================= 7. CLIENT MANAGEMENT =================
function renderClients(filterQuery = '') {
  const tbody = document.getElementById('clients-tbody');
  const countBadge = document.getElementById('client-count-badge');
  if (!tbody) return;

  const q = filterQuery.toLowerCase().trim();
  const filtered = appState.clients.filter(c => {
    if (c.is_archived) return false;
    if (!q) return true;
    return (
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.keyword && c.keyword.toLowerCase().includes(q)) ||
      (c.mobile && c.mobile.includes(q)) ||
      (c.gstin && c.gstin.toLowerCase().includes(q))
    );
  });

  countBadge.textContent = `${filtered.length} Client${filtered.length === 1 ? '' : 's'} Registered`;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted" style="padding: 32px 0;">No clients found matching criteria.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(c => {
    const stats = calculatePartyBalance('client', c.id);
    const balanceColor = stats.outstanding > 0 ? 'text-accent font-bold' : 'text-success font-bold';

    return `
      <tr>
        <td><span class="code-badge">${c.keyword || '-'}</span></td>
        <td><strong>${c.name}</strong></td>
        <td>${c.contact_person || '-'}</td>
        <td>${c.mobile || '-'}</td>
        <td><small>${c.gstin || '-'}</small></td>
        <td class="text-right ${balanceColor}">₹${stats.outstanding.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="text-center">
          <div class="action-btns-wrap">
            <button class="btn btn-secondary btn-sm" onclick="openLedger('client', '${c.id}')" title="Open Dedicated Ledger">Ledger</button>
            <button class="btn btn-ghost btn-sm" onclick="openClientModal('${c.id}')" title="Edit Client">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            </button>
            <button class="btn btn-ghost btn-sm text-danger" onclick="archiveParty('client', '${c.id}')" title="Archive Client">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function filterClients() {
  const query = document.getElementById('client-search-input').value;
  renderClients(query);
}

// Client Modal Controls
function openClientModal(clientId = null) {
  const modal = document.getElementById('client-modal');
  const title = document.getElementById('client-modal-title');
  const idInput = document.getElementById('client-form-id');

  if (clientId) {
    const client = appState.clients.find(c => c.id === clientId);
    if (!client) return;
    title.textContent = 'Edit Client Profile';
    idInput.value = client.id;
    document.getElementById('client-name').value = client.name || '';
    document.getElementById('client-keyword').value = client.keyword || '';
    document.getElementById('client-contact').value = client.contact_person || '';
    document.getElementById('client-mobile').value = client.mobile || '';
    document.getElementById('client-email').value = client.email || '';
    document.getElementById('client-gstin').value = client.gstin || '';
    document.getElementById('client-address').value = client.billing_address || '';
    document.getElementById('client-notes').value = client.notes || '';
  } else {
    title.textContent = 'Add New Client';
    idInput.value = '';
    document.getElementById('client-form').reset();
  }

  modal.classList.add('open');
}

function closeClientModal() {
  document.getElementById('client-modal').classList.remove('open');
}

async function saveClientForm(e) {
  e.preventDefault();
  const idInput = document.getElementById('client-form-id').value;
  const isEdit = !!idInput;
  const clientId = isEdit ? idInput : 'cl_' + Date.now();

  const clientData = {
    id: clientId,
    name: document.getElementById('client-name').value.trim(),
    keyword: document.getElementById('client-keyword').value.trim().toLowerCase(),
    contact_person: document.getElementById('client-contact').value.trim(),
    mobile: document.getElementById('client-mobile').value.trim(),
    email: document.getElementById('client-email').value.trim(),
    gstin: document.getElementById('client-gstin').value.trim(),
    billing_address: document.getElementById('client-address').value.trim(),
    notes: document.getElementById('client-notes').value.trim(),
    is_archived: false,
    created_at: isEdit ? (appState.clients.find(c => c.id === clientId)?.created_at || new Date().toISOString()) : new Date().toISOString()
  };

  if (isEdit) {
    appState.clients = appState.clients.map(c => c.id === clientId ? clientData : c);
  } else {
    appState.clients.unshift(clientData);
  }

  localStorage.setItem(KEYS.CLIENTS, JSON.stringify(appState.clients));
  renderClients();
  closeClientModal();
  showToast(`Client "${clientData.name}" saved successfully!`, 'success');

  // If invoice builder is open, auto-select this new client
  const builderActive = document.getElementById('view-invoice-builder')?.classList.contains('active');
  if (builderActive && currentBuilderEntityType === 'client') {
    selectPartyForBuilder(clientId);
  }

  // Supabase sync
  if (supabaseClient) {
    try {
      await supabaseClient.from('clients').upsert(clientData, { onConflict: 'id' });
    } catch (err) {
      console.warn('Cloud sync error for client:', err.message);
    }
  }
}

// ================= 8. VENDOR MANAGEMENT =================
function renderVendors(filterQuery = '') {
  const tbody = document.getElementById('vendors-tbody');
  const countBadge = document.getElementById('vendor-count-badge');
  if (!tbody) return;

  const q = filterQuery.toLowerCase().trim();
  const filtered = appState.vendors.filter(v => {
    if (v.is_archived) return false;
    if (!q) return true;
    return (
      (v.name && v.name.toLowerCase().includes(q)) ||
      (v.keyword && v.keyword.toLowerCase().includes(q)) ||
      (v.mobile && v.mobile.includes(q)) ||
      (v.gstin && v.gstin.toLowerCase().includes(q))
    );
  });

  countBadge.textContent = `${filtered.length} Vendor${filtered.length === 1 ? '' : 's'} Registered`;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted" style="padding: 32px 0;">No vendors found matching criteria.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(v => {
    const stats = calculatePartyBalance('vendor', v.id);
    const balanceColor = stats.outstanding > 0 ? 'text-accent font-bold' : 'text-success font-bold';

    return `
      <tr>
        <td><span class="code-badge">${v.keyword || '-'}</span></td>
        <td><strong>${v.name}</strong></td>
        <td>${v.contact_person || '-'}</td>
        <td>${v.mobile || '-'}</td>
        <td><small>${v.gstin || '-'}</small></td>
        <td class="text-right ${balanceColor}">₹${stats.outstanding.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="text-center">
          <div class="action-btns-wrap">
            <button class="btn btn-secondary btn-sm" onclick="openLedger('vendor', '${v.id}')" title="Open Dedicated Ledger">Ledger</button>
            <button class="btn btn-ghost btn-sm" onclick="openVendorModal('${v.id}')" title="Edit Vendor">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            </button>
            <button class="btn btn-ghost btn-sm text-danger" onclick="archiveParty('vendor', '${v.id}')" title="Archive Vendor">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function filterVendors() {
  const query = document.getElementById('vendor-search-input').value;
  renderVendors(query);
}

// Vendor Modal Controls
function openVendorModal(vendorId = null) {
  const modal = document.getElementById('vendor-modal');
  const title = document.getElementById('vendor-modal-title');
  const idInput = document.getElementById('vendor-form-id');

  if (vendorId) {
    const vendor = appState.vendors.find(v => v.id === vendorId);
    if (!vendor) return;
    title.textContent = 'Edit Vendor Profile';
    idInput.value = vendor.id;
    document.getElementById('vendor-name').value = vendor.name || '';
    document.getElementById('vendor-keyword').value = vendor.keyword || '';
    document.getElementById('vendor-contact').value = vendor.contact_person || '';
    document.getElementById('vendor-mobile').value = vendor.mobile || '';
    document.getElementById('vendor-email').value = vendor.email || '';
    document.getElementById('vendor-gstin').value = vendor.gstin || '';
    document.getElementById('vendor-address').value = vendor.billing_address || '';
    document.getElementById('vendor-notes').value = vendor.notes || '';
  } else {
    title.textContent = 'Add New Vendor';
    idInput.value = '';
    document.getElementById('vendor-form').reset();
  }

  modal.classList.add('open');
}

function closeVendorModal() {
  document.getElementById('vendor-modal').classList.remove('open');
}

async function saveVendorForm(e) {
  e.preventDefault();
  const idInput = document.getElementById('vendor-form-id').value;
  const isEdit = !!idInput;
  const vendorId = isEdit ? idInput : 'vn_' + Date.now();

  const vendorData = {
    id: vendorId,
    name: document.getElementById('vendor-name').value.trim(),
    keyword: document.getElementById('vendor-keyword').value.trim().toLowerCase(),
    contact_person: document.getElementById('vendor-contact').value.trim(),
    mobile: document.getElementById('vendor-mobile').value.trim(),
    email: document.getElementById('vendor-email').value.trim(),
    gstin: document.getElementById('vendor-gstin').value.trim(),
    billing_address: document.getElementById('vendor-address').value.trim(),
    notes: document.getElementById('vendor-notes').value.trim(),
    is_archived: false,
    created_at: isEdit ? (appState.vendors.find(v => v.id === vendorId)?.created_at || new Date().toISOString()) : new Date().toISOString()
  };

  if (isEdit) {
    appState.vendors = appState.vendors.map(v => v.id === vendorId ? vendorData : v);
  } else {
    appState.vendors.unshift(vendorData);
  }

  localStorage.setItem(KEYS.VENDORS, JSON.stringify(appState.vendors));
  renderVendors();
  closeVendorModal();
  showToast(`Vendor "${vendorData.name}" saved successfully!`, 'success');

  // If invoice builder is open, auto-select this new vendor
  const builderActive = document.getElementById('view-invoice-builder')?.classList.contains('active');
  if (builderActive && currentBuilderEntityType === 'vendor') {
    selectPartyForBuilder(vendorId);
  }

  // Supabase sync
  if (supabaseClient) {
    try {
      await supabaseClient.from('vendors').upsert(vendorData, { onConflict: 'id' });
    } catch (err) {
      console.warn('Cloud sync error for vendor:', err.message);
    }
  }
}

// Archive helper
async function archiveParty(type, id) {
  const isClient = type === 'client';
  const list = isClient ? appState.clients : appState.vendors;
  const item = list.find(x => x.id === id);
  if (!item) return;

  if (!confirm(`Are you sure you want to archive ${isClient ? 'client' : 'vendor'} "${item.name}"?`)) return;

  item.is_archived = true;
  localStorage.setItem(isClient ? KEYS.CLIENTS : KEYS.VENDORS, JSON.stringify(list));

  if (isClient) renderClients();
  else renderVendors();

  showToast(`${isClient ? 'Client' : 'Vendor'} archived.`, 'info');

  if (supabaseClient) {
    try {
      await supabaseClient.from(isClient ? 'clients' : 'vendors').update({ is_archived: true }).eq('id', id);
    } catch (e) {}
  }
}

// ================= 9. BALANCE & LEDGER CALCULATION =================
function calculatePartyBalance(type, partyId) {
  const isClient = type === 'client';
  const invoices = (isClient ? appState.clientInvoices : appState.vendorInvoices).filter(inv => {
    return isClient ? (String(inv.client_id) === String(partyId)) : (String(inv.vendor_id) === String(partyId));
  });

  const payments = (isClient ? appState.clientPayments : appState.vendorPayments).filter(p => {
    return isClient ? (String(p.client_id) === String(partyId)) : (String(p.vendor_id) === String(partyId));
  });

  const totalBilled = invoices.reduce((sum, inv) => sum + (parseFloat(inv.grand_total) || 0), 0);
  const totalPaid = payments.reduce((sum, pay) => sum + (parseFloat(pay.amount) || 0), 0);
  const outstanding = totalBilled - totalPaid;

  return {
    totalBilled,
    totalPaid,
    outstanding,
    invoicesCount: invoices.length,
    paymentsCount: payments.length,
    lastInvoiceDate: invoices.length > 0 ? invoices[0].invoice_date : '-',
    lastPaymentDate: payments.length > 0 ? payments[0].payment_date : '-'
  };
}

// Open Dedicated Ledger
function openLedger(type, partyId) {
  currentLedgerEntity = { type, id: partyId };
  const isClient = type === 'client';
  const party = (isClient ? appState.clients : appState.vendors).find(p => p.id === partyId);
  if (!party) return;

  // Set Header & Badges
  document.getElementById('ledger-entity-type-badge').textContent = isClient ? 'Client Ledger' : 'Vendor Ledger';
  document.getElementById('ledger-title-name').textContent = party.name;
  document.getElementById('ledger-metric-label-billed').textContent = isClient ? 'Total Invoiced Sales' : 'Total Purchases';
  document.getElementById('ledger-metric-label-paid').textContent = isClient ? 'Total Collections (Received)' : 'Total Paid Out';

  // Compute stats
  const stats = calculatePartyBalance(type, partyId);
  document.getElementById('ledger-total-billed').textContent = '₹' + stats.totalBilled.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  document.getElementById('ledger-total-paid').textContent = '₹' + stats.totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  document.getElementById('ledger-outstanding-balance').textContent = '₹' + stats.outstanding.toLocaleString('en-IN', { minimumFractionDigits: 2 });

  const standingBadge = document.getElementById('ledger-standing-badge');
  if (stats.outstanding <= 0) {
    standingBadge.textContent = 'Cleared (Nil)';
    standingBadge.className = 'kpi-value text-success';
  } else {
    standingBadge.textContent = 'Active Balance';
    standingBadge.className = 'kpi-value text-accent';
  }

  // Profile Details
  document.getElementById('ledger-info-keyword').textContent = party.keyword || '-';
  document.getElementById('ledger-info-contact').textContent = party.contact_person || '-';
  document.getElementById('ledger-info-mobile').textContent = party.mobile || '-';
  document.getElementById('ledger-info-email').textContent = party.email || '-';
  document.getElementById('ledger-info-gstin').textContent = party.gstin || '-';
  document.getElementById('ledger-info-address').textContent = party.billing_address || '-';
  document.getElementById('ledger-info-notes').textContent = party.notes || '-';

  // Activity Stats
  document.getElementById('ledger-stat-invoices').textContent = stats.invoicesCount;
  document.getElementById('ledger-stat-last-inv').textContent = stats.lastInvoiceDate;
  document.getElementById('ledger-stat-payments').textContent = stats.paymentsCount;
  document.getElementById('ledger-stat-last-pay').textContent = stats.lastPaymentDate;

  // Build Statement of Accounts (Chronological transactions)
  renderLedgerStatement(type, partyId);

  // Show Sub-View
  pageViews.forEach(p => p.classList.remove('active'));
  document.getElementById('view-ledger').classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeLedgerView() {
  document.getElementById('view-ledger').classList.remove('active');
  if (currentLedgerEntity && currentLedgerEntity.type === 'vendor') {
    switchTab('page-vendor-management');
  } else {
    switchTab('page-client-management');
  }
}

function editCurrentLedgerParty() {
  if (!currentLedgerEntity) return;
  if (currentLedgerEntity.type === 'client') {
    openClientModal(currentLedgerEntity.id);
  } else {
    openVendorModal(currentLedgerEntity.id);
  }
}

function renderLedgerStatement(type, partyId) {
  const tbody = document.getElementById('ledger-statement-tbody');
  const isClient = type === 'client';

  const invoices = (isClient ? appState.clientInvoices : appState.vendorInvoices).filter(inv => {
    return isClient ? (String(inv.client_id) === String(partyId)) : (String(inv.vendor_id) === String(partyId));
  });

  const payments = (isClient ? appState.clientPayments : appState.vendorPayments).filter(p => {
    return isClient ? (String(p.client_id) === String(partyId)) : (String(p.vendor_id) === String(partyId));
  });

  // Merge into unified chronological stream
  const transactions = [];

  invoices.forEach(inv => {
    transactions.push({
      date: inv.invoice_date || inv.created_at.split('T')[0],
      ref: `Inv #${inv.invoice_no}`,
      typeLabel: 'Invoice (Bill)',
      typeClass: 'category-pill',
      debit: parseFloat(inv.grand_total) || 0,
      credit: 0,
      mode: inv.payment_status ? inv.payment_status.replace('_', ' ') : 'unpaid',
      isInvoice: true,
      rawObj: inv
    });
  });

  payments.forEach(pay => {
    const payType = pay.payment_type || 'against_bills';
    let typeLabel = 'Payment (Credit)';
    let typeClass = 'category-pill ledger-tag-against_bills';
    let refText = pay.reference_no ? `Pay (${pay.reference_no})` : 'Payment Entry';

    if (payType === 'advance') {
      typeLabel = 'Advance Deposit';
      typeClass = 'category-pill ledger-tag-advance';
      refText = pay.reference_no ? `Advance (${pay.reference_no})` : 'Advance Payment';
    } else if (payType === 'return') {
      typeLabel = 'Return / Refund';
      typeClass = 'category-pill ledger-tag-return';
      refText = pay.reference_no ? `Return (${pay.reference_no})` : 'Goods Return / Refund';
    } else if (payType === 'no_bill') {
      typeLabel = 'On-Account (No Bill)';
      typeClass = 'category-pill ledger-tag-no_bill';
      refText = pay.reference_no ? `On-Acc (${pay.reference_no})` : 'No-Bill Pay (खाते में)';
    } else if (payType === 'against_bills' && pay.allocations && pay.allocations.length > 0) {
      typeLabel = 'Bill Settlement';
      typeClass = 'category-pill ledger-tag-against_bills';
      const billsStr = pay.allocations.map(a => '#' + a.invoice_no).join(', ');
      refText = `Bills: ${billsStr}${pay.reference_no ? ' • ' + pay.reference_no : ''}`;
    }

    transactions.push({
      date: pay.payment_date,
      ref: refText,
      typeLabel: typeLabel,
      typeClass: typeClass,
      debit: 0,
      credit: parseFloat(pay.amount) || 0,
      mode: pay.payment_mode || 'Cash',
      isInvoice: false,
      rawObj: pay
    });
  });

  // Sort ascending by date for accurate running balance
  transactions.sort((a, b) => new Date(a.date) - new Date(b.date));

  if (transactions.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted" style="padding: 28px 0;">No statement records found for this party.</td></tr>`;
    return;
  }

  let runningBalance = 0;
  tbody.innerHTML = transactions.map(t => {
    runningBalance += (t.debit - t.credit);

    const debitStr = t.debit > 0 ? `₹${t.debit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '-';
    const creditStr = t.credit > 0 ? `<span class="text-success">₹${t.credit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>` : '-';
    const balanceColor = runningBalance > 0 ? 'text-accent font-bold' : 'text-success font-bold';

    return `
      <tr>
        <td>${t.date}</td>
        <td><strong>${t.ref}</strong></td>
        <td><span class="${t.typeClass}" style="margin:0; font-size:10px;">${t.typeLabel}</span></td>
        <td class="text-right">${debitStr}</td>
        <td class="text-right">${creditStr}</td>
        <td class="text-right ${balanceColor}">₹${runningBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
        <td><small class="text-muted">${t.mode}</small></td>
      </tr>
    `;
  }).join('');
}

// ================= 10. UNIFIED MULTI-MODE PAYMENT WIZARD =================
let currentPaymentType = 'against_bills';
let currentPendingBills = [];

function setPaymentType(type) {
  currentPaymentType = type;
  const typeInput = document.getElementById('payment-selected-type');
  if (typeInput) typeInput.value = type;

  // Update button pills active state
  document.querySelectorAll('#pay-type-pills .pay-type-pill').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-type') === type);
  });

  // Toggle dynamic sub-sections
  const secBills = document.getElementById('section-against-bills');
  const secAdv = document.getElementById('section-advance-helper');
  const secRet = document.getElementById('section-return-helper');
  const secNoBill = document.getElementById('section-nobill-helper');

  if (secBills) secBills.style.display = type === 'against_bills' ? 'block' : 'none';
  if (secAdv) secAdv.style.display = type === 'advance' ? 'flex' : 'none';
  if (secRet) secRet.style.display = type === 'return' ? 'flex' : 'none';
  if (secNoBill) secNoBill.style.display = type === 'no_bill' ? 'flex' : 'none';

  if (type !== 'against_bills') {
    // Clear bill allocations when in non-bill modes
    document.querySelectorAll('.bill-row-cb').forEach(cb => { cb.checked = false; });
    document.querySelectorAll('.bill-alloc-input').forEach(inp => {
      inp.value = '0.00';
      inp.disabled = true;
    });
    const selectAllCb = document.getElementById('select-all-bills-cb');
    if (selectAllCb) selectAllCb.checked = false;
  } else {
    // In against_bills mode, auto-allocate if amount exists
    autoAllocatePayment();
  }
  updateAllocationSummary();
}

function openPaymentModal() {
  if (!currentLedgerEntity) return;
  const isClient = currentLedgerEntity.type === 'client';
  const partyList = isClient ? appState.clients : appState.vendors;
  const party = partyList.find(p => p.id === currentLedgerEntity.id);
  if (!party) return;

  const modal = document.getElementById('payment-modal');
  document.getElementById('payment-party-id').value = party.id;
  document.getElementById('payment-entity-type').value = currentLedgerEntity.type;
  
  // Set party badge and name
  const badge = document.getElementById('payment-party-badge');
  if (badge) {
    badge.textContent = isClient ? 'Client' : 'Vendor';
    badge.className = `category-pill ${isClient ? 'badge-client' : 'badge-vendor'}`;
  }
  const nameEl = document.getElementById('payment-party-name');
  if (nameEl) nameEl.textContent = party.name;

  // Outstanding balance
  const stats = calculatePartyBalance(currentLedgerEntity.type, party.id);
  const balEl = document.getElementById('payment-party-out-bal');
  if (balEl) {
    balEl.textContent = '₹' + stats.outstanding.toLocaleString('en-IN', { minimumFractionDigits: 2 });
    balEl.className = stats.outstanding > 0 ? 'mp-bal-val text-accent' : 'mp-bal-val text-success';
  }

  // Reset form inputs
  document.getElementById('payment-date').value = new Date().toISOString().split('T')[0];
  document.getElementById('payment-amount').value = '';
  document.getElementById('payment-ref').value = '';
  document.getElementById('payment-notes').value = '';

  // Fetch pending unpaid or partially paid bills for this party
  const invList = isClient ? appState.clientInvoices : appState.vendorInvoices;
  currentPendingBills = invList.filter(inv => {
    const isParty = isClient ? (String(inv.client_id) === String(party.id)) : (String(inv.vendor_id) === String(party.id));
    if (!isParty) return false;
    const grand = parseFloat(inv.grand_total) || 0;
    const paid = parseFloat(inv.paid_amount) || 0;
    return inv.payment_status !== 'paid' && (grand - paid > 0.01);
  });

  // Sort ascending by date (oldest bills first for proper knock-off)
  currentPendingBills.sort((a, b) => new Date(a.invoice_date) - new Date(b.invoice_date));

  // Render pending bills
  renderPendingBillsTable();

  // Set default mode to against_bills
  setPaymentType('against_bills');

  // Open modal
  modal.classList.add('open');
}

function closePaymentModal() {
  document.getElementById('payment-modal').classList.remove('open');
}

function renderPendingBillsTable() {
  const tbody = document.getElementById('pending-bills-tbody');
  if (!tbody) return;

  const selectAllCb = document.getElementById('select-all-bills-cb');
  if (selectAllCb) selectAllCb.checked = false;

  if (currentPendingBills.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted" style="padding: 24px 0;">No pending unpaid bills found for this party. You can record an Advance or No-Bill payment.</td></tr>`;
    return;
  }

  tbody.innerHTML = currentPendingBills.map(inv => {
    const grand = parseFloat(inv.grand_total) || 0;
    const paid = parseFloat(inv.paid_amount) || 0;
    const due = Math.max(0, grand - paid);

    return `
      <tr id="bill-row-${inv.id}">
        <td class="text-center">
          <input type="checkbox" class="bill-row-cb" data-inv-id="${inv.id}" data-due="${due}" onchange="handleBillCheckboxChange('${inv.id}')">
        </td>
        <td><strong>#${inv.invoice_no}</strong></td>
        <td>${inv.invoice_date}</td>
        <td class="text-right">₹${grand.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
        <td class="text-right font-bold text-accent">₹${due.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
        <td class="text-right">
          <input type="number" step="0.01" min="0" max="${due}" class="bill-alloc-input" id="alloc-input-${inv.id}" data-inv-id="${inv.id}" data-due="${due}" value="0.00" disabled oninput="handleAllocInputChange()">
        </td>
      </tr>
    `;
  }).join('');
}

function handleBillCheckboxChange(invId) {
  const cb = document.querySelector(`.bill-row-cb[data-inv-id="${invId}"]`);
  const inp = document.getElementById(`alloc-input-${invId}`);
  if (!cb || !inp) return;

  const due = parseFloat(cb.getAttribute('data-due')) || 0;
  if (cb.checked) {
    inp.disabled = false;
    const entered = parseFloat(document.getElementById('payment-amount').value) || 0;
    let currentAlloc = 0;
    document.querySelectorAll('.bill-alloc-input:not([disabled])').forEach(el => {
      if (el.id !== `alloc-input-${invId}`) {
        currentAlloc += parseFloat(el.value) || 0;
      }
    });
    const remaining = Math.max(0, entered - currentAlloc);
    inp.value = (remaining > 0 ? Math.min(due, remaining) : due).toFixed(2);
  } else {
    inp.value = '0.00';
    inp.disabled = true;
  }

  updateAllocationSummary();
}

function toggleSelectAllBills(checked) {
  const cbs = document.querySelectorAll('.bill-row-cb');
  cbs.forEach(cb => {
    cb.checked = checked;
    const invId = cb.getAttribute('data-inv-id');
    const inp = document.getElementById(`alloc-input-${invId}`);
    if (inp) {
      inp.disabled = !checked;
      if (!checked) inp.value = '0.00';
    }
  });

  if (checked) {
    autoAllocatePayment();
  } else {
    updateAllocationSummary();
  }
}

function handlePaymentAmountChange() {
  if (currentPaymentType === 'against_bills') {
    autoAllocatePayment();
  } else {
    updateAllocationSummary();
  }
}

function autoAllocatePayment() {
  const entered = parseFloat(document.getElementById('payment-amount').value) || 0;
  let remaining = entered;

  const rows = document.querySelectorAll('.bill-row-cb');
  rows.forEach(cb => {
    const invId = cb.getAttribute('data-inv-id');
    const due = parseFloat(cb.getAttribute('data-due')) || 0;
    const inp = document.getElementById(`alloc-input-${invId}`);
    if (!inp) return;

    if (remaining > 0) {
      cb.checked = true;
      inp.disabled = false;
      const alloc = Math.min(due, remaining);
      inp.value = alloc.toFixed(2);
      remaining -= alloc;
    } else {
      cb.checked = false;
      inp.disabled = true;
      inp.value = '0.00';
    }
  });

  updateAllocationSummary();
}

function handleAllocInputChange() {
  updateAllocationSummary();
}

function updateAllocationSummary() {
  const entered = parseFloat(document.getElementById('payment-amount').value) || 0;
  let allocated = 0;

  if (currentPaymentType === 'against_bills') {
    document.querySelectorAll('.bill-alloc-input:not([disabled])').forEach(inp => {
      allocated += parseFloat(inp.value) || 0;
    });
  }

  const unallocated = entered - allocated;

  const enteredEl = document.getElementById('alloc-entered-val');
  const allocEl = document.getElementById('alloc-allocated-val');
  const unallocEl = document.getElementById('alloc-unallocated-val');

  if (enteredEl) enteredEl.textContent = '₹' + entered.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  if (allocEl) allocEl.textContent = '₹' + allocated.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  if (unallocEl) {
    unallocEl.textContent = '₹' + unallocated.toLocaleString('en-IN', { minimumFractionDigits: 2 });
    if (unallocated < -0.01) {
      unallocEl.className = 'alloc-val text-danger';
    } else if (unallocated > 0.01) {
      unallocEl.className = 'alloc-val text-accent';
    } else {
      unallocEl.className = 'alloc-val text-success';
    }
  }
}

async function savePaymentForm(e) {
  e.preventDefault();
  const partyId = document.getElementById('payment-party-id').value;
  const entityType = document.getElementById('payment-entity-type').value;
  const isClient = entityType === 'client';
  const amount = parseFloat(document.getElementById('payment-amount').value) || 0;

  if (amount <= 0) {
    alert('Please enter a valid payment amount greater than zero.');
    return;
  }

  const paymentDate = document.getElementById('payment-date').value || new Date().toISOString().split('T')[0];
  const paymentMode = document.getElementById('payment-mode').value;
  const refNo = document.getElementById('payment-ref').value.trim();
  const notes = document.getElementById('payment-notes').value.trim();

  const allocations = [];
  const updatedInvoicesToSync = [];

  if (currentPaymentType === 'against_bills') {
    // Gather bill allocations
    const activeInps = document.querySelectorAll('.bill-alloc-input:not([disabled])');
    let totalAlloc = 0;

    activeInps.forEach(inp => {
      const invId = inp.getAttribute('data-inv-id');
      const allocAmt = parseFloat(inp.value) || 0;
      if (allocAmt > 0) {
        totalAlloc += allocAmt;
        const invList = isClient ? appState.clientInvoices : appState.vendorInvoices;
        const inv = invList.find(x => String(x.id) === String(invId));
        if (inv) {
          allocations.push({
            invoice_id: inv.id,
            invoice_no: inv.invoice_no,
            allocated_amount: allocAmt
          });

          // Knock off bill
          const currentPaid = parseFloat(inv.paid_amount) || 0;
          const grand = parseFloat(inv.grand_total) || 0;
          const newPaid = Math.min(grand, currentPaid + allocAmt);
          inv.paid_amount = newPaid;
          inv.payment_status = newPaid >= (grand - 0.01) ? 'paid' : (newPaid > 0 ? 'partially_paid' : 'unpaid');
          updatedInvoicesToSync.push(inv);
        }
      }
    });

    if (totalAlloc > amount + 0.01) {
      alert(`The total allocated amount (₹${totalAlloc.toFixed(2)}) cannot exceed the entered payment amount (₹${amount.toFixed(2)}).`);
      return;
    }

    // Persist updated invoices
    if (updatedInvoicesToSync.length > 0) {
      localStorage.setItem(isClient ? KEYS.CLIENT_INVOICES : KEYS.VENDOR_INVOICES, JSON.stringify(isClient ? appState.clientInvoices : appState.vendorInvoices));
      if (isClient) renderClientInvoices();
      else renderVendorInvoices();
    }
  }

  // Create payment transaction
  const paymentData = {
    id: 'pay_' + Date.now(),
    [isClient ? 'client_id' : 'vendor_id']: partyId,
    payment_date: paymentDate,
    amount: amount,
    payment_mode: paymentMode,
    payment_type: currentPaymentType,
    allocations: allocations,
    reference_no: refNo,
    notes: notes,
    created_at: new Date().toISOString()
  };

  if (isClient) {
    appState.clientPayments.unshift(paymentData);
    localStorage.setItem(KEYS.CLIENT_PAYMENTS, JSON.stringify(appState.clientPayments));
  } else {
    appState.vendorPayments.unshift(paymentData);
    localStorage.setItem(KEYS.VENDOR_PAYMENTS, JSON.stringify(appState.vendorPayments));
  }

  closePaymentModal();
  showToast(`Recorded payment of ₹${amount.toLocaleString('en-IN')} (${currentPaymentType.replace('_', ' ')}) successfully!`, 'success');

  // Refresh current ledger & dashboard
  openLedger(entityType, partyId);
  updateMainDashboard();

  // Cloud sync if connected
  if (supabaseClient) {
    try {
      await supabaseClient.from(isClient ? 'client_payments' : 'vendor_payments').insert(paymentData);
      // Also sync updated invoices
      for (const inv of updatedInvoicesToSync) {
        await supabaseClient.from(isClient ? 'client_invoices' : 'vendor_invoices')
          .update({ payment_status: inv.payment_status, paid_amount: inv.paid_amount })
          .eq('id', inv.id);
      }
    } catch (e) {
      console.warn('Payment cloud sync notice:', e.message);
    }
  }
}

// ================= 10. SKEUOMORPHIC PAPER INVOICE BUILDER =================
function openInvoiceBuilder(entityType = 'client', invoiceId = null) {
  currentBuilderEntityType = entityType;
  const isClient = entityType === 'client';

  // Apply master settings to paper header and footer
  applySettingsToUI();

  // Reset or load invoice
  const builderView = document.getElementById('view-invoice-builder');
  const itemsTbody = document.getElementById('builder-items-tbody');
  itemsTbody.innerHTML = '';

  document.getElementById('builder-entity-type').value = entityType;
  document.getElementById('builder-invoice-id').value = invoiceId || '';

  if (invoiceId) {
    // Edit or view existing invoice
    const invList = isClient ? appState.clientInvoices : appState.vendorInvoices;
    const inv = invList.find(x => String(x.id) === String(invoiceId));
    if (inv) {
      const partyId = inv.client_id || inv.vendor_id || '';
      const partyList = isClient ? appState.clients : appState.vendors;
      const partyObj = partyId ? partyList.find(p => String(p.id) === String(partyId)) : null;

      document.getElementById('builder-invoice-no').value = inv.invoice_no || '';
      document.getElementById('builder-invoice-date').value = (inv.invoice_date || '').split('T')[0];
      document.getElementById('builder-order-no').value = inv.order_no || '';
      document.getElementById('builder-order-date').value = (inv.order_date || '').split('T')[0];
      document.getElementById('builder-due-date').value = (inv.due_date || '').split('T')[0];
      document.getElementById('builder-party-id').value = partyId;
      document.getElementById('builder-party-name').value = inv.party_name || (partyObj ? `${partyObj.name}\n${partyObj.billing_address || ''}`.trim() : '');
      document.getElementById('builder-party-mobile').value = inv.party_mobile || (partyObj ? partyObj.mobile : '') || '';
      document.getElementById('builder-party-gst').value = inv.party_gstin || (partyObj ? partyObj.gstin : '') || '';

      const searchInput = document.getElementById('builder-party-search');
      const searchWrap = document.getElementById('party-search-input-wrap');
      if (searchInput) {
        searchInput.value = (inv.party_name || (partyObj ? partyObj.name : '')).split('\n')[0];
        searchInput.placeholder = isClient 
          ? "Search & select client to change party..." 
          : "Search & select vendor to change party...";
        if (searchWrap) searchWrap.classList.toggle('has-value', !!searchInput.value.trim());
      }

      let itemsList = inv.items;
      if (typeof itemsList === 'string') {
        try { itemsList = JSON.parse(itemsList); } catch (e) { itemsList = []; }
      }
      if (Array.isArray(itemsList) && itemsList.length > 0) {
        itemsList.forEach((item, idx) => addInvoiceItemRow(item, idx + 1));
      } else {
        addInvoiceItemRow({}, 1);
      }

      // Update Header Status Badge & Save button text for editing
      const statusBadgeText = document.getElementById('builder-status-text');
      if (statusBadgeText) {
        statusBadgeText.textContent = `${isClient ? 'Client' : 'Vendor'} Invoice #${inv.invoice_no} • Editing`;
      }

      const saveBtn = document.getElementById('builder-save-btn');
      if (saveBtn) {
        saveBtn.innerHTML = `
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
          Update Invoice #${inv.invoice_no}
        `;
      }
    }
  } else {
    // New Invoice: default to Today's local calendar date (dynamic, never hardcoded)
    const today = new Date().toLocaleDateString('en-CA');
    document.getElementById('builder-invoice-date').value = today;
    document.getElementById('builder-order-date').value = today;
    document.getElementById('builder-due-date').value = today;

    // Generate next invoice number
    const invList = isClient ? appState.clientInvoices : appState.vendorInvoices;
    const nextNum = 1001 + invList.length;
    document.getElementById('builder-invoice-no').value = nextNum.toString();
    document.getElementById('builder-order-no').value = '';
    document.getElementById('builder-party-id').value = '';
    document.getElementById('builder-party-name').value = '';
    document.getElementById('builder-party-mobile').value = '';
    document.getElementById('builder-party-gst').value = '';
    
    const searchInput = document.getElementById('builder-party-search');
    const searchWrap = document.getElementById('party-search-input-wrap');
    if (searchInput) {
      searchInput.value = '';
      searchInput.placeholder = isClient 
        ? "Click to select or search client..." 
        : "Click to select or search vendor...";
      if (searchWrap) searchWrap.classList.remove('has-value');
    }

    // Reset Header Status Badge & Save button text for new invoice
    const statusBadgeText = document.getElementById('builder-status-text');
    if (statusBadgeText) {
      statusBadgeText.textContent = `New ${isClient ? 'Client' : 'Vendor'} Invoice`;
    }

    const saveBtn = document.getElementById('builder-save-btn');
    if (saveBtn) {
      saveBtn.innerHTML = `
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
        Save Invoice
      `;
    }

    // Add 4 empty initial tactile rows
    for (let i = 1; i <= 4; i++) {
      addInvoiceItemRow({}, i);
    }
  }

  // Update "New Party" button text
  const addPartyBtn = document.getElementById('builder-add-new-party-btn');
  if (addPartyBtn) {
    addPartyBtn.innerHTML = `
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
      New ${isClient ? 'Client' : 'Vendor'}
    `;
  }

  recalcInvoiceTotals();

  // Show builder subview
  pageViews.forEach(p => p.classList.remove('active'));
  document.getElementById('view-ledger').classList.remove('active');
  document.body.classList.add('builder-mode-active');
  builderView.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeInvoiceBuilder() {
  const dd = document.getElementById('builder-party-dropdown');
  if (dd) dd.classList.remove('open');

  const invIdInput = document.getElementById('builder-invoice-id');
  if (invIdInput) invIdInput.value = '';

  const searchWrap = document.getElementById('party-search-input-wrap');
  if (searchWrap) searchWrap.classList.remove('has-value');

  const saveBtn = document.getElementById('builder-save-btn');
  if (saveBtn) {
    saveBtn.innerHTML = `
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
      Save Invoice
    `;
  }

  document.body.classList.remove('builder-mode-active');
  document.getElementById('view-invoice-builder').classList.remove('active');
  if (currentBuilderEntityType === 'vendor') {
    switchTab('page-vendor-dashboard');
  } else {
    switchTab('page-client-dashboard');
  }
}

// Redirect user to top party selector when clicking locked paper fields
function focusPartySearch(fieldName = 'Party') {
  const searchInput = document.getElementById('builder-party-search');
  const searchWrap = document.getElementById('party-search-input-wrap');
  
  if (searchWrap) {
    searchWrap.classList.add('pulse-highlight');
    setTimeout(() => searchWrap.classList.remove('pulse-highlight'), 1200);
  }
  
  if (searchInput) {
    searchInput.focus();
    searchInput.select();
    showToast(`🔒 ${fieldName} is locked. Please select or search from this top box to autofill.`, 'info');
    searchPartiesForBuilder();
  }
}

// Open Quick Party Modal from Builder
function openNewPartyFromBuilder(initialName = '') {
  const isClient = currentBuilderEntityType === 'client';
  const query = (initialName || document.getElementById('builder-party-search')?.value || '').trim();
  const dropdown = document.getElementById('builder-party-dropdown');
  if (dropdown) dropdown.classList.remove('open');

  if (isClient) {
    openClientModal();
    if (query) {
      const nameInput = document.getElementById('client-name');
      const kwInput = document.getElementById('client-keyword');
      if (nameInput) nameInput.value = query;
      if (kwInput) kwInput.value = query.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
    }
  } else {
    openVendorModal();
    if (query) {
      const nameInput = document.getElementById('vendor-name');
      const kwInput = document.getElementById('vendor-keyword');
      if (nameInput) nameInput.value = query;
      if (kwInput) kwInput.value = query.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
    }
  }
}

// Autocomplete Party Search in Invoice Builder (Shows list immediately on focus/click)
function handlePartySearchInput(input) {
  const searchWrap = document.getElementById('party-search-input-wrap');
  if (searchWrap && input) {
    searchWrap.classList.toggle('has-value', !!input.value.trim());
  }
  searchPartiesForBuilder();
}

function searchPartiesForBuilder() {
  const searchInput = document.getElementById('builder-party-search');
  const searchWrap = document.getElementById('party-search-input-wrap');
  if (searchWrap && searchInput) {
    searchWrap.classList.toggle('has-value', !!searchInput.value.trim());
  }

  const query = (searchInput?.value || '').toLowerCase().trim();
  const dropdown = document.getElementById('builder-party-dropdown');
  if (!dropdown) return;

  const isClient = currentBuilderEntityType === 'client';
  const list = isClient ? appState.clients : appState.vendors;
  const entityLabel = isClient ? 'Client' : 'Vendor';

  // If search query is empty, show all available active parties so user can pick immediately!
  if (!query) {
    const activeList = list.filter(p => !p.is_archived);
    if (activeList.length === 0) {
      dropdown.innerHTML = `
        <div class="dropdown-item text-muted" style="padding:12px 14px;">
          No ${isClient ? 'clients' : 'vendors'} registered yet.
        </div>
        <div class="dropdown-item dropdown-item-action" onclick="openNewPartyFromBuilder()">
          <span style="color:var(--color-ember); font-weight:600;">+ Register New ${entityLabel}...</span>
        </div>
      `;
      dropdown.classList.add('open');
      return;
    }

    dropdown.innerHTML = `
      <div style="padding:7px 14px; font-size:11px; font-weight:600; color:var(--color-fog); border-bottom:1px solid var(--color-cloud); text-transform:uppercase; letter-spacing:0.04em;">
        Select ${entityLabel} (Click to Autofill):
      </div>
    ` + activeList.map(p => `
      <div class="dropdown-item" onclick="selectPartyForBuilder('${p.id}')">
        <div><strong>${p.name}</strong> <span class="d-keyword">(${p.keyword || 'no alias'})</span></div>
        <div class="text-muted" style="font-size:11px; margin-top:2px;">${p.billing_address || 'No address'} | Mob: ${p.mobile || '-'} ${p.gstin ? '| GST: ' + p.gstin : ''}</div>
      </div>
    `).join('') + `
      <div class="dropdown-item dropdown-item-action" onclick="openNewPartyFromBuilder()">
        <span style="color:var(--color-ember); font-weight:600;">+ Register New ${entityLabel}...</span>
      </div>
    `;
    dropdown.classList.add('open');
    return;
  }

  // Filter parties by name, keyword, mobile, or GSTIN
  const matches = list.filter(p => {
    if (p.is_archived) return false;
    return (
      (p.name && p.name.toLowerCase().includes(query)) ||
      (p.keyword && p.keyword.toLowerCase().includes(query)) ||
      (p.mobile && p.mobile.includes(query)) ||
      (p.gstin && p.gstin.toLowerCase().includes(query))
    );
  });

  const escapedQuery = query.replace(/'/g, "\\'");

  if (matches.length === 0) {
    dropdown.innerHTML = `
      <div class="dropdown-item text-muted" style="padding:10px 14px;">
        No ${isClient ? 'clients' : 'vendors'} found for "${query}".
      </div>
      <div class="dropdown-item dropdown-item-action" onclick="openNewPartyFromBuilder('${escapedQuery}')">
        <span style="color:var(--color-ember); font-weight:600;">+ Register "${query}" as New ${entityLabel}</span>
      </div>
    `;
    dropdown.classList.add('open');
    return;
  }

  dropdown.innerHTML = `
    <div style="padding:7px 14px; font-size:11px; font-weight:600; color:var(--color-fog); border-bottom:1px solid var(--color-cloud); text-transform:uppercase; letter-spacing:0.04em;">
      Matching ${entityLabel}s (Click to Autofill):
    </div>
  ` + matches.map(p => `
    <div class="dropdown-item" onclick="selectPartyForBuilder('${p.id}')">
      <div><strong>${p.name}</strong> <span class="d-keyword">(${p.keyword || 'no alias'})</span></div>
      <div class="text-muted" style="font-size:11px; margin-top:2px;">${p.billing_address || 'No address'} | Mob: ${p.mobile || '-'} ${p.gstin ? '| GST: ' + p.gstin : ''}</div>
    </div>
  `).join('') + `
    <div class="dropdown-item dropdown-item-action" onclick="openNewPartyFromBuilder('${escapedQuery}')">
      <span style="color:var(--color-ember); font-weight:600;">+ Register "${query}" as New ${entityLabel}</span>
    </div>
  `;
  dropdown.classList.add('open');
}

function selectPartyForBuilder(partyId) {
  const isClient = currentBuilderEntityType === 'client';
  const party = (isClient ? appState.clients : appState.vendors).find(p => p.id === partyId);
  if (!party) return;

  document.getElementById('builder-party-id').value = party.id;
  document.getElementById('builder-party-name').value = `${party.name}\n${party.billing_address || ''}`.trim();
  document.getElementById('builder-party-mobile').value = party.mobile || '';
  document.getElementById('builder-party-gst').value = party.gstin || '';
  
  const searchInput = document.getElementById('builder-party-search');
  const searchWrap = document.getElementById('party-search-input-wrap');
  if (searchInput) {
    searchInput.value = party.name;
    if (searchWrap) searchWrap.classList.add('has-value');
  }
  
  const dropdown = document.getElementById('builder-party-dropdown');
  if (dropdown) dropdown.classList.remove('open');
  
  showToast(`✓ Autofilled ${isClient ? 'Client' : 'Vendor'}: "${party.name}"`, 'success');
}

function clearBuilderParty() {
  document.getElementById('builder-party-id').value = '';
  document.getElementById('builder-party-name').value = '';
  document.getElementById('builder-party-mobile').value = '';
  document.getElementById('builder-party-gst').value = '';
  
  const searchInput = document.getElementById('builder-party-search');
  const searchWrap = document.getElementById('party-search-input-wrap');
  if (searchInput) {
    searchInput.value = '';
    searchInput.focus();
  }
  if (searchWrap) searchWrap.classList.remove('has-value');
  
  searchPartiesForBuilder();
}

// Close party dropdown when clicking outside
document.addEventListener('click', (e) => {
  const wrap = document.querySelector('.party-autocomplete-wrap');
  if (wrap && !wrap.contains(e.target)) {
    const dropdown = document.getElementById('builder-party-dropdown');
    if (dropdown) dropdown.classList.remove('open');
  }
});

// Auto-expand textarea to fit content height
function autoExpandTextarea(el) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = Math.max(22, el.scrollHeight) + 'px';
}

// Item Rows in Paper Invoice Table
function addInvoiceItemRow(data = {}, rowNum = null) {
  const tbody = document.getElementById('builder-items-tbody');
  const count = tbody.children.length + 1;
  const sr = rowNum || count;

  // Predefined units from settings
  const unitsList = (appState.settings.predefined_units || 'Nos, Pcs, Box, Kg')
    .split(',')
    .map(u => u.trim())
    .filter(Boolean);

  // If item data specifies a unit not present in unitsList, include it so it is not lost
  if (data.unit && !unitsList.includes(data.unit)) {
    unitsList.unshift(data.unit);
  }

  const defaultGSTRate = appState.settings.default_gst_rate || 18;
  const currentUnit = data.unit || unitsList[0] || 'Nos';
  const currentGSTRate = data.gst_rate !== undefined ? data.gst_rate : defaultGSTRate;

  const itemQty = data.qty !== undefined && data.qty !== '' ? Math.max(0, parseFloat(data.qty) || 0) : 0;
  const itemRate = parseFloat(data.rate) || 0;
  const itemAmount = data.amount !== undefined ? parseFloat(data.amount) : (itemQty * itemRate);
  const itemCgst = data.cgst !== undefined ? parseFloat(data.cgst) : ((itemAmount * (currentGSTRate / 2)) / 100);
  const itemSgst = data.sgst !== undefined ? parseFloat(data.sgst) : ((itemAmount * (currentGSTRate / 2)) / 100);
  const itemTotal = data.total !== undefined ? parseFloat(data.total) : (itemAmount + itemCgst + itemSgst);

  const unitOptions = unitsList.map(u => `<option value="${u}" ${u === currentUnit ? 'selected' : ''}>${u}</option>`).join('');

  const tr = document.createElement('tr');
  tr.className = 'item-row';
  tr.innerHTML = `
    <td class="text-center font-bold col-sr row-sr">${sr}</td>
    <td class="col-item-name item-desc-cell">
      <div class="item-name-group">
        <input type="text" class="paper-input row-name" placeholder="Item name..." value="${data.item_name || ''}">
        <textarea rows="1" class="paper-input row-desc" placeholder="Description (optional)..." oninput="autoExpandTextarea(this)">${data.description || ''}</textarea>
      </div>
    </td>
    <td class="col-unit">
      <select class="paper-input row-unit">
        ${unitOptions}
      </select>
    </td>
    <td class="col-qty">
      <input type="number" min="0" step="any" class="paper-input text-center row-qty" placeholder="0" value="${data.qty !== undefined && data.qty !== '' ? Math.max(0, parseFloat(data.qty) || 0) : ''}" oninput="updateRowCalculations(this)" onkeydown="if(event.key==='-'||event.key==='Minus')event.preventDefault();">
    </td>
    <td class="col-rate">
      <input type="number" step="0.01" class="paper-input text-right row-rate" placeholder="0.00" value="${data.rate || ''}" oninput="updateRowCalculations(this)">
    </td>
    <td class="text-right font-bold col-amount row-amount">${itemAmount.toFixed(2)}</td>
    <td class="no-print col-gst-rate">
      <input type="number" step="any" class="paper-input text-center row-gst-rate" value="${currentGSTRate}" oninput="updateRowCalculations(this)">
    </td>
    <td class="text-right col-cgst row-cgst">${itemCgst.toFixed(2)}</td>
    <td class="text-right col-sgst row-sgst">${itemSgst.toFixed(2)}</td>
    <td class="text-right font-bold col-total row-total">${itemTotal.toFixed(2)}</td>
    <td class="no-print act-col col-actions">
      <button type="button" class="btn-remove-row" onclick="removeInvoiceItemRow(this)" title="Remove Row">&times;</button>
    </td>
  `;

  tbody.appendChild(tr);

  const descEl = tr.querySelector('.row-desc');
  if (descEl) {
    const hasDesc = !!(data.description && data.description.trim());
    if (hasDesc) {
      autoExpandTextarea(descEl);
      descEl.classList.remove('desc-empty');
      tr.classList.remove('no-desc-row');
    } else {
      descEl.classList.add('desc-empty');
      tr.classList.add('no-desc-row');
    }

    descEl.addEventListener('input', function() {
      const hasVal = !!(this.value && this.value.trim());
      if (hasVal) {
        this.classList.remove('desc-empty');
        tr.classList.remove('no-desc-row');
      } else {
        this.classList.add('desc-empty');
        tr.classList.add('no-desc-row');
      }
    });
  }
}

// ================= GRID NAVIGATION (ARROW KEYS + ENTER KEY) FOR ALL INVOICE FORMS =================
(function() {
  const HEADER_FIELD_IDS = ['builder-order-no', 'builder-order-date', 'builder-invoice-no', 'builder-invoice-date'];
  const COL_CLASSES = ['row-name', 'row-unit', 'row-qty', 'row-rate', 'row-gst-rate'];

  /** Focus an invoice form field and ensure it stays comfortably scrolled into view. */
  function focusBuilderField(targetEl) {
    if (!targetEl) return;
    targetEl.focus();
    if (typeof targetEl.scrollIntoView === 'function') {
      targetEl.scrollIntoView({ block: 'nearest' });
    }
  }

  /** Advance focus horizontally (left -> right) or wrap to first input of next row below on Enter. */
  function handleEnterNavigation(e, el) {
    if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;

    const builderView = document.getElementById('view-invoice-builder');
    if (!builderView || !builderView.classList.contains('active')) return;

    // 1. Toolbar Search & Due Date fields
    if (el.id === 'builder-party-search') {
      const dd = document.getElementById('builder-party-dropdown');
      if (dd && dd.classList.contains('open')) return;
      e.preventDefault();
      focusBuilderField(document.getElementById('builder-due-date'));
      return;
    }

    if (el.id === 'builder-due-date') {
      e.preventDefault();
      focusBuilderField(document.getElementById('builder-order-no'));
      return;
    }

    // 2. Right-Side Bill Metadata stack -> drops into Row 1 Item Name
    const headerIdx = HEADER_FIELD_IDS.indexOf(el.id);
    if (headerIdx !== -1) {
      e.preventDefault();
      if (headerIdx < HEADER_FIELD_IDS.length - 1) {
        focusBuilderField(document.getElementById(HEADER_FIELD_IDS[headerIdx + 1]));
      } else {
        const tbody = document.getElementById('builder-items-tbody');
        focusBuilderField(tbody && tbody.querySelector('.item-row .row-name'));
      }
      return;
    }

    // 3. Items Table body (Left -> Right across columns, wrapping to Row Below at GST %)
    const tbody = document.getElementById('builder-items-tbody');
    if (!tbody || !tbody.contains(el)) return;

    const tag = el.tagName.toUpperCase();
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') return;

    const currentRow = el.closest('.item-row');
    if (!currentRow) return;

    if (el.classList.contains('row-name') || el.classList.contains('row-desc')) {
      e.preventDefault();
      focusBuilderField(currentRow.querySelector('.row-unit'));
      return;
    }

    let currentColIdx = -1;
    for (let i = 1; i < COL_CLASSES.length; i++) {
      if (el.classList.contains(COL_CLASSES[i])) {
        currentColIdx = i;
        break;
      }
    }
    if (currentColIdx === -1) return;

    e.preventDefault();
    if (currentColIdx < COL_CLASSES.length - 1) {
      focusBuilderField(currentRow.querySelector('.' + COL_CLASSES[currentColIdx + 1]));
      return;
    }

    // Rightmost input (.row-gst-rate): move to .row-name of the row below (or append a new row)
    const rows = Array.from(tbody.querySelectorAll('.item-row'));
    const currentRowIdx = rows.indexOf(currentRow);
    if (currentRowIdx !== -1 && currentRowIdx < rows.length - 1) {
      focusBuilderField(rows[currentRowIdx + 1].querySelector('.row-name'));
    } else if (typeof addInvoiceItemRow === 'function') {
      addInvoiceItemRow({}, rows.length + 1);
      const updatedRows = tbody.querySelectorAll('.item-row');
      const newRow = updatedRows[updatedRows.length - 1];
      focusBuilderField(newRow && newRow.querySelector('.row-name'));
    }
  }

  document.addEventListener('keydown', function(e) {
    const el = e.target;
    if (!el) return;

    const key = e.key;
    const isArrowKey = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key);
    const isEnterKey = key === 'Enter';
    if (!isArrowKey && !isEnterKey) return;

    // Do NOT intercept if the Hindi IME suggestion popup is currently open
    const imePopup = document.querySelector('.hindi-ime-suggestions.open');
    if (imePopup) return;

    if (isEnterKey) {
      handleEnterNavigation(e, el);
      return;
    }

    // 1. Navigation for Header Metadata fields (Order No, Order Date, Invoice No, Date)
    const headerIdx = HEADER_FIELD_IDS.indexOf(el.id);
    if (headerIdx !== -1) {
      if (key === 'ArrowDown') {
        e.preventDefault();
        if (headerIdx < HEADER_FIELD_IDS.length - 1) {
          focusBuilderField(document.getElementById(HEADER_FIELD_IDS[headerIdx + 1]));
        } else {
          // Down from builder-invoice-date goes into first row Item Name
          const tbody = document.getElementById('builder-items-tbody');
          focusBuilderField(tbody && tbody.querySelector('.item-row .row-name'));
        }
      } else if (key === 'ArrowUp') {
        e.preventDefault();
        if (headerIdx > 0) {
          focusBuilderField(document.getElementById(HEADER_FIELD_IDS[headerIdx - 1]));
        }
      }
      return;
    }

    // 2. Navigation for Items Table body
    const tbody = document.getElementById('builder-items-tbody');
    if (!tbody || !tbody.contains(el)) return;

    const tag = el.tagName.toUpperCase();
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') return;

    const currentRow = el.closest('.item-row');
    if (!currentRow) return;

    const rows = Array.from(tbody.querySelectorAll('.item-row'));
    const currentRowIdx = rows.indexOf(currentRow);
    if (currentRowIdx === -1) return;

    const isName = el.classList.contains('row-name');
    const isDesc = el.classList.contains('row-desc');

    // Case A: Focused on Item Name (.row-name)
    if (isName) {
      if (key === 'ArrowDown') {
        e.preventDefault();
        focusBuilderField(currentRow.querySelector('.row-desc'));
      } else if (key === 'ArrowUp') {
        e.preventDefault();
        if (currentRowIdx === 0) {
          focusBuilderField(document.getElementById('builder-invoice-date'));
        } else {
          focusBuilderField(rows[currentRowIdx - 1].querySelector('.row-desc'));
        }
      } else if (key === 'ArrowRight') {
        e.preventDefault();
        focusBuilderField(currentRow.querySelector('.row-unit'));
      } else if (key === 'ArrowLeft') {
        e.preventDefault();
      }
      return;
    }

    // Case B: Focused on Description (.row-desc)
    if (isDesc) {
      if (key === 'ArrowDown') {
        e.preventDefault();
        if (currentRowIdx < rows.length - 1) {
          focusBuilderField(rows[currentRowIdx + 1].querySelector('.row-name'));
        }
      } else if (key === 'ArrowUp') {
        e.preventDefault();
        focusBuilderField(currentRow.querySelector('.row-name'));
      } else if (key === 'ArrowRight') {
        e.preventDefault();
        focusBuilderField(currentRow.querySelector('.row-unit'));
      } else if (key === 'ArrowLeft') {
        e.preventDefault();
      }
      return;
    }

    // Case C: Focused on Columns 1 to 4 (.row-unit, .row-qty, .row-rate, .row-gst-rate)
    let currentColIdx = -1;
    for (let i = 1; i < COL_CLASSES.length; i++) {
      if (el.classList.contains(COL_CLASSES[i])) {
        currentColIdx = i;
        break;
      }
    }
    if (currentColIdx === -1) return;

    if (key === 'ArrowUp') {
      e.preventDefault();
      if (currentRowIdx === 0) {
        focusBuilderField(document.getElementById('builder-invoice-date'));
      } else {
        focusBuilderField(rows[currentRowIdx - 1].querySelector('.' + COL_CLASSES[currentColIdx]));
      }
    } else if (key === 'ArrowDown') {
      e.preventDefault();
      if (currentRowIdx < rows.length - 1) {
        focusBuilderField(rows[currentRowIdx + 1].querySelector('.' + COL_CLASSES[currentColIdx]));
      }
    } else if (key === 'ArrowLeft') {
      e.preventDefault();
      focusBuilderField(currentRow.querySelector('.' + COL_CLASSES[currentColIdx - 1]));
    } else if (key === 'ArrowRight') {
      e.preventDefault();
      if (currentColIdx < COL_CLASSES.length - 1) {
        focusBuilderField(currentRow.querySelector('.' + COL_CLASSES[currentColIdx + 1]));
      }
    }
  });
})();

function removeInvoiceItemRow(btn) {
  const row = btn.closest('tr');
  const tbody = document.getElementById('builder-items-tbody');
  if (tbody.children.length <= 1) {
    alert('Invoice must have at least one item row.');
    return;
  }
  row.remove();

  // Re-number rows
  const rows = tbody.querySelectorAll('.item-row');
  rows.forEach((r, idx) => {
    r.querySelector('.row-sr').textContent = idx + 1;
  });

  recalcInvoiceTotals();
}

function updateRowCalculations(input) {
  const row = input.closest('tr');
  const qtyEl = row.querySelector('.row-qty');
  if (parseFloat(qtyEl.value) < 0) {
    qtyEl.value = '0';
  }
  const qty = Math.max(0, parseFloat(qtyEl.value) || 0);
  const rate = parseFloat(row.querySelector('.row-rate').value) || 0;
  const gstRate = parseFloat(row.querySelector('.row-gst-rate').value) || 0;

  const amount = qty * rate;
  const cgstRate = gstRate / 2;
  const sgstRate = gstRate / 2;
  const cgstAmount = (amount * cgstRate) / 100;
  const sgstAmount = (amount * sgstRate) / 100;
  const totalValue = amount + cgstAmount + sgstAmount;

  row.querySelector('.row-amount').textContent = amount.toFixed(2);
  row.querySelector('.row-cgst').textContent = cgstAmount.toFixed(2);
  row.querySelector('.row-sgst').textContent = sgstAmount.toFixed(2);
  row.querySelector('.row-total').textContent = totalValue.toFixed(2);

  recalcInvoiceTotals();
}

function recalcInvoiceTotals() {
  const rows = document.querySelectorAll('#builder-items-tbody .item-row');
  let totQty = 0;
  let totAmount = 0;
  let totCGST = 0;
  let totSGST = 0;
  let totGrand = 0;

  rows.forEach(r => {
    const qty = Math.max(0, parseFloat(r.querySelector('.row-qty').value) || 0);
    const amount = parseFloat(r.querySelector('.row-amount').textContent) || 0;
    const cgst = parseFloat(r.querySelector('.row-cgst').textContent) || 0;
    const sgst = parseFloat(r.querySelector('.row-sgst').textContent) || 0;
    const total = parseFloat(r.querySelector('.row-total').textContent) || 0;

    totQty += qty;
    totAmount += amount;
    totCGST += cgst;
    totSGST += sgst;
    totGrand += total;
  });

  // Round grand total to nearest rupee
  const roundedGrand = Math.round(totGrand);

  document.getElementById('calc-tot-qty').textContent = totQty;
  document.getElementById('calc-tot-amount').textContent = '₹' + totAmount.toFixed(2);
  document.getElementById('calc-tot-cgst').textContent = '₹' + totCGST.toFixed(2);
  document.getElementById('calc-tot-sgst').textContent = '₹' + totSGST.toFixed(2);
  document.getElementById('calc-tot-grand').textContent = '₹' + roundedGrand.toFixed(2);

  // Footer summary
  document.getElementById('paper-tax-cgst').textContent = '₹' + totCGST.toFixed(2);
  document.getElementById('paper-tax-sgst').textContent = '₹' + totSGST.toFixed(2);
  document.getElementById('paper-tax-grand').textContent = '₹' + roundedGrand.toLocaleString('en-IN', { minimumFractionDigits: 2 });

  // Amount in words
  document.getElementById('paper-amount-words').textContent = numberToWordsIndian(roundedGrand);
}

// Save Current Invoice
async function saveCurrentInvoice() {
  const isClient = currentBuilderEntityType === 'client';
  const partyName = document.getElementById('builder-party-name').value.trim();
  const partyId = document.getElementById('builder-party-id').value.trim();
  const invoiceNo = document.getElementById('builder-invoice-no').value.trim();
  const rawInvoiceDate = document.getElementById('builder-invoice-date').value;
  const todayDate = new Date().toLocaleDateString('en-CA');
  // If user intentionally cleared the date, fallback gracefully to today for DB/sorting integrity
  const invoiceDate = rawInvoiceDate || todayDate;

  if (!partyName || !partyId) {
    alert(`Please select a ${isClient ? 'Client' : 'Vendor'} from the top search box.`);
    focusPartySearch(isClient ? 'Client' : 'Vendor');
    return;
  }

  if (!invoiceNo) {
    alert('Please enter an Invoice Number.');
    document.getElementById('builder-invoice-no').focus();
    return;
  }

  // Duplicate invoice number check (case-insensitive)
  const existingId = document.getElementById('builder-invoice-id').value;
  const listToCheck = isClient ? appState.clientInvoices : appState.vendorInvoices;
  const isDuplicate = listToCheck.some(inv => {
    // If editing existing invoice, ignore itself
    if (existingId && String(inv.id) === String(existingId)) return false;
    return inv.invoice_no && inv.invoice_no.trim().toLowerCase() === invoiceNo.toLowerCase();
  });

  if (isDuplicate) {
    alert(`⚠️ Invoice #${invoiceNo} already exists in ${isClient ? 'Client' : 'Vendor'} records!\nPlease enter a unique invoice number.`);
    document.getElementById('builder-invoice-no').focus();
    document.getElementById('builder-invoice-no').select();
    return;
  }

  // Collect item rows
  const itemRows = document.querySelectorAll('#builder-items-tbody .item-row');
  const items = [];
  let totalQty = 0;
  let taxableAmount = 0;
  let cgstAmount = 0;
  let sgstAmount = 0;

  itemRows.forEach(r => {
    const name = r.querySelector('.row-name').value.trim();
    const desc = r.querySelector('.row-desc') ? r.querySelector('.row-desc').value.trim() : '';
    const qty = Math.max(0, parseFloat(r.querySelector('.row-qty').value) || 0);
    const rate = parseFloat(r.querySelector('.row-rate').value) || 0;
    const unit = r.querySelector('.row-unit').value;
    const gstRate = parseFloat(r.querySelector('.row-gst-rate').value) || 0;

    if (name || desc || qty > 0) {
      const amount = qty * rate;
      const cgst = (amount * (gstRate / 2)) / 100;
      const sgst = (amount * (gstRate / 2)) / 100;
      const total = amount + cgst + sgst;

      totalQty += qty;
      taxableAmount += amount;
      cgstAmount += cgst;
      sgstAmount += sgst;

      items.push({
        item_name: name || (desc ? desc : 'General Item'),
        description: desc,
        unit,
        qty,
        rate,
        amount,
        gst_rate: gstRate,
        cgst,
        sgst,
        total
      });
    }
  });

  if (items.length === 0) {
    alert('Please enter at least one item with a name or quantity.');
    return;
  }

  const grandTotal = Math.round(taxableAmount + cgstAmount + sgstAmount);
  const invoiceId = existingId || (isClient ? 'cinv_' : 'vinv_') + Date.now();

  // Look up existing invoice record if editing to preserve payments & creation date
  const existingInv = existingId ? listToCheck.find(x => String(x.id) === String(existingId)) : null;

  let paymentStatus = 'unpaid';
  let paidAmount = 0;
  let createdAt = new Date().toISOString();

  if (existingInv) {
    // Preserve existing payment records and original creation date
    paidAmount = parseFloat(existingInv.paid_amount) || 0;
    createdAt = existingInv.created_at || createdAt;

    // Recalculate status based on new grand total vs existing paid amount
    if (paidAmount >= grandTotal && grandTotal > 0) {
      paymentStatus = 'paid';
    } else if (paidAmount > 0 && paidAmount < grandTotal) {
      paymentStatus = 'partially_paid';
    } else if (existingInv.payment_status) {
      paymentStatus = existingInv.payment_status;
    }
  }

  const invoiceData = {
    id: invoiceId,
    invoice_no: invoiceNo,
    invoice_date: invoiceDate,
    order_no: document.getElementById('builder-order-no').value.trim(),
    order_date: document.getElementById('builder-order-date').value || null,
    due_date: document.getElementById('builder-due-date').value || null,
    [isClient ? 'client_id' : 'vendor_id']: document.getElementById('builder-party-id').value || null,
    party_name: partyName,
    party_mobile: document.getElementById('builder-party-mobile').value.trim(),
    party_gstin: document.getElementById('builder-party-gst').value.trim(),
    items: items,
    total_qty: totalQty,
    taxable_amount: taxableAmount,
    cgst_amount: cgstAmount,
    sgst_amount: sgstAmount,
    grand_total: grandTotal,
    amount_in_words: numberToWordsIndian(grandTotal),
    payment_status: paymentStatus,
    paid_amount: paidAmount,
    created_at: createdAt
  };

  if (isClient) {
    if (existingId) {
      appState.clientInvoices = appState.clientInvoices.map(x => String(x.id) === String(existingId) ? { ...x, ...invoiceData } : x);
    } else {
      appState.clientInvoices.unshift(invoiceData);
    }
    localStorage.setItem(KEYS.CLIENT_INVOICES, JSON.stringify(appState.clientInvoices));
    renderClientInvoices();
  } else {
    if (existingId) {
      appState.vendorInvoices = appState.vendorInvoices.map(x => String(x.id) === String(existingId) ? { ...x, ...invoiceData } : x);
    } else {
      appState.vendorInvoices.unshift(invoiceData);
    }
    localStorage.setItem(KEYS.VENDOR_INVOICES, JSON.stringify(appState.vendorInvoices));
    renderVendorInvoices();
  }

  const actionVerb = existingId ? 'updated' : 'saved';
  showToast(`✓ Invoice #${invoiceNo} ${actionVerb} successfully!`, 'success');
  closeInvoiceBuilder();
  updateMainDashboard();

  // Supabase Sync
  if (supabaseClient) {
    try {
      await supabaseClient.from(isClient ? 'client_invoices' : 'vendor_invoices').upsert(invoiceData, { onConflict: 'id' });
    } catch (err) {
      console.warn('Invoice cloud sync notice:', err.message);
    }
  }
}

// Clean print preparation to remove browser headers/footers and extra placeholder info
let originalDocumentTitle = document.title;
let savedPrintPlaceholders = [];
let isInvoicePreparedForPrint = false;

/** Escape HTML special characters for static print projection. */
function escapePrintHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Format YYYY-MM-DD date string to DD/MM/YYYY for static print display. */
function formatPrintDate(val) {
  const s = (val || '').trim();
  if (!s) return '';
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return s;
}

/** Extract current invoice header, party/bill meta, item rows, and footer data from live DOM. */
function extractPrintableInvoiceData() {
  const imgHeaderEl = document.getElementById('paper-image-header');
  const isImageHeader = !!(imgHeaderEl && imgHeaderEl.style.display !== 'none');
  const headerImgSrc = (document.getElementById('paper-header-img') && document.getElementById('paper-header-img').getAttribute('src')) || '';

  const getTxt = (id) => (document.getElementById(id)?.textContent || '').trim();
  const getVal = (id) => (document.getElementById(id)?.value || '').trim();

  const rowEls = Array.from(document.querySelectorAll('#builder-items-tbody .item-row'));
  const items = rowEls.map((tr, idx) => {
    const sr = (tr.querySelector('.row-sr')?.textContent || String(idx + 1)).trim();
    const name = tr.querySelector('.row-name')?.value || '';
    const desc = tr.querySelector('.row-desc')?.value?.trim() || '';
    const unit = tr.querySelector('.row-unit')?.value || '';
    const qtyRaw = tr.querySelector('.row-qty')?.value ?? '';
    const qtyNum = Math.max(0, parseFloat(qtyRaw) || 0);
    const rateRaw = tr.querySelector('.row-rate')?.value ?? '';
    const amountText = (tr.querySelector('.row-amount')?.textContent || '0.00').trim();
    const cgstText = (tr.querySelector('.row-cgst')?.textContent || '0.00').trim();
    const sgstText = (tr.querySelector('.row-sgst')?.textContent || '0.00').trim();
    const totalText = (tr.querySelector('.row-total')?.textContent || '0.00').trim();

    return {
      sr,
      name,
      desc,
      unit,
      qtyDisplay: qtyRaw !== '' ? String(qtyRaw) : '',
      qtyNum,
      rateDisplay: rateRaw !== '' ? String(rateRaw) : '',
      amountNum: parseFloat(amountText) || 0,
      amountDisplay: amountText,
      cgstNum: parseFloat(cgstText) || 0,
      cgstDisplay: cgstText,
      sgstNum: parseFloat(sgstText) || 0,
      sgstDisplay: sgstText,
      totalNum: parseFloat(totalText) || 0,
      totalDisplay: totalText
    };
  });

  return {
    isImageHeader,
    headerImgSrc,
    tagline: getTxt('paper-tagline'),
    gstin: getTxt('paper-gstin'),
    companyName: (typeof appState !== 'undefined' && appState.settings && appState.settings.company_name) || getTxt('paper-company-name'),
    address: getTxt('paper-address'),
    mobile: getTxt('paper-mobile'),
    partyName: getVal('builder-party-name'),
    partyMobile: getVal('builder-party-mobile'),
    partyGst: getVal('builder-party-gst'),
    orderNo: getVal('builder-order-no'),
    orderDate: formatPrintDate(getVal('builder-order-date')),
    invoiceNo: getVal('builder-invoice-no'),
    invoiceDate: formatPrintDate(getVal('builder-invoice-date')),
    items,
    totQty: getTxt('calc-tot-qty'),
    totAmount: getTxt('calc-tot-amount'),
    totCgst: getTxt('calc-tot-cgst'),
    totSgst: getTxt('calc-tot-sgst'),
    totGrand: getTxt('calc-tot-grand'),
    amountWords: getTxt('paper-amount-words'),
    bankName: getTxt('paper-bank-name'),
    accountNo: getTxt('paper-account-no'),
    ifsc: getTxt('paper-ifsc'),
    taxCgst: getTxt('paper-tax-cgst'),
    taxSgst: getTxt('paper-tax-sgst'),
    taxGrand: getTxt('paper-tax-grand'),
    signCompany: getTxt('paper-sign-company')
  };
}

function buildPrintFrontHeaderHtml(data) {
  if (data.isImageHeader) {
    return `
      <header class="invoice-header">
        <div id="print-paper-image-header">
          <img src="${escapePrintHtml(data.headerImgSrc)}" alt="Company Header Banner" style="max-width:100%;max-height:140px;object-fit:contain;margin:0 auto;display:block;">
        </div>
      </header>
    `;
  }
  return `
    <header class="invoice-header">
      <div class="header-top-meta">
        <div class="tagline-badge">${escapePrintHtml(data.tagline)}</div>
        <div class="gstin-badge">GST : <span>${escapePrintHtml(data.gstin)}</span></div>
      </div>
      <h1 class="company-brand-title">${escapePrintHtml(data.companyName)}</h1>
      <p class="company-sub-line">
        <span>${escapePrintHtml(data.address)}</span>, मोबा. <span>${escapePrintHtml(data.mobile)}</span>
      </p>
      <div class="header-divider-line"></div>
    </header>
  `;
}

function buildPrintMetaCardHtml(data) {
  return `
    <div class="invoice-meta-card">
      <div class="meta-side party-side">
        <div class="meta-field-row">
          <span class="meta-field-label">Party :</span>
          <span class="print-meta-val">${escapePrintHtml(data.partyName)}</span>
        </div>
        <div class="meta-field-row">
          <span class="meta-field-label">Mobile No. :</span>
          <span class="print-meta-val">${escapePrintHtml(data.partyMobile)}</span>
        </div>
        <div class="meta-field-row">
          <span class="meta-field-label">GST :</span>
          <span class="print-meta-val">${escapePrintHtml(data.partyGst)}</span>
        </div>
      </div>
      <div class="meta-spine-divider"></div>
      <div class="meta-side bill-side">
        <div class="meta-field-row">
          <span class="meta-field-label">Order No. :</span>
          <span class="print-meta-val">${escapePrintHtml(data.orderNo)}</span>
        </div>
        <div class="meta-field-row">
          <span class="meta-field-label">Date :</span>
          <span class="print-meta-val">${escapePrintHtml(data.orderDate)}</span>
        </div>
        <div class="meta-field-row">
          <span class="meta-field-label">Invoice No. :</span>
          <span class="print-meta-val bold-text">${escapePrintHtml(data.invoiceNo)}</span>
        </div>
        <div class="meta-field-row">
          <span class="meta-field-label">Date :</span>
          <span class="print-meta-val bold-text">${escapePrintHtml(data.invoiceDate)}</span>
        </div>
      </div>
    </div>
  `;
}

function buildPrintContinuationHeaderHtml(data) {
  const firstPartyLine = (data.partyName || '').split('\n')[0].trim();
  return `
    <div class="continuation-page-header">
      <div class="cont-left">
        <span class="cont-brand">${escapePrintHtml(data.companyName)}</span>
        <span class="cont-badge">Continuation</span>
        ${firstPartyLine ? `<span class="cont-sep">|</span><span>Party: <strong>${escapePrintHtml(firstPartyLine)}</strong></span>` : ''}
      </div>
      <div class="cont-right">
        <span>Invoice No. : <strong>${escapePrintHtml(data.invoiceNo || '-')}</strong></span>
        ${data.invoiceDate ? `<span class="cont-sep">|</span><span>Date : <strong>${escapePrintHtml(data.invoiceDate)}</strong></span>` : ''}
      </div>
    </div>
  `;
}

function buildPrintTableTheadHtml() {
  return `
    <thead>
      <tr>
        <th class="col-sr">SR.</th>
        <th class="col-item-name">ITEM NAME</th>
        <th class="col-unit">UNIT</th>
        <th class="col-qty">QTY.</th>
        <th class="col-rate">RATE</th>
        <th class="col-amount">AMOUNT</th>
        <th class="col-cgst">CGST<br>AMOUNT</th>
        <th class="col-sgst">SGST<br>AMOUNT</th>
        <th class="col-total">TOTAL/TAXABLE<br>VALUE</th>
      </tr>
    </thead>
  `;
}

function buildPrintItemRowHtml(item) {
  const descHtml = item.desc ? `<span class="print-row-desc">${escapePrintHtml(item.desc)}</span>` : '';
  return `
    <tr class="item-row ${item.desc ? '' : 'no-desc-row'}">
      <td class="text-center font-bold col-sr">${escapePrintHtml(item.sr)}</td>
      <td class="col-item-name item-desc-cell">
        <div class="item-name-group">
          <span class="print-row-name">${escapePrintHtml(item.name)}</span>
          ${descHtml}
        </div>
      </td>
      <td class="text-center col-unit">${escapePrintHtml(item.unit)}</td>
      <td class="text-center col-qty">${escapePrintHtml(item.qtyDisplay)}</td>
      <td class="text-right col-rate">${escapePrintHtml(item.rateDisplay)}</td>
      <td class="text-right font-bold col-amount">${escapePrintHtml(item.amountDisplay)}</td>
      <td class="text-right col-cgst">${escapePrintHtml(item.cgstDisplay)}</td>
      <td class="text-right col-sgst">${escapePrintHtml(item.sgstDisplay)}</td>
      <td class="text-right font-bold col-total">${escapePrintHtml(item.totalDisplay)}</td>
    </tr>
  `;
}

function buildPrintCarryRowHtml(kind, totals) {
  const isBf = kind === 'bf';
  const rowClass = isBf ? 'bf-summary-row' : 'cf-summary-row';
  const label = isBf ? 'Brought Forward (B/F)' : 'Carried Forward (C/F)';
  return `
    <tr class="${rowClass}">
      <td colspan="3" class="text-right">${label}</td>
      <td class="text-center font-bold col-qty">${totals.qty}</td>
      <td class="col-rate"></td>
      <td class="text-right font-bold col-amount">₹${totals.amount.toFixed(2)}</td>
      <td class="text-right font-bold col-cgst">₹${totals.cgst.toFixed(2)}</td>
      <td class="text-right font-bold col-sgst">₹${totals.sgst.toFixed(2)}</td>
      <td class="text-right font-bold col-total">₹${totals.total.toFixed(2)}</td>
    </tr>
  `;
}

function buildPrintFinalTotalTfootHtml(data) {
  return `
    <tfoot>
      <tr class="totals-summary-row">
        <td colspan="3" class="text-right"><strong>Total</strong></td>
        <td class="text-center font-bold col-qty">${escapePrintHtml(data.totQty)}</td>
        <td class="col-rate"></td>
        <td class="text-right font-bold col-amount">${escapePrintHtml(data.totAmount)}</td>
        <td class="text-right font-bold col-cgst">${escapePrintHtml(data.totCgst)}</td>
        <td class="text-right font-bold col-sgst">${escapePrintHtml(data.totSgst)}</td>
        <td class="text-right font-bold col-total">${escapePrintHtml(data.totGrand)}</td>
      </tr>
    </tfoot>
  `;
}

function buildPrintFooterGridHtml(data) {
  return `
    <div class="invoice-footer-grid">
      <div class="footer-left-card">
        <div class="words-line">
          <span class="words-label">Amount in words :</span> INR <span>${escapePrintHtml(data.amountWords)}</span>
        </div>
        <div class="words-bank-divider"></div>
        <div class="bank-details-box">
          <div class="bank-box-title">Company's Bank Details</div>
          <div class="bank-rows">
            <div class="b-row"><span class="b-lbl">Bank Name</span><span class="b-val">: <strong>${escapePrintHtml(data.bankName)}</strong></span></div>
            <div class="b-row"><span class="b-lbl">A/c No.</span><span class="b-val">: <strong>${escapePrintHtml(data.accountNo)}</strong></span></div>
            <div class="b-row"><span class="b-lbl">Branch & IFS Code</span><span class="b-val">: <strong>${escapePrintHtml(data.ifsc)}</strong></span></div>
          </div>
        </div>
      </div>

      <div class="footer-right-card">
        <div class="tax-breakdown-panel">
          <div class="tax-line-item">
            <span class="tax-label">+ Cgst</span>
            <span class="tax-value">${escapePrintHtml(data.taxCgst)}</span>
          </div>
          <div class="tax-line-item">
            <span class="tax-label">+ Sgst</span>
            <span class="tax-value">${escapePrintHtml(data.taxSgst)}</span>
          </div>
        </div>

        <div class="grand-total-banner">
          <span class="grand-total-label">Grand Total</span>
          <span class="grand-total-amount">${escapePrintHtml(data.taxGrand)}</span>
        </div>

        <div class="signatory-panel">
          <span class="company-sign-title">for <span>${escapePrintHtml(data.signCompany)}</span></span>
          <div class="signature-space"></div>
          <span class="signatory-title">Authorised Signatory</span>
        </div>
      </div>
    </div>
  `;
}

/** Measure exact outer height (height + vertical margins) in pixels. */
function measureOuterHeightPx(el) {
  if (!el) return 0;
  const rect = el.getBoundingClientRect();
  const cs = window.getComputedStyle(el);
  return rect.height + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
}

/**
 * Pure pagination slicer: returns { isMultiPage: false, pages: [] } if invoice fits on 1 sheet,
 * or { isMultiPage: true, pages: [{ startIdx, endIdx, isFirst, isLast }, ...] }.
 */
function paginateInvoiceRows(metrics) {
  const {
    sheetHeightPx,
    firstPadVPx,
    contPadVPx,
    safetyBufferPx,
    headerH,
    metaH,
    contHeaderH,
    theadH,
    bfRowH,
    cfRowH,
    totalRowH,
    footerGridH,
    pageNumH,
    rowHeights
  } = metrics;

  const totalRows = rowHeights.length;
  const totalRowsH = rowHeights.reduce((a, b) => a + b, 0);

  // Check if everything fits comfortably within 1 single A4 page (keeps single-page print 100% untouched)
  const singlePageBudget = sheetHeightPx - firstPadVPx - safetyBufferPx;
  const singlePageContentH = headerH + metaH + theadH + totalRowsH + totalRowH + footerGridH;
  if (singlePageContentH <= singlePageBudget || totalRows === 0) {
    return { isMultiPage: false, pages: [] };
  }

  const page1MidBudget = Math.max(40, sheetHeightPx - firstPadVPx - safetyBufferPx - pageNumH - headerH - metaH - theadH - cfRowH);
  const contMidBudget = Math.max(40, sheetHeightPx - contPadVPx - safetyBufferPx - pageNumH - contHeaderH - theadH - bfRowH - cfRowH);
  const contLastBudget = Math.max(40, sheetHeightPx - contPadVPx - safetyBufferPx - pageNumH - contHeaderH - theadH - bfRowH - totalRowH - footerGridH);

  const pages = [];

  // Pack Page 1
  let cursor = 0;
  let used = 0;
  while (cursor < totalRows) {
    const h = rowHeights[cursor];
    if (cursor > 0 && used + h > page1MidBudget) break;
    used += h;
    cursor++;
  }
  // Reserve at least 1 row for Page 2 when footer overflow forced multi-page split
  if (cursor >= totalRows && totalRows > 1) {
    cursor = totalRows - 1;
  }
  pages.push({ startIdx: 0, endIdx: cursor, isFirst: true, isLast: false });

  // Pack Page 2..N
  while (cursor < totalRows) {
    let remainingH = 0;
    for (let i = cursor; i < totalRows; i++) remainingH += rowHeights[i];

    if (remainingH <= contLastBudget) {
      pages.push({ startIdx: cursor, endIdx: totalRows, isFirst: false, isLast: true });
      cursor = totalRows;
      break;
    }

    // Intermediate continuation page
    let count = 0;
    let pageUsed = 0;
    while (cursor + count < totalRows) {
      const h = rowHeights[cursor + count];
      if (count > 0 && pageUsed + h > contMidBudget) break;
      pageUsed += h;
      count++;
    }

    // Keep at least 1 item row for the last page so the final Total + Footer block is never orphaned
    if (cursor + count >= totalRows && count > 1) {
      count--;
    }

    const nextCursor = cursor + count;
    const isNowEmptyTail = nextCursor >= totalRows;
    pages.push({ startIdx: cursor, endIdx: nextCursor, isFirst: false, isLast: isNowEmptyTail });
    cursor = nextCursor;
  }

  return { isMultiPage: pages.length > 1, pages };
}

/** Measure at exact 210mm A4 print geometry and render discrete sheets only if >1 page. */
function prepareMultiPagePrintIfNeeded() {
  const container = document.getElementById('print-pages-container');
  if (!container) return;

  const data = extractPrintableInvoiceData();
  if (!data.items || data.items.length === 0) return;

  const sandbox = document.createElement('div');
  sandbox.className = 'print-measure-sandbox';

  const zeroCarry = { qty: 0, amount: 0, cgst: 0, sgst: 0, total: 0 };
  sandbox.innerHTML = `
    <div id="m-probe-sheet" style="height:295mm;width:10px;"></div>
    <div id="m-probe-pad-first" style="height:10mm;width:10px;"></div>
    <div id="m-probe-pad-cont" style="height:16mm;width:10px;"></div>
    <div id="m-probe-safety" style="height:5mm;width:10px;"></div>
    <div class="print-page-sheet print-page-sheet--first">
      <div id="m-header">${buildPrintFrontHeaderHtml(data)}</div>
      <div id="m-meta">${buildPrintMetaCardHtml(data)}</div>
      <div id="m-cont-header">${buildPrintContinuationHeaderHtml(data)}</div>
      <table class="items-table">
        ${buildPrintTableTheadHtml()}
        <tbody id="m-tbody">
          ${buildPrintCarryRowHtml('bf', zeroCarry)}
          ${data.items.map(buildPrintItemRowHtml).join('')}
        </tbody>
        ${buildPrintFinalTotalTfootHtml(data)}
      </table>
      <table class="items-table" style="border-top:none;">
        <tbody id="m-cf-tbody">
          ${buildPrintCarryRowHtml('cf', zeroCarry)}
        </tbody>
      </table>
      <div id="m-footer-wrap">${buildPrintFooterGridHtml(data)}</div>
      <div id="m-page-num" class="print-page-number">Page 1 of 3</div>
    </div>
  `;

  document.body.appendChild(sandbox);

  try {
    const sheetHeightPx = sandbox.querySelector('#m-probe-sheet').getBoundingClientRect().height;
    const firstPadVPx = sandbox.querySelector('#m-probe-pad-first').getBoundingClientRect().height;
    const contPadVPx = sandbox.querySelector('#m-probe-pad-cont').getBoundingClientRect().height;
    const safetyBufferPx = sandbox.querySelector('#m-probe-safety').getBoundingClientRect().height;

    const headerEl = sandbox.querySelector('#m-header > *');
    const metaEl = sandbox.querySelector('#m-meta > *');
    const contHeaderEl = sandbox.querySelector('#m-cont-header > *');
    const theadEl = sandbox.querySelector('thead');
    const bfRowEl = sandbox.querySelector('#m-tbody .bf-summary-row');
    const cfRowEl = sandbox.querySelector('#m-cf-tbody .cf-summary-row');
    const totalRowEl = sandbox.querySelector('.totals-summary-row');
    const footerGridEl = sandbox.querySelector('#m-footer-wrap > *');
    const pageNumEl = sandbox.querySelector('#m-page-num');
    const measuredRows = Array.from(sandbox.querySelectorAll('#m-tbody .item-row'));

    const metrics = {
      sheetHeightPx,
      firstPadVPx,
      contPadVPx,
      safetyBufferPx,
      headerH: measureOuterHeightPx(headerEl),
      metaH: measureOuterHeightPx(metaEl),
      contHeaderH: measureOuterHeightPx(contHeaderEl),
      theadH: theadEl ? theadEl.getBoundingClientRect().height : 0,
      bfRowH: bfRowEl ? bfRowEl.getBoundingClientRect().height : 0,
      cfRowH: cfRowEl ? cfRowEl.getBoundingClientRect().height : 0,
      totalRowH: totalRowEl ? totalRowEl.getBoundingClientRect().height : 0,
      footerGridH: measureOuterHeightPx(footerGridEl),
      pageNumH: measureOuterHeightPx(pageNumEl),
      rowHeights: measuredRows.map(r => r.getBoundingClientRect().height)
    };

    const plan = paginateInvoiceRows(metrics);
    if (!plan.isMultiPage) {
      document.body.classList.remove('multipage-print-active');
      container.innerHTML = '';
      return;
    }

    // Compute running cumulative totals across pages so C/F on page k === B/F on page k+1
    const totalPages = plan.pages.length;
    let cumQty = 0, cumAmount = 0, cumCgst = 0, cumSgst = 0, cumTotal = 0;

    const sheetsHtml = plan.pages.map((pg, pageIdx) => {
      const bfTotals = { qty: cumQty, amount: cumAmount, cgst: cumCgst, sgst: cumSgst, total: cumTotal };
      const pageItems = data.items.slice(pg.startIdx, pg.endIdx);
      pageItems.forEach(it => {
        cumQty += it.qtyNum;
        cumAmount += it.amountNum;
        cumCgst += it.cgstNum;
        cumSgst += it.sgstNum;
        cumTotal += it.totalNum;
      });
      const cfTotals = { qty: cumQty, amount: cumAmount, cgst: cumCgst, sgst: cumSgst, total: cumTotal };

      const sheetClasses = [
        'print-page-sheet',
        pg.isFirst ? 'print-page-sheet--first' : 'print-page-sheet--continuation',
        pg.isLast ? 'print-page-sheet--last' : ''
      ].filter(Boolean).join(' ');

      const topBlock = pg.isFirst
        ? `${buildPrintFrontHeaderHtml(data)}${buildPrintMetaCardHtml(data)}`
        : buildPrintContinuationHeaderHtml(data);

      const bfHtml = pg.isFirst ? '' : buildPrintCarryRowHtml('bf', bfTotals);
      const tfootHtml = pg.isLast
        ? buildPrintFinalTotalTfootHtml(data)
        : `<tfoot>${buildPrintCarryRowHtml('cf', cfTotals)}</tfoot>`;
      const footerBlockHtml = pg.isLast ? buildPrintFooterGridHtml(data) : '';

      return `
        <div class="${sheetClasses}">
          ${topBlock}
          <table class="items-table">
            ${buildPrintTableTheadHtml()}
            <tbody>
              ${bfHtml}
              ${pageItems.map(buildPrintItemRowHtml).join('')}
            </tbody>
            ${tfootHtml}
          </table>
          ${footerBlockHtml}
          <div class="print-page-number">Page ${pageIdx + 1} of ${totalPages}</div>
        </div>
      `;
    }).join('');

    container.innerHTML = sheetsHtml;
    document.body.classList.add('multipage-print-active');
  } finally {
    sandbox.remove();
  }
}

function prepareInvoiceForPrint() {
  if (isInvoicePreparedForPrint) return;
  isInvoicePreparedForPrint = true;

  originalDocumentTitle = document.title;
  document.title = ''; // Blank title suppresses browser title header on print

  savedPrintPlaceholders = [];
  const paperInputs = document.querySelectorAll('#printable-invoice-paper input, #printable-invoice-paper textarea');
  paperInputs.forEach(input => {
    const ph = input.getAttribute('placeholder');
    if (ph) {
      savedPrintPlaceholders.push({ el: input, ph: ph });
      input.removeAttribute('placeholder');
    }
  });

  // Handle item descriptions for print:
  // If written: keep as is and expand height so multiline description is never clipped.
  // If empty: mark desc-empty and no-desc-row so print CSS completely eliminates blank space.
  const descElements = document.querySelectorAll('#printable-invoice-paper .row-desc');
  descElements.forEach(desc => {
    const val = desc.value ? desc.value.trim() : '';
    const row = desc.closest('.item-row');
    if (!val) {
      desc.classList.add('desc-empty');
      if (row) row.classList.add('no-desc-row');
    } else {
      desc.classList.remove('desc-empty');
      if (row) row.classList.remove('no-desc-row');
      desc.style.height = 'auto';
      desc.style.height = desc.scrollHeight + 'px';
    }
  });

  prepareMultiPagePrintIfNeeded();
}

function restoreInvoiceAfterPrint() {
  isInvoicePreparedForPrint = false;
  document.body.classList.remove('multipage-print-active');

  const printPagesContainer = document.getElementById('print-pages-container');
  if (printPagesContainer) {
    printPagesContainer.innerHTML = '';
  }
  document.querySelectorAll('.print-measure-sandbox').forEach(el => el.remove());

  if (originalDocumentTitle) {
    document.title = originalDocumentTitle;
  }
  if (savedPrintPlaceholders.length > 0) {
    savedPrintPlaceholders.forEach(item => {
      item.el.setAttribute('placeholder', item.ph);
    });
    savedPrintPlaceholders = [];
  }

  // Restore description elements after print for on-screen editing
  const descElements = document.querySelectorAll('#printable-invoice-paper .row-desc');
  descElements.forEach(desc => {
    const val = desc.value ? desc.value.trim() : '';
    const row = desc.closest('.item-row');
    if (!val) {
      desc.classList.add('desc-empty');
      if (row) row.classList.add('no-desc-row');
      desc.style.height = '';
    } else {
      desc.classList.remove('desc-empty');
      if (row) row.classList.remove('no-desc-row');
      autoExpandTextarea(desc);
    }
  });
}

function printInvoice() {
  prepareInvoiceForPrint();
  window.print();
  setTimeout(restoreInvoiceAfterPrint, 800);
}

window.addEventListener('beforeprint', () => {
  const builderView = document.getElementById('view-invoice-builder');
  if (builderView && builderView.classList.contains('active')) {
    prepareInvoiceForPrint();
  }
});

window.addEventListener('afterprint', () => {
  restoreInvoiceAfterPrint();
});

// ================= 11. INVOICE DASHBOARDS & TABLES =================
function renderClientInvoices() {
  const tbody = document.getElementById('client-invoices-tbody');
  const searchVal = (document.getElementById('client-invoice-search')?.value || '').toLowerCase().trim();

  // Aggregate Metrics
  const totalSales = appState.clientInvoices.reduce((s, i) => s + (parseFloat(i.grand_total) || 0), 0);
  const totalPaid = appState.clientPayments.reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);
  const totalDue = Math.max(0, totalSales - totalPaid);

  document.getElementById('client-dash-total-sales').textContent = '₹' + totalSales.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  document.getElementById('client-dash-total-paid').textContent = '₹' + totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  document.getElementById('client-dash-total-due').textContent = '₹' + totalDue.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  document.getElementById('client-dash-total-invoices').textContent = appState.clientInvoices.length;

  // Filter
  const filtered = appState.clientInvoices.filter(inv => {
    if (clientInvoiceFilter !== 'all' && inv.payment_status !== clientInvoiceFilter) return false;
    if (!searchVal) return true;
    return (
      inv.invoice_no.toLowerCase().includes(searchVal) ||
      inv.party_name.toLowerCase().includes(searchVal) ||
      (inv.order_no && inv.order_no.toLowerCase().includes(searchVal))
    );
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted" style="padding: 32px 0;">No client invoices found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(inv => {
    const grand = parseFloat(inv.grand_total) || 0;
    const taxable = parseFloat(inv.taxable_amount) || 0;
    const statusClass = inv.payment_status || 'unpaid';

    return `
      <tr>
        <td><strong>#${inv.invoice_no}</strong></td>
        <td>${inv.invoice_date}</td>
        <td><small>${inv.order_no || '-'}</small></td>
        <td><strong>${inv.party_name.split('\n')[0]}</strong></td>
        <td class="text-right">₹${taxable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
        <td class="text-right font-bold">₹${grand.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
        <td class="text-center"><span class="status-tag ${statusClass}">${statusClass.replace('_', ' ')}</span></td>
        <td class="text-center">
          <div class="action-btns-wrap">
            <button class="btn btn-ghost btn-sm" onclick="openInvoiceBuilder('client', '${inv.id}')" title="Edit Invoice">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            </button>
            <button class="btn btn-ghost btn-sm" onclick="openLedger('client', '${inv.client_id}')" title="Open Client Ledger to Settle">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
            </button>
            <button class="btn btn-ghost btn-sm" onclick="openInvoiceBuilder('client', '${inv.id}'); setTimeout(printInvoice, 300);" title="Print Invoice">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function filterClientInvoices() {
  renderClientInvoices();
}

function setClientInvoiceFilter(status) {
  clientInvoiceFilter = status;
  document.querySelectorAll('#client-invoice-status-filters .pill-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-status') === status);
  });
  renderClientInvoices();
}

// Vendor Invoices
function renderVendorInvoices() {
  const tbody = document.getElementById('vendor-invoices-tbody');
  const searchVal = (document.getElementById('vendor-invoice-search')?.value || '').toLowerCase().trim();

  // Aggregate Metrics
  const totalPurchases = appState.vendorInvoices.reduce((s, i) => s + (parseFloat(i.grand_total) || 0), 0);
  const totalPaid = appState.vendorPayments.reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);
  const totalDue = Math.max(0, totalPurchases - totalPaid);

  document.getElementById('vendor-dash-total-purchases').textContent = '₹' + totalPurchases.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  document.getElementById('vendor-dash-total-paid').textContent = '₹' + totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  document.getElementById('vendor-dash-total-due').textContent = '₹' + totalDue.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  document.getElementById('vendor-dash-total-invoices').textContent = appState.vendorInvoices.length;

  const filtered = appState.vendorInvoices.filter(inv => {
    if (vendorInvoiceFilter !== 'all' && inv.payment_status !== vendorInvoiceFilter) return false;
    if (!searchVal) return true;
    return (
      inv.invoice_no.toLowerCase().includes(searchVal) ||
      inv.party_name.toLowerCase().includes(searchVal) ||
      (inv.order_no && inv.order_no.toLowerCase().includes(searchVal))
    );
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted" style="padding: 32px 0;">No vendor invoices found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(inv => {
    const grand = parseFloat(inv.grand_total) || 0;
    const taxable = parseFloat(inv.taxable_amount) || 0;
    const statusClass = inv.payment_status || 'unpaid';

    return `
      <tr>
        <td><strong>#${inv.invoice_no}</strong></td>
        <td>${inv.invoice_date}</td>
        <td><small>${inv.order_no || '-'}</small></td>
        <td><strong>${inv.party_name.split('\n')[0]}</strong></td>
        <td class="text-right">₹${taxable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
        <td class="text-right font-bold">₹${grand.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
        <td class="text-center"><span class="status-tag ${statusClass}">${statusClass.replace('_', ' ')}</span></td>
        <td class="text-center">
          <div class="action-btns-wrap">
            <button class="btn btn-ghost btn-sm" onclick="openInvoiceBuilder('vendor', '${inv.id}')" title="Edit Invoice">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            </button>
            <button class="btn btn-ghost btn-sm" onclick="openLedger('vendor', '${inv.vendor_id}')" title="Open Vendor Ledger to Settle">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
            </button>
            <button class="btn btn-ghost btn-sm" onclick="openInvoiceBuilder('vendor', '${inv.id}'); setTimeout(printInvoice, 300);" title="Print Invoice">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function filterVendorInvoices() {
  renderVendorInvoices();
}

function setVendorInvoiceFilter(status) {
  vendorInvoiceFilter = status;
  document.querySelectorAll('#vendor-invoice-status-filters .pill-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-status') === status);
  });
  renderVendorInvoices();
}

// ================= 12. EXECUTIVE ANALYTICS DASHBOARD =================
let analyticsCharts = {
  revenueTrend: null,
  receivablesStatus: null,
  cashFlowTrend: null
};

let currentAnalyticsPeriod = 'all';
let customDateRange = { from: '', to: '' };

// Global Chart.js defaults setup
function setupChartDefaults() {
  if (typeof window.Chart === 'undefined') return;
  Chart.defaults.font.family = "'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  Chart.defaults.color = '#71717a';
  Chart.defaults.plugins.legend.display = false; // We use bespoke styled pills
  Chart.defaults.plugins.tooltip.backgroundColor = '#09090b';
  Chart.defaults.plugins.tooltip.titleColor = '#ffffff';
  Chart.defaults.plugins.tooltip.bodyColor = '#f4f4f5';
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 8;
  Chart.defaults.plugins.tooltip.boxPadding = 4;
}

// Financial Year calculation (April 1 to March 31)
function getFinancialYearRange(refDate = new Date()) {
  const year = refDate.getFullYear();
  const month = refDate.getMonth(); // 0-indexed: April = 3
  const startYear = month >= 3 ? year : year - 1;
  const endYear = startYear + 1;
  return {
    from: `${startYear}-04-01`,
    to: `${endYear}-03-31`,
    label: `FY ${startYear}-${String(endYear).slice(-2)}`
  };
}

// Period switcher
function setAnalyticsPeriod(period) {
  currentAnalyticsPeriod = period;

  // Update button active state
  document.querySelectorAll('#analytics-period-pills .pill-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-period') === period);
  });

  const customBar = document.getElementById('custom-date-bar');
  if (period === 'custom') {
    if (customBar) customBar.style.display = 'inline-flex';
  } else {
    if (customBar) customBar.style.display = 'none';
    updateMainDashboard();
  }
}

// Validate custom date inputs (ensure 'from' is <= 'to')
function validateCustomDateInputs() {
  const from = document.getElementById('analytics-date-from').value;
  const to = document.getElementById('analytics-date-to').value;
  if (from && to && from > to) {
    alert('"From" date cannot be later than "To" date.');
    document.getElementById('analytics-date-to').value = from;
  }
}

// Apply custom date range
function applyCustomDateRange() {
  const from = document.getElementById('analytics-date-from').value;
  const to = document.getElementById('analytics-date-to').value;

  if (!from && !to) {
    alert('Please select at least a "From" or "To" date.');
    return;
  }

  customDateRange = { from, to };
  updateMainDashboard();
  showToast(`Analytics filtered: ${from || 'Start'} to ${to || 'End'}`, 'info');
}

// Reset custom date range
function resetCustomDateRange() {
  document.getElementById('analytics-date-from').value = '';
  document.getElementById('analytics-date-to').value = '';
  customDateRange = { from: '', to: '' };
  setAnalyticsPeriod('all');
}

// Helper: Filter records by date range
function filterRecordsByDate(records, dateField, from, to) {
  if (!from && !to) return records;
  return records.filter(item => {
    const d = item[dateField];
    if (!d) return false;
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  });
}

// Format 'YYYY-MM' to "Aug '26"
function formatMonthLabel(ym) {
  if (!ym || ym.length < 7) return ym || '';
  const [y, m] = ym.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthIdx = parseInt(m, 10) - 1;
  return `${months[monthIdx] || m} '${y.slice(2)}`;
}

// Render Top 5 Clients & Vendors Rankings
function renderTopRankings(clientInvoices, vendorInvoices) {
  // 1. Clients
  const clientTotals = {};
  clientInvoices.forEach(inv => {
    const key = inv.client_id || inv.party_name;
    if (!clientTotals[key]) {
      clientTotals[key] = {
        name: inv.party_name.split('\n')[0],
        keyword: inv.party_keyword || '',
        amount: 0
      };
    }
    clientTotals[key].amount += (parseFloat(inv.grand_total) || 0);
  });

  const sortedClients = Object.values(clientTotals).sort((a, b) => b.amount - a.amount).slice(0, 5);
  const maxClientVal = sortedClients.length > 0 ? sortedClients[0].amount : 1;
  const clientsContainer = document.getElementById('analytics-top-clients');

  if (sortedClients.length === 0) {
    clientsContainer.innerHTML = '<div class="text-center text-muted" style="padding: 24px 0;">No client transaction data in this period.</div>';
  } else {
    clientsContainer.innerHTML = sortedClients.map((c, idx) => {
      const pct = Math.round((c.amount / maxClientVal) * 100);
      return `
        <div class="ranking-item">
          <div class="ranking-header">
            <div class="ranking-party">
              <span class="ranking-pos">#${idx + 1}</span>
              <strong class="ranking-name">${c.name}</strong>
              ${c.keyword ? `<span class="code-badge">${c.keyword}</span>` : ''}
            </div>
            <div class="ranking-val-wrap">
              <span class="ranking-val">₹${c.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
          <div class="ranking-meter-track">
            <div class="ranking-meter-fill" style="width: ${pct}%;"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  // 2. Vendors
  const vendorTotals = {};
  vendorInvoices.forEach(inv => {
    const key = inv.vendor_id || inv.party_name;
    if (!vendorTotals[key]) {
      vendorTotals[key] = {
        name: inv.party_name.split('\n')[0],
        keyword: inv.party_keyword || '',
        amount: 0
      };
    }
    vendorTotals[key].amount += (parseFloat(inv.grand_total) || 0);
  });

  const sortedVendors = Object.values(vendorTotals).sort((a, b) => b.amount - a.amount).slice(0, 5);
  const maxVendorVal = sortedVendors.length > 0 ? sortedVendors[0].amount : 1;
  const vendorsContainer = document.getElementById('analytics-top-vendors');

  if (sortedVendors.length === 0) {
    vendorsContainer.innerHTML = '<div class="text-center text-muted" style="padding: 24px 0;">No vendor purchase data in this period.</div>';
  } else {
    vendorsContainer.innerHTML = sortedVendors.map((v, idx) => {
      const pct = Math.round((v.amount / maxVendorVal) * 100);
      return `
        <div class="ranking-item">
          <div class="ranking-header">
            <div class="ranking-party">
              <span class="ranking-pos">#${idx + 1}</span>
              <strong class="ranking-name">${v.name}</strong>
              ${v.keyword ? `<span class="code-badge">${v.keyword}</span>` : ''}
            </div>
            <div class="ranking-val-wrap">
              <span class="ranking-val">₹${v.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
          <div class="ranking-meter-track">
            <div class="ranking-meter-fill accent" style="width: ${pct}%;"></div>
          </div>
        </div>
      `;
    }).join('');
  }
}

// Chart 1: Revenue, Expenses & Net Profit Trend
function renderRevenueTrendChart(clientInvoices, vendorInvoices) {
  const canvas = document.getElementById('chart-revenue-trend');
  if (!canvas || typeof window.Chart === 'undefined') return;

  const monthMap = {};
  const ensureMonth = (ym) => {
    if (!monthMap[ym]) monthMap[ym] = { sales: 0, expenses: 0 };
  };

  clientInvoices.forEach(inv => {
    const ym = (inv.invoice_date || '').substring(0, 7);
    if (ym) {
      ensureMonth(ym);
      monthMap[ym].sales += (parseFloat(inv.grand_total) || 0);
    }
  });

  vendorInvoices.forEach(inv => {
    const ym = (inv.invoice_date || '').substring(0, 7);
    if (ym) {
      ensureMonth(ym);
      monthMap[ym].expenses += (parseFloat(inv.grand_total) || 0);
    }
  });

  let sortedKeys = Object.keys(monthMap).sort();
  if (sortedKeys.length === 0) {
    const currentYM = new Date().toISOString().substring(0, 7);
    sortedKeys = [currentYM];
    monthMap[currentYM] = { sales: 0, expenses: 0 };
  }

  const labels = sortedKeys.map(formatMonthLabel);
  const salesData = sortedKeys.map(k => monthMap[k].sales);
  const expensesData = sortedKeys.map(k => monthMap[k].expenses);
  const profitData = sortedKeys.map(k => monthMap[k].sales - monthMap[k].expenses);

  if (analyticsCharts.revenueTrend) {
    analyticsCharts.revenueTrend.destroy();
  }

  const ctx = canvas.getContext('2d');
  analyticsCharts.revenueTrend = new Chart(ctx, {
    data: {
      labels: labels,
      datasets: [
        {
          type: 'line',
          label: 'Net Operating Profit',
          data: profitData,
          borderColor: '#ff5a00',
          backgroundColor: 'rgba(255, 90, 0, 0.08)',
          borderWidth: 2.5,
          pointBackgroundColor: '#ff5a00',
          pointRadius: 4,
          pointHoverRadius: 6,
          tension: 0.3,
          order: 1
        },
        {
          type: 'bar',
          label: 'Customer Sales (Revenue)',
          data: salesData,
          backgroundColor: '#09090b',
          borderRadius: 6,
          barPercentage: 0.6,
          categoryPercentage: 0.7,
          order: 2
        },
        {
          type: 'bar',
          label: 'Vendor Purchases (Expenses)',
          data: expensesData,
          backgroundColor: '#d4d4d8',
          borderRadius: 6,
          barPercentage: 0.6,
          categoryPercentage: 0.7,
          order: 3
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      scales: {
        x: {
          grid: { display: false }
        },
        y: {
          grid: { color: '#ececee' },
          ticks: {
            callback: (val) => '₹' + Number(val).toLocaleString('en-IN')
          }
        }
      },
      plugins: {
        tooltip: {
          callbacks: {
            label: (context) => ` ${context.dataset.label}: ₹${Number(context.raw).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
          }
        }
      }
    }
  });
}

// Chart 2: Receivables Health Donut
function renderReceivablesHealthChart(clientInvoices, totalSales, realizedInflow) {
  const canvas = document.getElementById('chart-receivables-status');
  if (!canvas || typeof window.Chart === 'undefined') return;

  const paidAmount = clientInvoices
    .filter(i => i.payment_status === 'paid')
    .reduce((s, i) => s + (parseFloat(i.grand_total) || 0), 0);

  const partialAmount = clientInvoices
    .filter(i => i.payment_status === 'partially_paid')
    .reduce((s, i) => s + (parseFloat(i.grand_total) || 0), 0);

  const unpaidAmount = clientInvoices
    .filter(i => !i.payment_status || i.payment_status === 'unpaid')
    .reduce((s, i) => s + (parseFloat(i.grand_total) || 0), 0);

  // Update text stats
  document.getElementById('donut-val-paid').textContent = '₹' + paidAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  document.getElementById('donut-val-partial').textContent = '₹' + partialAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  document.getElementById('donut-val-unpaid').textContent = '₹' + unpaidAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 });

  const settlementPct = totalSales > 0 ? Math.min(100, Math.round((realizedInflow / totalSales) * 100)) : 0;
  document.getElementById('donut-center-pct').textContent = `${settlementPct}%`;

  if (analyticsCharts.receivablesStatus) {
    analyticsCharts.receivablesStatus.destroy();
  }

  const hasData = paidAmount > 0 || partialAmount > 0 || unpaidAmount > 0;
  const chartData = hasData ? [paidAmount, partialAmount, unpaidAmount] : [1];
  const chartColors = hasData ? ['#16a34a', '#d97706', '#ff5a00'] : ['#ececee'];

  const ctx = canvas.getContext('2d');
  analyticsCharts.receivablesStatus = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: hasData ? ['Fully Paid', 'Partially Paid', 'Unpaid (Due)'] : ['No Data'],
      datasets: [
        {
          data: chartData,
          backgroundColor: chartColors,
          borderWidth: 0,
          hoverOffset: hasData ? 4 : 0,
          cutout: '76%'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        tooltip: {
          enabled: hasData,
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ₹${Number(ctx.raw).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
          }
        }
      }
    }
  });
}

// Chart 3: Realized Cash Flow Velocity
function renderCashFlowVelocityChart(clientPayments, vendorPayments) {
  const canvas = document.getElementById('chart-cashflow-velocity');
  if (!canvas || typeof window.Chart === 'undefined') return;

  const monthMap = {};
  const ensureMonth = (ym) => {
    if (!monthMap[ym]) monthMap[ym] = { inflow: 0, outflow: 0 };
  };

  clientPayments.forEach(p => {
    const ym = (p.payment_date || '').substring(0, 7);
    if (ym) {
      ensureMonth(ym);
      monthMap[ym].inflow += (parseFloat(p.amount) || 0);
    }
  });

  vendorPayments.forEach(p => {
    const ym = (p.payment_date || '').substring(0, 7);
    if (ym) {
      ensureMonth(ym);
      monthMap[ym].outflow += (parseFloat(p.amount) || 0);
    }
  });

  let sortedKeys = Object.keys(monthMap).sort();
  if (sortedKeys.length === 0) {
    const currentYM = new Date().toISOString().substring(0, 7);
    sortedKeys = [currentYM];
    monthMap[currentYM] = { inflow: 0, outflow: 0 };
  }

  const labels = sortedKeys.map(formatMonthLabel);
  const inflowData = sortedKeys.map(k => monthMap[k].inflow);
  const outflowData = sortedKeys.map(k => monthMap[k].outflow);

  if (analyticsCharts.cashFlowTrend) {
    analyticsCharts.cashFlowTrend.destroy();
  }

  const ctx = canvas.getContext('2d');
  analyticsCharts.cashFlowTrend = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Client Collections (Cash Inflow)',
          data: inflowData,
          borderColor: '#16a34a',
          backgroundColor: 'rgba(22, 163, 74, 0.08)',
          borderWidth: 2.5,
          pointBackgroundColor: '#16a34a',
          pointRadius: 4,
          tension: 0.35,
          fill: true
        },
        {
          label: 'Vendor Payments (Cash Outflow)',
          data: outflowData,
          borderColor: '#dc2626',
          backgroundColor: 'rgba(220, 38, 38, 0.05)',
          borderWidth: 2.5,
          pointBackgroundColor: '#dc2626',
          pointRadius: 4,
          tension: 0.35,
          fill: true
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      scales: {
        x: { grid: { display: false } },
        y: {
          grid: { color: '#ececee' },
          ticks: {
            callback: (val) => '₹' + Number(val).toLocaleString('en-IN')
          }
        }
      },
      plugins: {
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.dataset.label}: ₹${Number(ctx.raw).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
          }
        }
      }
    }
  });
}

// Master Analytics Update function
function updateMainDashboard() {
  setupChartDefaults();

  // Set FY button label dynamically
  const fyInfo = getFinancialYearRange();
  const fyBtn = document.getElementById('btn-period-fy');
  if (fyBtn) fyBtn.textContent = `This ${fyInfo.label}`;

  // Determine active date boundaries
  let dateFrom = '';
  let dateTo = '';
  const now = new Date();

  if (currentAnalyticsPeriod === 'fy') {
    dateFrom = fyInfo.from;
    dateTo = fyInfo.to;
  } else if (currentAnalyticsPeriod === '6m') {
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    dateFrom = sixMonthsAgo.toISOString().split('T')[0];
    dateTo = now.toISOString().split('T')[0];
  } else if (currentAnalyticsPeriod === '1m') {
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    dateFrom = firstDay.toISOString().split('T')[0];
    dateTo = lastDay.toISOString().split('T')[0];
  } else if (currentAnalyticsPeriod === 'custom') {
    dateFrom = customDateRange.from;
    dateTo = customDateRange.to;
  }

  // Filter datasets
  const fClientInvoices = filterRecordsByDate(appState.clientInvoices, 'invoice_date', dateFrom, dateTo);
  const fVendorInvoices = filterRecordsByDate(appState.vendorInvoices, 'invoice_date', dateFrom, dateTo);
  const fClientPayments = filterRecordsByDate(appState.clientPayments, 'payment_date', dateFrom, dateTo);
  const fVendorPayments = filterRecordsByDate(appState.vendorPayments, 'payment_date', dateFrom, dateTo);

  // 1. Financial KPI Calculations
  const totalSales = fClientInvoices.reduce((s, i) => s + (parseFloat(i.grand_total) || 0), 0);
  const totalSpend = fVendorInvoices.reduce((s, i) => s + (parseFloat(i.grand_total) || 0), 0);
  const netProfit = totalSales - totalSpend;
  const marginPct = totalSales > 0 ? ((netProfit / totalSales) * 100).toFixed(1) : '0.0';

  const realizedInflow = fClientPayments.reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);
  const realizedOutflow = fVendorPayments.reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);
  const recoveryRate = totalSales > 0 ? Math.min(100, Math.round((realizedInflow / totalSales) * 100)) : 0;
  const pendingReceivables = Math.max(0, totalSales - realizedInflow);
  const pendingPayables = Math.max(0, totalSpend - realizedOutflow);

  // GST Calculations
  const outputCGST = fClientInvoices.reduce((s, i) => s + (parseFloat(i.cgst_amount) || 0), 0);
  const outputSGST = fClientInvoices.reduce((s, i) => s + (parseFloat(i.sgst_amount) || 0), 0);
  const outputGSTTotal = outputCGST + outputSGST;

  const inputCGST = fVendorInvoices.reduce((s, i) => s + (parseFloat(i.cgst_amount) || 0), 0);
  const inputSGST = fVendorInvoices.reduce((s, i) => s + (parseFloat(i.sgst_amount) || 0), 0);
  const inputGSTTotal = inputCGST + inputSGST;

  const netGST = outputGSTTotal - inputGSTTotal;
  const itcOffsetRatio = outputGSTTotal > 0 ? Math.min(100, Math.round((inputGSTTotal / outputGSTTotal) * 100)) : (inputGSTTotal > 0 ? 100 : 0);

  // 2. Render KPI Cards (Simplified for Business Operations)
  const clientRevenueEl = document.getElementById('kpi-client-revenue');
  if (clientRevenueEl) clientRevenueEl.textContent = '₹' + totalSales.toLocaleString('en-IN', { minimumFractionDigits: 2 });

  const clientCountEl = document.getElementById('kpi-client-count');
  if (clientCountEl) clientCountEl.textContent = `${fClientInvoices.length} Invoices Issued`;

  const vendorExpenseEl = document.getElementById('kpi-vendor-expense');
  if (vendorExpenseEl) vendorExpenseEl.textContent = '₹' + totalSpend.toLocaleString('en-IN', { minimumFractionDigits: 2 });

  const vendorCountEl = document.getElementById('kpi-vendor-count');
  if (vendorCountEl) vendorCountEl.textContent = `${fVendorInvoices.length} Supplier Bills`;

  const profitEl = document.getElementById('kpi-net-profit');
  const marginEl = document.getElementById('kpi-margin-pct');
  if (profitEl) {
    profitEl.textContent = (netProfit < 0 ? '-' : '') + '₹' + Math.abs(netProfit).toLocaleString('en-IN', { minimumFractionDigits: 2 });
    if (netProfit >= 0) {
      profitEl.className = 'kpi-value text-success';
    } else {
      profitEl.className = 'kpi-value text-danger';
    }
  }
  if (marginEl) {
    if (netProfit >= 0) {
      marginEl.className = 'trend-badge badge-success';
      marginEl.textContent = `+${marginPct}% Profit Margin`;
    } else {
      marginEl.className = 'trend-badge badge-danger';
      marginEl.textContent = `${marginPct}% Deficit`;
    }
  }

  const clientCollectedEl = document.getElementById('kpi-client-collected');
  if (clientCollectedEl) clientCollectedEl.textContent = '₹' + realizedInflow.toLocaleString('en-IN', { minimumFractionDigits: 2 });

  const recoveryRateEl = document.getElementById('kpi-recovery-rate');
  if (recoveryRateEl) recoveryRateEl.textContent = `${recoveryRate}% Settled`;

  // Customer Due (Receivables)
  const clientPendingEl = document.getElementById('kpi-client-pending');
  if (clientPendingEl) clientPendingEl.textContent = '₹' + pendingReceivables.toLocaleString('en-IN', { minimumFractionDigits: 2 });

  const unpaidClientInvs = fClientInvoices.filter(i => (i.payment_status || 'unpaid') !== 'paid');
  const clientPendingSubEl = document.getElementById('kpi-client-pending-sub');
  if (clientPendingSubEl) {
    clientPendingSubEl.textContent = unpaidClientInvs.length > 0 ? `${unpaidClientInvs.length} Unsettled Invoices` : 'All Recovered (Nil Due)';
  }

  // Supplier Due (Payables)
  const vendorPendingEl = document.getElementById('kpi-vendor-pending');
  if (vendorPendingEl) vendorPendingEl.textContent = '₹' + pendingPayables.toLocaleString('en-IN', { minimumFractionDigits: 2 });

  const unpaidVendorInvs = fVendorInvoices.filter(i => (i.payment_status || 'unpaid') !== 'paid');
  const vendorPendingSubEl = document.getElementById('kpi-vendor-pending-sub');
  if (vendorPendingSubEl) {
    vendorPendingSubEl.textContent = unpaidVendorInvs.length > 0 ? `${unpaidVendorInvs.length} Unsettled Bills` : 'All Cleared (Nil Due)';
  }

  // Net GST (Safely updated if element exists)
  const gstKpiEl = document.getElementById('kpi-net-gst');
  const gstBadgeEl = document.getElementById('kpi-gst-badge');
  if (gstKpiEl) {
    gstKpiEl.textContent = '₹' + Math.abs(netGST).toLocaleString('en-IN', { minimumFractionDigits: 2 });
  }
  if (gstBadgeEl) {
    if (netGST >= 0) {
      gstBadgeEl.textContent = 'Net Tax Payable';
      gstBadgeEl.className = 'trend-badge badge-accent';
    } else {
      gstBadgeEl.textContent = 'ITC Credit Available';
      gstBadgeEl.className = 'trend-badge badge-success';
    }
  }

  // 3. Render GST Matrix Details
  document.getElementById('gst-output-total').textContent = '₹' + outputGSTTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  document.getElementById('gst-output-cgst').textContent = '₹' + outputCGST.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  document.getElementById('gst-output-sgst').textContent = '₹' + outputSGST.toLocaleString('en-IN', { minimumFractionDigits: 2 });

  document.getElementById('gst-input-total').textContent = '₹' + inputGSTTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  document.getElementById('gst-input-cgst').textContent = '₹' + inputCGST.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  document.getElementById('gst-input-sgst').textContent = '₹' + inputSGST.toLocaleString('en-IN', { minimumFractionDigits: 2 });

  document.getElementById('gst-offset-ratio').textContent = `${itcOffsetRatio}% Offset`;
  document.getElementById('gst-offset-bar').style.width = `${itcOffsetRatio}%`;

  const gstBannerAmount = document.getElementById('gst-banner-amount');
  const gstBannerTitle = document.getElementById('gst-banner-title');
  const gstBannerDesc = document.getElementById('gst-banner-desc');
  const gstBannerIcon = document.getElementById('gst-banner-icon');
  const gstMatrixPill = document.getElementById('gst-matrix-status-pill');

  if (netGST > 0) {
    gstBannerAmount.textContent = '₹' + netGST.toLocaleString('en-IN', { minimumFractionDigits: 2 });
    gstBannerAmount.className = 'banner-amount text-accent';
    gstBannerTitle.textContent = 'Net Payable GST to Government';
    gstBannerDesc.textContent = 'Sales tax collected exceeds Input Tax Credit (ITC). Balance payable before filing.';
    gstBannerIcon.textContent = '🚨';
    gstMatrixPill.textContent = 'Tax Liability Due';
  } else if (netGST < 0) {
    gstBannerAmount.textContent = '₹' + Math.abs(netGST).toLocaleString('en-IN', { minimumFractionDigits: 2 });
    gstBannerAmount.className = 'banner-amount text-success';
    gstBannerTitle.textContent = 'ITC Balance Available for Carry Forward';
    gstBannerDesc.textContent = 'Input Tax Credit paid to vendors exceeds sales tax collected. Available as credit offset.';
    gstBannerIcon.textContent = '✅';
    gstMatrixPill.textContent = 'ITC Credit Balance';
  } else {
    gstBannerAmount.textContent = '₹0.00';
    gstBannerAmount.className = 'banner-amount';
    gstBannerTitle.textContent = 'Balanced GST Position';
    gstBannerDesc.textContent = 'Output tax collected and Input Tax Credit are balanced.';
    gstBannerIcon.textContent = '⚖️';
    gstMatrixPill.textContent = 'Nil Balance';
  }

  // 4. Render Top 5 Clients & Vendors
  renderTopRankings(fClientInvoices, fVendorInvoices);

  // 5. Render Charts
  renderRevenueTrendChart(fClientInvoices, fVendorInvoices);
  renderReceivablesHealthChart(fClientInvoices, totalSales, realizedInflow);
  renderCashFlowVelocityChart(fClientPayments, fVendorPayments);
}

// ================= 13. INITIALIZATION =================
document.addEventListener('DOMContentLoaded', async () => {
  loadLocalData();
  applySettingsToUI();
  updateMainDashboard();
  renderClients();
  renderVendors();
  renderClientInvoices();
  renderVendorInvoices();

  // Try background cloud sync if Supabase is connected
  syncFromCloud();

  // Initialize Global Language Switcher & Hindi IME
  GlobalLangManager.init();

  // Initialize Settings Tag Managers
  initTagManagers();
});
