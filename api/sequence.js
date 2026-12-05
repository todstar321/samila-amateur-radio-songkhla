import crypto from 'node:crypto';

const CLOUDINARY_RAW_URL = 'https://res.cloudinary.com/dx2asgfo7/raw/upload/samila_central_sequence_config.json';
const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || 'dx2asgfo7';
const API_KEY = process.env.CLOUDINARY_API_KEY || '582552664161917';
const API_SECRET = process.env.CLOUDINARY_API_SECRET || 'ykUuf9vtVOLGFV2X8Ih9pteNChc';

const VALID_ADMIN_PINS = [
  '5532', // ผอ.โต๊ด / ว่าที่ ร.ต.ทีป์ชลิต ทองจันทร์ (E26ECG)
  '1234',
  '9999', '3451', // นายเกียรติศักดิ์ สมิหลาเวหา (HS9ADM)
  '5678', // นายวิเชียร สมิหลาภิวัฒน์ (HS9XYZ)
  '3344', // นางสาวศิริพร หาดใหญ่ (E24ABC)
  '7788', // นายกิตติศักดิ์ เกาะหนูเกาะแมว (E29SAM)
  '6123', // พ.ต.ท.อนุรักษ์ สมิหลาพิทักษ์ (HS9OBA)
  '9012', // นางพิมพา สทิงพระการค้า (E24QWE)
  '3210', // นายธนภัทร สงขลาสมุทร (HS9SONG)
  '1223', // พล.ต.ต.สมศักดิ์ สมิหลาเกียรติ (HS9HON)
  '9408', // ศูนย์ประสานงานวิทยุสื่อสารกู้ภัยสมิหลา (HS9ORG)
  'HS9AS'
];

function getCurrentThaiYear2Digit() {
  // Use Thailand timezone (UTC+7)
  const now = new Date();
  const thaiTime = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return String((thaiTime.getUTCFullYear() + 543) % 100).padStart(2, '0');
}

function getMemberTypeCode(typeOrKey) {
  const raw = String(typeOrKey ?? '').trim().toLowerCase();
  if (raw === '1' || raw === 'honorary' || raw.includes('กิตติมศักดิ์')) return '1';
  if (raw === '2' || raw === 'lifetime' || raw.includes('ตลอดชีพ')) return '2';
  if (raw === '5' || raw === 'radioorg' || raw === 'org' || raw.includes('องค์กร')) return '5';
  if (raw === '3' || raw === 'fiveyear' || raw === '5year' || raw === 'standard5y' || raw.includes('สามัญ') || raw.includes('5')) return '3';
  return '3';
}

function normalizeSkipped(skipped) {
  if (!Array.isArray(skipped)) return [];
  const unique = new Set();
  skipped.forEach((v) => {
    const n = parseInt(String(v).trim(), 10);
    if (!isNaN(n) && n >= 1 && n <= 999) unique.add(n);
  });
  return Array.from(unique).sort((a, b) => a - b);
}

function getNextAvailableSequence(seq, skipped = []) {
  let candidate = Math.max(1, Math.min(999, parseInt(seq, 10) || 1));
  const skipSet = new Set(normalizeSkipped(skipped));
  let guard = 0;
  while (skipSet.has(candidate) && candidate < 999 && guard < 1000) {
    candidate += 1;
    guard += 1;
  }
  return candidate;
}

const DEFAULT_MEMBER_CONFIG = {
  yearBe2Digit: '69',
  currentSequence: 115, // ข้อมูลล่าสุดคือ 369114 -> สมัครใหม่ถัดไปคือ 369115
  autoResetNewYear: true,
  skippedSequences: []
};

const DEFAULT_RECEIPT_CONFIG = {
  currentBook: 3,
  currentNo: 111,
  sheetsPerBook: 10,
  bookPadding: 2,
  noPadding: 4
};

function applyYearRollover(memberConfig) {
  const cfg = {
    ...DEFAULT_MEMBER_CONFIG,
    ...(memberConfig || {}),
    skippedSequences: normalizeSkipped(memberConfig?.skippedSequences)
  };
  const realYear2 = getCurrentThaiYear2Digit();
  const cfgYearNum = parseInt(cfg.yearBe2Digit || realYear2, 10);
  const realYearNum = parseInt(realYear2, 10);

  if (cfg.autoResetNewYear !== false && realYearNum > cfgYearNum) {
    return {
      ...cfg,
      yearBe2Digit: realYear2,
      currentSequence: getNextAvailableSequence(1, cfg.skippedSequences)
    };
  }

  return {
    ...cfg,
    yearBe2Digit: String(cfg.yearBe2Digit || realYear2).padStart(2, '0').slice(-2),
    currentSequence: getNextAvailableSequence(cfg.currentSequence, cfg.skippedSequences)
  };
}

async function fetchFromCloudinary() {
  try {
    const res = await fetch(`${CLOUDINARY_RAW_URL}?t=${Date.now()}`, {
      headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' }
    });
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data === 'object') {
        return {
          memberConfig: applyYearRollover(data.memberConfig),
          receiptConfig: { ...DEFAULT_RECEIPT_CONFIG, ...(data.receiptConfig || {}) },
          version: data.version || 1,
          meta: data.meta || null
        };
      }
    }
  } catch (err) {
    console.warn('[API Sequence] Cloudinary fetch error:', err.message);
  }
  return {
    memberConfig: applyYearRollover(DEFAULT_MEMBER_CONFIG),
    receiptConfig: { ...DEFAULT_RECEIPT_CONFIG },
    version: 1,
    meta: null
  };
}

