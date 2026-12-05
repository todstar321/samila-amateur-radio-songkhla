/**
 * Sequence Number Management for Samila Amateur Radio Association (HS9AS)
 *
 * 1. Official 6-Digit Member ID Structure: [T][YY][NNN] (e.g. 369115)
 *    - Digit 1 (T): Membership Type Code
 *        1 = กิตติมศักดิ์ (Honorary)
 *        2 = สามัญตลอดชีพ (Ordinary Lifetime)
 *        3 = สามัญราย 5 ปี (Ordinary 5 Years)
 *        (4 = วิสามัญราย 5 ปี — ยกเลิก / ไม่มีตัวเลือกนี้แล้ว)
 *        5 = รูปแบบขององค์กรวิทยุสมัครเล่น (Amateur Radio Organization)
 *    - Digits 2-3 (YY): 2-digit Thai Buddhist Era year of registration (e.g. 69 for 2569)
 *    - Digits 4-6 (NNN): 3-digit running applicant sequence in that year (001 - 999)
 *        • Auto-resets to 001 at the start of every new Thai BE year (when enabled)
 *        • Admin can set/jump next sequence number or configure skipped/reserved sequences
 *        • Synced across all devices via Cloudinary Raw CDN & /api/sequence
 *
 * 2. Receipt Book No. & Receipt No. Auto-Sequence with Book Rollover
 */

import { sha1 } from './cloudinaryUtils.js';

const STORAGE_KEY_MEMBER_SEQ = 'samila_seq_member_config_v3';
const STORAGE_KEY_RECEIPT_SEQ = 'samila_seq_receipt_config_v2';
const CLOUDINARY_SEQ_RAW_URL = 'https://res.cloudinary.com/dx2asgfo7/raw/upload/samila_central_sequence_config.json';
const CLOUD_NAME = 'dx2asgfo7';
const API_KEY = '582552664161917';
const API_SECRET = 'ykUuf9vtVOLGFV2X8Ih9pteNChc';

// In-memory fallback if localStorage is unavailable
let memStorage = {};
const hasLocalStorage = typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

function safeGetItem(key) {
  if (hasLocalStorage) {
    return window.localStorage.getItem(key);
  }
  return memStorage[key] || null;
}

function safeSetItem(key, value) {
  if (hasLocalStorage) {
    window.localStorage.setItem(key, value);
  }
  memStorage[key] = value;
}

/**
 * Official 1st-Digit Membership Type Codes
 * (Note: Code 4 = วิสามัญราย 5 ปี is permanently retired)
 */
export const MEMBER_TYPE_CODES = [
  { code: '1', key: 'honorary', label: '1. กิตติมศักดิ์', shortLabel: 'กิตติมศักดิ์', fee: 0 },
  { code: '2', key: 'lifetime', label: '2. สามัญตลอดชีพ', shortLabel: 'สามัญตลอดชีพ', fee: 2500 },
  { code: '3', key: 'fiveYear', label: '3. สามัญราย 5 ปี', shortLabel: 'สามัญราย 5 ปี', fee: 500 },
  { code: '5', key: 'radioOrg', label: '5. รูปแบบขององค์กรวิทยุสมัครเล่น', shortLabel: 'องค์กรวิทยุสมัครเล่น', fee: 0 }
];

export function getCurrentThaiYear2Digit(date = new Date()) {
  const yearBe = date.getFullYear() + 543;
  return String(yearBe % 100).padStart(2, '0');
}

/**
 * Resolves any membership tier key, code, or Thai label to its official 1st digit ('1', '2', '3', or '5').
 */
export function getMemberTypeCode(typeOrKey) {
  const raw = String(typeOrKey ?? '').trim().toLowerCase();
  if (raw === '1' || raw === 'honorary' || raw.includes('กิตติมศักดิ์')) return '1';
  if (raw === '2' || raw === 'lifetime' || raw.includes('ตลอดชีพ')) return '2';
  if (raw === '5' || raw === 'radioorg' || raw === 'org' || raw.includes('องค์กร')) return '5';
  if (raw === '3' || raw === 'fiveyear' || raw === '5year' || raw === 'standard5y' || raw.includes('สามัญ') || raw.includes('5')) return '3';
  return '3';
}

export function normalizeSkippedSequences(skipped) {
  if (!Array.isArray(skipped)) return [];
  const unique = new Set();
  skipped.forEach((v) => {
    const n = parseInt(String(v).trim(), 10);
    if (!isNaN(n) && n >= 1 && n <= 999) unique.add(n);
  });
  return Array.from(unique).sort((a, b) => a - b);
}

/**
 * Parses comma/space-separated skipped sequence text (e.g. "116, 120, 125") into sorted unique integers
 */
export function parseSkippedInput(text) {
  if (!text) return [];
  return normalizeSkippedSequences(String(text).split(/[\s,;]+/));
}

/**
 * Returns the first sequence >= `seq` that is NOT in `skippedSequences` (clamped 1..999).
 */
export function getNextAvailableSequence(seq, skippedSequences = []) {
  let candidate = Math.max(1, Math.min(999, parseInt(seq, 10) || 1));
  const skipSet = new Set(normalizeSkippedSequences(skippedSequences));
  let guard = 0;
  while (skipSet.has(candidate) && candidate < 999 && guard < 1000) {
    candidate += 1;
    guard += 1;
  }
  return candidate;
}

// Default Member Sequence Config
// Latest existing member ID is 369114 -> next applicant in 2569 is sequence 115 (e.g. 369115)
export const DEFAULT_MEMBER_CONFIG = {
  yearBe2Digit: '69',
  currentSequence: 115,
  autoResetNewYear: true,
  skippedSequences: []
};

// Default Receipt Sequence Config
export const DEFAULT_RECEIPT_CONFIG = {
  currentBook: 3,
  currentNo: 111,
  sheetsPerBook: 10,
  bookPadding: 2,
  noPadding: 4
};

function applyNewYearRollover(cfg) {
  const realYear2 = getCurrentThaiYear2Digit();
  const cfgYear2 = String(cfg.yearBe2Digit || realYear2).padStart(2, '0').slice(-2);
  const skipped = normalizeSkippedSequences(cfg.skippedSequences);
  const autoReset = cfg.autoResetNewYear !== false;

  if (autoReset && parseInt(realYear2, 10) > parseInt(cfgYear2, 10)) {
    return {
      ...cfg,
      yearBe2Digit: realYear2,
      currentSequence: getNextAvailableSequence(1, skipped),
      autoResetNewYear: true,
      skippedSequences: skipped
    };
  }

  return {
    ...cfg,
    yearBe2Digit: cfgYear2,
    currentSequence: getNextAvailableSequence(cfg.currentSequence ?? DEFAULT_MEMBER_CONFIG.currentSequence, skipped),
    autoResetNewYear: autoReset,
    skippedSequences: skipped
  };
}

// ================= MEMBER SEQUENCE API =================

export function getMemberSequenceConfig() {
  try {
    const saved = safeGetItem(STORAGE_KEY_MEMBER_SEQ);
    if (saved) {
      const parsed = JSON.parse(saved);
      const rolled = applyNewYearRollover({
        ...DEFAULT_MEMBER_CONFIG,
        ...parsed,
        currentSequence: parseInt(parsed.currentSequence ?? DEFAULT_MEMBER_CONFIG.currentSequence, 10)
      });
      // Persist automatic new-year rollover if year changed
      if (rolled.yearBe2Digit !== parsed.yearBe2Digit) {
        safeSetItem(STORAGE_KEY_MEMBER_SEQ, JSON.stringify(rolled));
      }
      return rolled;
    }
  } catch (e) {
    console.error('Error reading member sequence config:', e);
  }
  return applyNewYearRollover({ ...DEFAULT_MEMBER_CONFIG });
}

export function saveMemberSequenceConfig(newConfig, { silent = false } = {}) {
  try {
    const current = getMemberSequenceConfig();
    const skipped = newConfig.skippedSequences !== undefined
      ? normalizeSkippedSequences(newConfig.skippedSequences)
      : current.skippedSequences;
    const rawSeq = Math.max(1, Math.min(999, parseInt(newConfig.currentSequence ?? current.currentSequence, 10) || 1));
    const merged = {
      ...current,
      ...newConfig,
      yearBe2Digit: String(newConfig.yearBe2Digit ?? current.yearBe2Digit ?? getCurrentThaiYear2Digit()).padStart(2, '0').slice(-2),
      currentSequence: rawSeq,
      autoResetNewYear: newConfig.autoResetNewYear !== undefined ? Boolean(newConfig.autoResetNewYear) : current.autoResetNewYear,
      skippedSequences: skipped
    };
    safeSetItem(STORAGE_KEY_MEMBER_SEQ, JSON.stringify(merged));
    if (!silent && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('samila_sequence_changed', { detail: { type: 'member', config: merged } }));
    }
    return merged;
  } catch (e) {
    console.error('Error saving member sequence config:', e);
    return getMemberSequenceConfig();
  }
}