async function uploadToCloudinary(payload) {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const publicId = 'samila_central_sequence_config.json';
  const params = {
    invalidate: 'true',
    overwrite: 'true',
    public_id: publicId,
    timestamp
  };
  const sortedParams = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join('&');
  const signature = crypto.createHash('sha1').update(`${sortedParams}${API_SECRET}`).digest('hex');

  const jsonStr = JSON.stringify(payload);
  const base64Data = 'data:text/plain;base64,' + Buffer.from(jsonStr).toString('base64');

  const formData = new URLSearchParams();
  formData.append('file', base64Data);
  formData.append('public_id', publicId);
  formData.append('timestamp', timestamp);
  formData.append('api_key', API_KEY);
  formData.append('signature', signature);
  formData.append('overwrite', 'true');
  formData.append('invalidate', 'true');

  const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/raw/upload`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formData.toString()
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    throw new Error(`Cloudinary upload failed: ${errText}`);
  }
  return true;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // 1. GET /api/sequence
  if (req.method === 'GET') {
    const data = await fetchFromCloudinary();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    return res.status(200).json({
      success: true,
      ...data
    });
  }

  // 2. POST /api/sequence
  if (req.method === 'POST') {
    try {
      let body = req.body;
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body);
        } catch {
          body = {};
        }
      }

      const { action = 'save', memberConfig, receiptConfig, membershipType, pin, adminUser } = body || {};
      const current = await fetchFromCloudinary();
      const now = new Date();

      // 2A. Atomic member ID allocation on new registration
      if (action === 'consume_member') {
        const activeMemberCfg = applyYearRollover(current.memberConfig);
        const typeCode = getMemberTypeCode(membershipType);
        const year2 = activeMemberCfg.yearBe2Digit;
        const allocatedSeq = getNextAvailableSequence(activeMemberCfg.currentSequence, activeMemberCfg.skippedSequences);
        const allocatedMemberId = `${typeCode}${year2}${String(allocatedSeq).padStart(3, '0')}`;
        const nextSeq = getNextAvailableSequence(allocatedSeq + 1, activeMemberCfg.skippedSequences);

        const updatedMemberConfig = {
          ...activeMemberCfg,
          currentSequence: nextSeq
        };

        const payload = {
          memberConfig: updatedMemberConfig,
          receiptConfig: current.receiptConfig,
          version: (current.version || 1) + 1,
          meta: {
            ...(current.meta || {}),
            lastIssuedMemberId: allocatedMemberId,
            lastIssuedAt: now.toISOString()
          }
        };

        await uploadToCloudinary(payload);

        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        return res.status(200).json({
          success: true,
          allocatedMemberId,
          usedSequence: allocatedSeq,
          typeCode,
          yearBe2Digit: year2,
          memberConfig: updatedMemberConfig,
          receiptConfig: current.receiptConfig
        });
      }

      // 2B. Admin manual save of member/receipt sequence config
      if (action === 'save') {
        const cleanPin = String(pin || '').trim();
        const isPinValid = VALID_ADMIN_PINS.includes(cleanPin) || VALID_ADMIN_PINS.includes(cleanPin.toUpperCase());
        if (!cleanPin || !isPinValid) {
          return res.status(401).json({
            success: false,
            message: 'รหัสผ่านยืนยันตัวตนไม่ถูกต้อง (กรุณาระบุเลขท้ายบัตรประชาชน 4 ตัว เช่น 5532)'
          });
        }

        const mergedMember = memberConfig
          ? {
              ...current.memberConfig,
              ...memberConfig,
              yearBe2Digit: String(memberConfig.yearBe2Digit ?? current.memberConfig.yearBe2Digit ?? getCurrentThaiYear2Digit()).padStart(2, '0').slice(-2),
              currentSequence: Math.max(1, Math.min(999, parseInt(memberConfig.currentSequence ?? current.memberConfig.currentSequence ?? 115, 10))),
              autoResetNewYear: memberConfig.autoResetNewYear !== false,
              skippedSequences: normalizeSkipped(memberConfig.skippedSequences ?? current.memberConfig.skippedSequences)
            }
          : current.memberConfig;

        const mergedReceipt = receiptConfig
          ? {
              ...current.receiptConfig,
              ...receiptConfig,
              currentBook: Math.max(1, parseInt(receiptConfig.currentBook ?? current.receiptConfig.currentBook, 10)),
              currentNo: Math.max(1, parseInt(receiptConfig.currentNo ?? current.receiptConfig.currentNo, 10)),
              sheetsPerBook: Math.max(1, parseInt(receiptConfig.sheetsPerBook ?? current.receiptConfig.sheetsPerBook, 10))
            }
          : current.receiptConfig;

        const payload = {
          memberConfig: mergedMember,
          receiptConfig: mergedReceipt,
          version: (current.version || 1) + 1,
          meta: {
            savedBy: adminUser?.fullName || 'ว่าที่ ร.ต.ทีป์ชลิต ทองจันทร์ (ผอ.โต๊ด • E26ECG)',
            last4Id: cleanPin,
            savedAt: now.toISOString()
          }
        };

        await uploadToCloudinary(payload);

        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        return res.status(200).json({
          success: true,
          message: 'บันทึกการตั้งค่าเลขรันสู่ระบบกลางสำเร็จ ทุกอุปกรณ์จะใช้เลขรันตรงกันทันที',
          ...payload
        });
      }

      return res.status(400).json({ success: false, message: 'Unknown action' });
    } catch (err) {
      console.error('[API Sequence] Handler error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'OPTIONS']);
  return res.status(405).end(`Method ${req.method} Not Allowed`);
}