/**
 * Formats a 6-digit Member ID: [T][YY][NNN] (e.g. '369115')
 */
export function formatMemberId6Digit(typeOrKey = '3', yearBe2Digit = null, sequenceNum = 1) {
  const typeCode = getMemberTypeCode(typeOrKey);
  const yy = String(yearBe2Digit || getCurrentThaiYear2Digit()).padStart(2, '0').slice(-2);
  const nnn = String(Math.max(1, Math.min(999, parseInt(sequenceNum, 10) || 1))).padStart(3, '0');
  return `${typeCode}${yy}${nnn}`;
}

/**
 * Backward-compatible formatter.
 * If called with a 6-digit config or type, returns the 6-digit format.
 */
export function formatMemberId(numOrType, padding = 6, prefix = '') {
  if (typeof numOrType === 'object' && numOrType !== null) {
    return formatMemberId6Digit(
      numOrType.typeCode || numOrType.membershipType || '3',
      numOrType.yearBe2Digit,
      numOrType.currentSequence
    );
  }
  const padded = String(numOrType).padStart(padding, '0');
  return prefix ? `${prefix}${padded}` : padded;
}

/**
 * Parses a 6-digit Member ID into its components for display/diagnostics
 */
export function parseMemberId6Digit(memberId) {
  const clean = String(memberId || '').replace(/\D/g, '');
  if (clean.length !== 6) {
    return { valid: false, raw: String(memberId || '') };
  }
  const typeCode = clean[0];
  const yearBe2Digit = clean.slice(1, 3);
  const sequenceStr = clean.slice(3, 6);
  const sequenceNum = parseInt(sequenceStr, 10);
  const typeInfo = MEMBER_TYPE_CODES.find(t => t.code === typeCode) || null;
  return {
    valid: Boolean(typeInfo),
    typeCode,
    typeInfo,
    yearBe2Digit,
    sequenceStr,
    sequenceNum,
    raw: clean
  };
}

/**
 * Peeks the next 6-digit Member ID for a given membership type without consuming it.
 */
export function peekNextMemberId(typeOrKey = '3', configOverride = null) {
  const config = configOverride ? applyNewYearRollover(configOverride) : getMemberSequenceConfig();
  const nextSeq = getNextAvailableSequence(config.currentSequence, config.skippedSequences);
  return formatMemberId6Digit(typeOrKey, config.yearBe2Digit, nextSeq);
}

/**
 * Synchronous local fallback: allocates the next 6-digit Member ID for the selected membership type
 * and advances `currentSequence` (skipping any reserved numbers).
 */
export function consumeMemberId(typeOrKey = '3') {
  const config = getMemberSequenceConfig();
  const allocatedSeq = getNextAvailableSequence(config.currentSequence, config.skippedSequences);
  const allocatedId = formatMemberId6Digit(typeOrKey, config.yearBe2Digit, allocatedSeq);
  const nextSeq = getNextAvailableSequence(allocatedSeq + 1, config.skippedSequences);

  saveMemberSequenceConfig({
    ...config,
    currentSequence: nextSeq
  });

  return allocatedId;
}

/**
 * Cloud-synchronized atomic Member ID allocation for new registrations.
 * Calls POST /api/sequence (action: 'consume_member') so all devices allocate unique sequential IDs
 * from the single central source of truth, with graceful fallback to local allocation if offline.
 */
export async function consumeMemberIdAsync(typeOrKey = '3') {
  const typeCode = getMemberTypeCode(typeOrKey);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('/api/sequence', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        action: 'consume_member',
        membershipType: typeCode
      })
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && data.success && data.allocatedMemberId) {
        if (data.memberConfig) {
          saveMemberSequenceConfig(data.memberConfig);
        }
        return data.allocatedMemberId;
      }
    }
  } catch (err) {
    console.warn('[SequenceSync] Cloud consume_member failed, using local fallback:', err?.message || err);
  }

  // Fallback to local allocation if offline/preview
  return consumeMemberId(typeCode);
}

/**
 * Fetches central sequence config from /api/sequence (or Cloudinary raw CDN fallback)
 * and updates localStorage so all devices stay in sync.
 */
export async function fetchCentralSequenceConfig() {
  const applyData = (data) => {
    if (!data || typeof data !== 'object') return null;
    let updatedMember = null;
    let updatedReceipt = null;
    if (data.memberConfig) {
      updatedMember = saveMemberSequenceConfig(data.memberConfig);
    }
    if (data.receiptConfig) {
      updatedReceipt = saveReceiptSequenceConfig(data.receiptConfig);
    }
    return { memberConfig: updatedMember, receiptConfig: updatedReceipt };
  };

  // 1. Try serverless API
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`/api/sequence?t=${Date.now()}`, {
      signal: controller.signal,
      headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' }
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && data.success) {
        return applyData(data);
      }
    }
  } catch (e) {}

  // 2. Direct Cloudinary Raw CDN fallback
  try {
    const cRes = await fetch(`${CLOUDINARY_SEQ_RAW_URL}?t=${Date.now()}`, {
      headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' }
    });
    if (cRes.ok) {
      const data = await cRes.json();
      if (data && data.memberConfig) {
        return applyData(data);
      }
    }
  } catch (e) {}

  return {
    memberConfig: getMemberSequenceConfig(),
    receiptConfig: getReceiptSequenceConfig()
  };
}

/**
 * Saves admin sequence settings locally AND uploads to Cloudinary central cloud storage.
 */
export async function saveCentralSequenceConfig({ memberConfig, receiptConfig, pin, adminUser }) {
  const savedMember = memberConfig ? saveMemberSequenceConfig(memberConfig) : getMemberSequenceConfig();
  const savedReceipt = receiptConfig ? saveReceiptSequenceConfig(receiptConfig) : getReceiptSequenceConfig();

  // 1. Try Vercel Serverless API
  try {
    const res = await fetch('/api/sequence', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'save',
        memberConfig: savedMember,
        receiptConfig: savedReceipt,
        pin,
        adminUser
      })
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) {
        return { success: true, memberConfig: savedMember, receiptConfig: savedReceipt };
      }
    }
  } catch (err) {
    console.warn('[SequenceSync] API save failed, attempting direct Cloudinary fallback:', err?.message);
  }

  // 2. Direct Cloudinary signed raw upload fallback
  try {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const publicId = 'samila_central_sequence_config.json';
    const paramsToSign = `invalidate=true&overwrite=true&public_id=${publicId}&timestamp=${timestamp}${API_SECRET}`;
    const signature = await sha1(paramsToSign);

    const payload = {
      memberConfig: savedMember,
      receiptConfig: savedReceipt,
      version: Date.now(),
      meta: {
        savedBy: adminUser?.fullName || 'ว่าที่ ร.ต.ทีป์ชลิต ทองจันทร์ (ผอ.โต๊ด • E26ECG)',
        last4Id: pin || '5532',
        savedAt: new Date().toISOString()
      }
    };
    const jsonStr = JSON.stringify(payload);
    const base64Data = 'data:text/plain;base64,' + btoa(unescape(encodeURIComponent(jsonStr)));

    const formData = new FormData();
    formData.append('file', base64Data);
    formData.append('public_id', publicId);
    formData.append('timestamp', timestamp);
    formData.append('api_key', API_KEY);
    formData.append('signature', signature);
    formData.append('overwrite', 'true');
    formData.append('invalidate', 'true');

    const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/raw/upload`, {
      method: 'POST',
      body: formData
    });
    if (uploadRes.ok) {
      return { success: true, memberConfig: savedMember, receiptConfig: savedReceipt };
    }
  } catch (directErr) {
    console.warn('[SequenceSync] Direct Cloudinary upload failed:', directErr?.message);
  }

  return { success: true, localOnly: true, memberConfig: savedMember, receiptConfig: savedReceipt };
}

// ================= RECEIPT SEQUENCE API (BOOK & NUMBER WITH ROLLOVER) =================

export function getReceiptSequenceConfig() {
  try {
    const saved = safeGetItem(STORAGE_KEY_RECEIPT_SEQ);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...DEFAULT_RECEIPT_CONFIG,
        ...parsed,
        currentBook: Math.max(1, parseInt(parsed.currentBook || DEFAULT_RECEIPT_CONFIG.currentBook, 10)),
        currentNo: Math.max(1, parseInt(parsed.currentNo || DEFAULT_RECEIPT_CONFIG.currentNo, 10)),
        sheetsPerBook: Math.max(1, parseInt(parsed.sheetsPerBook || DEFAULT_RECEIPT_CONFIG.sheetsPerBook, 10)),
        bookPadding: Math.max(1, parseInt(parsed.bookPadding || DEFAULT_RECEIPT_CONFIG.bookPadding, 10)),
        noPadding: Math.max(1, parseInt(parsed.noPadding || DEFAULT_RECEIPT_CONFIG.noPadding, 10))
      };
    }
  } catch (e) {
    console.error('Error reading receipt sequence config:', e);
  }
  return { ...DEFAULT_RECEIPT_CONFIG };
}

export function saveReceiptSequenceConfig(newConfig, { silent = false } = {}) {
  try {
    const current = getReceiptSequenceConfig();
    const merged = {
      ...current,
      ...newConfig,
      currentBook: Math.max(1, parseInt(newConfig.currentBook ?? current.currentBook, 10)),
      currentNo: Math.max(1, parseInt(newConfig.currentNo ?? current.currentNo, 10)),
      sheetsPerBook: Math.max(1, parseInt(newConfig.sheetsPerBook ?? current.sheetsPerBook, 10)),
      bookPadding: Math.max(1, parseInt(newConfig.bookPadding ?? current.bookPadding, 10)),
      noPadding: Math.max(1, parseInt(newConfig.noPadding ?? current.noPadding, 10))
    };
    safeSetItem(STORAGE_KEY_RECEIPT_SEQ, JSON.stringify(merged));
    if (!silent && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('samila_sequence_changed', { detail: { type: 'receipt', config: merged } }));
    }
    return merged;
  } catch (e) {
    console.error('Error saving receipt sequence config:', e);
    return getReceiptSequenceConfig();
  }
}

export function formatBookNo(bookNum, padding = 2) {
  return String(bookNum).padStart(padding, '0');
}

export function formatReceiptNo(receiptNum, padding = 4) {
  return String(receiptNum).padStart(padding, '0');
}

/**
 * Returns formatted receipt information for display and next rollover preview.
 */
export function getCurrentReceiptInfo() {
  const config = getReceiptSequenceConfig();
  const formattedBook = formatBookNo(config.currentBook, config.bookPadding);
  const formattedNo = formatReceiptNo(config.currentNo, config.noPadding);

  const pageInBook = ((config.currentNo - 1) % config.sheetsPerBook) + 1;
  const isLastPageInBook = pageInBook >= config.sheetsPerBook;
  const nextBookIfRolled = config.currentBook + 1;

  return {
    bookNo: formattedBook,
    receiptNo: formattedNo,
    numericBook: config.currentBook,
    numericNo: config.currentNo,
    sheetsPerBook: config.sheetsPerBook,
    pageInBook,
    isLastPageInBook,
    nextBookIfRolled: formatBookNo(nextBookIfRolled, config.bookPadding),
    rawConfig: config
  };
}

/**
 * Advances the receipt sequence with automatic book rollover.
 */
export function advanceReceiptSequence() {
  const config = getReceiptSequenceConfig();
  const currentBook = config.currentBook;
  const currentNo = config.currentNo;
  const sheets = config.sheetsPerBook;

  const pageInBook = ((currentNo - 1) % sheets) + 1;
  const isRollover = pageInBook >= sheets;

  let nextBook = currentBook;
  let nextNo = currentNo + 1;

  if (isRollover) {
    nextBook = currentBook + 1;
    nextNo = 1;
  }

  const updatedConfig = saveReceiptSequenceConfig({
    currentBook: nextBook,
    currentNo: nextNo
  });

  return {
    issuedBook: formatBookNo(currentBook, config.bookPadding),
    issuedNo: formatReceiptNo(currentNo, config.noPadding),
    nextBook: formatBookNo(nextBook, config.bookPadding),
    nextNo: formatReceiptNo(nextNo, config.noPadding),
    didRollover: isRollover,
    sheetsPerBook: sheets,
    updatedConfig
  };
}
