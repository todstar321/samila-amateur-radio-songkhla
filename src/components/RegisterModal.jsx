import React, { useState, useEffect } from 'react';
import { 
  X, 
  UserPlus, 
  CheckCircle2, 
  ShieldCheck, 
  Upload, 
  Copy, 
  Check, 
  FileText, 
  CreditCard, 
  Image as ImageIcon,
  Building,
  Calendar,
  AlertCircle,
  Receipt,
  Radio,
  User,
  MapPin,
  Phone,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Loader2
} from 'lucide-react';
import AssociationLogo from './AssociationLogo';
import DeveloperCredit from './DeveloperCredit';
import BuddhistDatePicker, { parseBuddhistDate } from './BuddhistDatePicker';
import ThaiAddressPicker, { EMPTY_THAI_ADDRESS, formatStructuredThaiAddress } from './ThaiAddressPicker';
import PhotoCropModal from './PhotoCropModal';
import { consumeMemberIdAsync, peekNextMemberId } from '../utils/sequenceNumberUtils';
import { sendNewApplicationToTelegram } from '../utils/telegramNotifyUtils';
import { uploadToCloudinary } from '../utils/cloudinaryUtils';
import { saveNewMemberToCentral } from '../utils/memberSyncUtils';

const KNOWN_PREFIXES = ['ว่าที่ ร.ต.', 'นางสาว', 'นาย', 'นาง', 'ร.ต.', 'พ.ต.'];

function splitThaiNamePrefix(rawFullName = '') {
  const trimmed = String(rawFullName || '').trim();
  for (const p of KNOWN_PREFIXES) {
    if (trimmed.startsWith(p)) {
      return { prefix: p, name: trimmed.slice(p.length).trim() };
    }
  }
  return { prefix: 'นาย', name: trimmed };
}

/**
 * Calculate official Thai National ID Card expiry date (พ.ศ.):
 * - If applicant is >= 70 years old on the issue date -> 'ตลอดชีพ' (Lifetime)
 * - Otherwise -> 8 full years counted from the next birthday on/after the issue date,
 *   expiring 1 day before that birthday (ปกติหมดใน 8 ปี และก่อนวันเกิด 1 วัน)
 */
function calculateThaiIdExpiryDate(birthDateStr, issueDateStr) {
  const b = parseBuddhistDate(birthDateStr);
  const iss = parseBuddhistDate(issueDateStr);
  if (!b || !iss) return '';

  const bYearCe = b.yearBe - 543;
  const iYearCe = iss.yearBe - 543;

  // Age on issue date
  let ageAtIssue = iYearCe - bYearCe;
  if (iss.month < b.month || (iss.month === b.month && iss.day < b.day)) {
    ageAtIssue -= 1;
  }

  // Lifetime exception for age >= 70
  if (ageAtIssue >= 70) {
    return 'ตลอดชีพ';
  }

  // Next birthday on or after the issue date
  const issueTime = new Date(iYearCe, iss.month - 1, iss.day).getTime();
  const bdayInIssueYearTime = new Date(iYearCe, b.month - 1, b.day).getTime();
  const baseBirthdayYearCe = bdayInIssueYearTime >= issueTime ? iYearCe : iYearCe + 1;

  // +8 years from that birthday, minus 1 day (ก่อนวันเกิด 1 วัน)
  const expiryDateObj = new Date(baseBirthdayYearCe + 8, b.month - 1, b.day - 1);
  const expDay = String(expiryDateObj.getDate()).padStart(2, '0');
  const expMonth = String(expiryDateObj.getMonth() + 1).padStart(2, '0');
  const expYearBe = expiryDateObj.getFullYear() + 543;
  return `${expDay}/${expMonth}/${expYearBe}`;
}

function getGenderForPrefix(selectedPrefix) {
  if (selectedPrefix === 'นาย') return 'ชาย';
  if (selectedPrefix === 'นาง' || selectedPrefix === 'นางสาว') return 'หญิง';
  return null;
}

// Visual field tone helpers:
// Required manual fields -> red left bar until validly filled (then bar disappears)
// Optional manual fields -> yellow left bar
const reqFieldClass = (isValid) =>
  isValid
    ? 'bg-white border-slate-300'
    : 'border-l-4 border-l-rose-500 border-rose-300 bg-rose-50/40';

const OPT_FIELD_CLASS =
  'border-l-4 border-l-amber-400 border-amber-300 bg-amber-50/30 focus:bg-white';

export default function RegisterModal({ 
  isOpen, 
  onClose, 
  onRegisterSuccess, 
  defaultSettings,
  onOpenReceipt,
  membersList = [],
  currentUser = null,
  applyForOther = false
}) {
  // Step in wizard (1 to 6)
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 6;

  // Step in modal after submit (isSuccess = receipt & welcome screen)
  const [isSuccess, setIsSuccess] = useState(false);
  const [newRegisteredUser, setNewRegisteredUser] = useState(null);

  // Determine whether currentUser is upgrading their OWN website_member account
  // (NEVER true when applyForOther is true!)
  const isUpgradingWebsiteMember = Boolean(
    !applyForOther &&
    currentUser &&
    (currentUser.accountType === 'website_member' || currentUser.isAssociationMember === false || currentUser.status === 'สมาชิกเว็บไซต์')
  );

  // Form Fields
  // Step 1: Callsign Status
  const [callsignType, setCallsignType] = useState('new'); // 'new' (สมัครเพื่อขอรับสัญญาณเรียกขาน), 'has' (มีนามเรียกขานอยู่แล้ว)
  const [callsignSubStatus, setCallsignSubStatus] = useState('current'); // 'current' (นามเรียกขานปัจจุบัน - เลือกอัตโนมัติ), 'expired' (นามเรียกขานขาดอายุแล้ว)
  const [callsign, setCallsign] = useState('');

  // Step 2: Personal Information
  const [prefix, setPrefix] = useState('นาย');
  const [customPrefix, setCustomPrefix] = useState('');
  const [fullNameTh, setFullNameTh] = useState('');
  const [fullNameEn, setFullNameEn] = useState('');
  const [citizenId, setCitizenId] = useState('');
  const [citizenIssueDate, setCitizenIssueDate] = useState(''); // ค่าว่างเพื่อให้ผู้สมัครกรอกเอง
  const [citizenExpiryDate, setCitizenExpiryDate] = useState(''); // คำนวณอัตโนมัติ (แก้ไขเองได้)
  const [isExpiryAutoCalculated, setIsExpiryAutoCalculated] = useState(false);
  
  // Birthdate with Buddhist Era (พ.ศ.)
  const [birthDate, setBirthDate] = useState('');
  const [birthYearBe, setBirthYearBe] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthDay, setBirthDay] = useState('');
  const [gender, setGender] = useState('ชาย');
  const [maritalStatus, setMaritalStatus] = useState('โสด');

  // 2-Inch Portrait Photo Cropper Modal state
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [rawPhotoForCrop, setRawPhotoForCrop] = useState(null);
  
  // Step 3: Contact & Structured Address (จังหวัด -> อำเภอ -> ตำบล + หมู่บ้าน + เลขที่บ้าน -> รหัสไปรษณีย์อัตโนมัติ)
  const [currentAddrObj, setCurrentAddrObj] = useState({ ...EMPTY_THAI_ADDRESS, province: 'สงขลา' });
  const [currentAddress, setCurrentAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [lineId, setLineId] = useState('');
  const [sameAsCurrent, setSameAsCurrent] = useState(true);
  const [registeredAddrObj, setRegisteredAddrObj] = useState({ ...EMPTY_THAI_ADDRESS, province: 'สงขลา' });
  const [registeredAddress, setRegisteredAddress] = useState('');

  // Step 4: Document Uploads (Local preview & compressed blob ONLY - NOT uploaded to Cloudinary until final submit!)
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoDataUrl, setPhotoDataUrl] = useState(null);
  const [photoBlob, setPhotoBlob] = useState(null);
  const [idCardPreview, setIdCardPreview] = useState(null);
  const [idCardDataUrl, setIdCardDataUrl] = useState(null);
  const [idCardBlob, setIdCardBlob] = useState(null);

  // Step 5: Membership Type & Step 6: Payment Slip (Local preview & blob until final submit!)
  const [membershipType, setMembershipType] = useState('3'); // 3 = สมาชิกสามัญ 5 ปี
  const [slipPreview, setSlipPreview] = useState(null);
  const [slipDataUrl, setSlipDataUrl] = useState(null);
  const [slipBlob, setSlipBlob] = useState(null);

  // Copy Bank Account
  const [copiedBank, setCopiedBank] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Helper to reset all form fields to a completely fresh blank application
  const resetAllFormFields = () => {
    setCurrentStep(1);
    setIsSuccess(false);
    setNewRegisteredUser(null);
    setCallsignType('new');
    setCallsignSubStatus('current');
    setCallsign('');
    setPrefix('นาย');
    setCustomPrefix('');
    setFullNameTh('');
    setFullNameEn('');
    setCitizenId('');
    setCitizenIssueDate('');
    setCitizenExpiryDate('');
    setIsExpiryAutoCalculated(false);
    setBirthDate('');
    setBirthYearBe('');
    setBirthMonth('');
    setBirthDay('');
    setGender('ชาย');
    setMaritalStatus('โสด');
    setCurrentAddrObj({ ...EMPTY_THAI_ADDRESS, province: 'สงขลา' });
    setCurrentAddress('');
    setPostalCode('');
    setPhone('');
    setEmail('');
    setLineId('');
    setSameAsCurrent(true);
    setRegisteredAddrObj({ ...EMPTY_THAI_ADDRESS, province: 'สงขลา' });
    setRegisteredAddress('');
    setPhotoPreview(null);
    setPhotoDataUrl(null);
    setPhotoBlob(null);
    setRawPhotoForCrop(null);
    setIdCardPreview(null);
    setIdCardDataUrl(null);
    setIdCardBlob(null);
    setMembershipType('3');
    setSlipPreview(null);
    setSlipDataUrl(null);
    setSlipBlob(null);
    setErrorMessage('');
  };

  // When modal opens:
  // - If applyForOther is true -> ALWAYS start with a 100% blank form (never pre-fill currentUser!)
  // - If upgrading own website_member account -> pre-fill their own basic info cleanly
  useEffect(() => {
    if (!isOpen) return;

    if (applyForOther) {
      resetAllFormFields();
      return;
    }

    if (isUpgradingWebsiteMember && currentUser) {
      if (currentUser.callsign && currentUser.callsign !== '-') {
        setCallsignType('has');
        setCallsign(currentUser.callsign);
        setCallsignSubStatus((prev) => prev || 'current');
      }
      if (currentUser.fullName && !fullNameTh) {
        const parsed = splitThaiNamePrefix(currentUser.fullName);
        setPrefix(parsed.prefix);
        setFullNameTh(parsed.name);
        const autoG = getGenderForPrefix(parsed.prefix);
        if (autoG) setGender(autoG);
      }
      if (currentUser.citizenId && !citizenId) {
        setCitizenId(String(currentUser.citizenId).replace(/\D/g, '').slice(0, 13));
      }
      if (currentUser.phone && !phone) {
        setPhone(String(currentUser.phone).replace(/\D/g, '').slice(0, 10));
      }
      if (currentUser.avatar && !photoPreview) {
        setPhotoPreview(currentUser.avatar);
      }
    }
  }, [isOpen, applyForOther, isUpgradingWebsiteMember, currentUser]);

  if (!isOpen) return null;

  // Calculate exact age from Buddhist birthDate (or '-' if not yet selected)
  const currentYearBe = new Date().getFullYear() + 543;
  const parsedBirth = parseBuddhistDate(birthDate);
  const calculatedAge = (() => {
    if (!parsedBirth) return null;
    const now = new Date();
    const curM = now.getMonth() + 1;
    const curD = now.getDate();
    let age = currentYearBe - parsedBirth.yearBe;
    if (curM < parsedBirth.month || (curM === parsedBirth.month && curD < parsedBirth.day)) {
      age -= 1;
    }
    return Math.max(1, age);
  })();

  // Handle Prefix change -> auto-set Gender (เช่น นาย -> ชาย, นาง/นางสาว -> หญิง)
  const handlePrefixChange = (nextPrefix) => {
    setPrefix(nextPrefix);
    const autoG = getGenderForPrefix(nextPrefix);
    if (autoG) {
      setGender(autoG);
    }
  };

  // Auto-calculate Thai ID Card expiry date whenever birthDate or citizenIssueDate is updated
  const syncAutoExpiry = (nextBirthStr, nextIssueStr) => {
    if (nextBirthStr && nextIssueStr) {
      const autoExp = calculateThaiIdExpiryDate(nextBirthStr, nextIssueStr);
      if (autoExp) {
        setCitizenExpiryDate(autoExp);
        setIsExpiryAutoCalculated(true);
      }
    }
  };

  // Open 2-inch portrait cropper modal when selecting portrait photo
  const handleSelectPortraitPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage('');
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result) {
        setRawPhotoForCrop(ev.target.result);
        setCropModalOpen(true);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Payment Calculation (ไม่มีค่าธรรมเนียมแรกเข้า 100 บาท ตามระเบียบสมาคม)
  // รหัสหลักที่ 1 ของรหัสสมาชิก 6 หลัก: 1=กิตติมศักดิ์, 2=สามัญตลอดชีพ, 3=สามัญราย 5 ปี, (4=วิสามัญ ยกเลิกแล้ว), 5=องค์กรวิทยุสมัครเล่น
  const membershipPrices = {
    '1': { code: '1', name: 'กิตติมศักดิ์', fee: 0, text: 'ไม่ต้องชำระค่าใด ๆ' },
    '2': { code: '2', name: 'สามัญตลอดชีพ', fee: 2500, text: 'ชำระค่าบำรุงครั้งเดียว 2,500 บาท' },
    '3': { code: '3', name: 'สามัญราย 5 ปี', fee: 500, text: 'ชำระค่าบำรุงครั้งละ 500 บาท (อายุ 5 ปี)' },
    '5': { code: '5', name: 'รูปแบบขององค์กรวิทยุสมัครเล่น', fee: 0, text: 'ไม่ต้องชำระค่าบำรุง' },
  };

  const selectedTier = membershipPrices[membershipType] || membershipPrices['3'];
  const totalAmount = selectedTier.fee;

  // Step Definitions (6 Steps: แยกเลือกประเภทสมาชิก กับ หน้าโอนเงิน & แนบสลิป ออกจากกันชัดเจน)
  const stepTitles = [
    'สถานะสัญญาณเรียกขาน (Callsign)',
    'ข้อมูลผู้สมัคร (Personal Info)',
    'ที่อยู่และข้อมูลติดต่อ (Contact)',
    'แนบเอกสารหลักฐาน (Attachments)',
    'เลือกประเภทสมาชิก (Membership Type)',
    'โอนชำระค่าบำรุง & แนบสลิป (Payment)'
  ];

  const stepShortTitles = [
    '1. สัญญาณเรียกขาน',
    '2. ข้อมูลส่วนตัว',
    '3. ที่อยู่/ติดต่อ',
    '4. แนบเอกสาร',
    '5. ประเภทสมาชิก',
    '6. โอนเงิน & ยืนยัน'
  ];

  const stepIcons = [
    <Radio key="1" className="w-3.5 h-3.5" />,
    <User key="2" className="w-3.5 h-3.5" />,
    <MapPin key="3" className="w-3.5 h-3.5" />,
    <Upload key="4" className="w-3.5 h-3.5" />,
    <FileText key="5" className="w-3.5 h-3.5" />,
    <CreditCard key="6" className="w-3.5 h-3.5" />
  ];

  // Copy bank number
  const handleCopyBankAccount = () => {
    navigator.clipboard.writeText('9013394310');
    setCopiedBank(true);
    setTimeout(() => setCopiedBank(false), 2500);
  };

  // Compress oversized smartphone photos (> 1.5 MB) to max 1600px JPEG so Cloudinary (10MB limit) & Telegram never reject them
  const prepareImageForUpload = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onerror = () => resolve({ dataUrl: null, uploadBlob: file });
      reader.onload = (ev) => {
        const rawDataUrl = ev.target?.result;
        if (!rawDataUrl || typeof rawDataUrl !== 'string') {
          resolve({ dataUrl: null, uploadBlob: file });
          return;
        }
        // Only resize if it's an image and larger than 1.2 MB
        if (!file.type?.startsWith('image/') || file.size <= 1.2 * 1024 * 1024) {
          resolve({ dataUrl: rawDataUrl, uploadBlob: file });
          return;
        }
        const img = new Image();
        img.onerror = () => resolve({ dataUrl: rawDataUrl, uploadBlob: file });
        img.onload = () => {
          try {
            const maxDim = 1600;
            let w = img.width;
            let h = img.height;
            if (w > maxDim || h > maxDim) {
              if (w > h) {
                h = Math.round((h * maxDim) / w);
                w = maxDim;
              } else {
                w = Math.round((w * maxDim) / h);
                h = maxDim;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
            canvas.toBlob((blob) => {
              resolve({ dataUrl: compressedDataUrl, uploadBlob: blob || file });
            }, 'image/jpeg', 0.85);
          } catch {
            resolve({ dataUrl: rawDataUrl, uploadBlob: file });
          }
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  };

  // Handle Photo Selection: ONLY store local preview & blob in memory!
  // Images are NOT uploaded to Cloudinary/database until the user clicks final Submit on Step 6.
  const handleFileChange = async (e, previewSetter, dataUrlSetter, blobSetter) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const { dataUrl, uploadBlob } = await prepareImageForUpload(file);
    if (dataUrl) {
      previewSetter(dataUrl);
      if (dataUrlSetter) dataUrlSetter(dataUrl);
    }
    if (blobSetter) {
      blobSetter(uploadBlob || file);
    }
  };

  // Validate and Go to Next Step
  const handleNextStep = (e) => {
    if (e) e.preventDefault();
    setErrorMessage('');

    if (currentStep === 1) {
      if (callsignType === 'has') {
        if (!callsignSubStatus) {
          setErrorMessage('กรุณาเลือกสถานะนามเรียกขาน (นามเรียกขานปัจจุบัน หรือ นามเรียกขานขาดอายุแล้ว)');
          return;
        }
        if (!callsign.trim()) {
          setErrorMessage('กรุณาระบุสัญญาณเรียกขานของท่าน (Callsign)');
          return;
        }
      }
    } else if (currentStep === 2) {
      if (prefix === 'อื่นๆ' && !customPrefix.trim()) {
        setErrorMessage('กรุณาระบุคำนำหน้าชื่อ');
        return;
      }
      if (!fullNameTh.trim()) {
        setErrorMessage('กรุณาระบุชื่อ-นามสกุล (ภาษาไทย)');
        return;
      }
      if (!fullNameEn.trim()) {
        setErrorMessage('กรุณาระบุ First Name - Last Name (ภาษาอังกฤษ)');
        return;
      }
      const cleanCitizen = citizenId.replace(/\D/g, '');
      if (!cleanCitizen || cleanCitizen.length !== 13) {
        setErrorMessage('กรุณาระบุเลขประจำตัวประชาชน 13 หลักให้ถูกต้อง');
        return;
      }
      // ตรวจสอบเลขประจำตัวประชาชนซ้ำกับสมาชิกในระบบ (ยกเว้นบัญชีสมาชิกเว็บไซต์ของตนเองที่กำลังอัปเกรด)
      if (Array.isArray(membersList) && membersList.length > 0) {
        const dupCitizen = membersList.find(m => {
          if (isUpgradingWebsiteMember && currentUser?.id && m.id === currentUser.id) return false;
          const mClean = String(m.citizenId || '').replace(/\D/g, '');
          return mClean && mClean === cleanCitizen;
        });
        if (dupCitizen) {
          setErrorMessage(`เลขประจำตัวประชาชน ${cleanCitizen} นี้มีอยู่ในระบบแล้ว (หากท่านเคยยื่นสมัครแล้ว หรือต้องการตรวจสอบข้อมูล โปรดติดต่อผู้ดูแลระบบ)`);
          return;
        }
      }
      if (!citizenIssueDate || !citizenIssueDate.trim()) {
        setErrorMessage('กรุณาระบุวันออกบัตรประชาชน');
        return;
      }
      if (!citizenExpiryDate || !citizenExpiryDate.trim()) {
        setErrorMessage('กรุณาระบุวันบัตรหมดอายุ');
        return;
      }
      if (!birthDate || !birthDate.trim()) {
        setErrorMessage('กรุณาระบุวัน/เดือน/ปีเกิด (พ.ศ.)');
        return;
      }
      if (!gender) {
        setErrorMessage('กรุณาระบุเพศ');
        return;
      }
      if (!maritalStatus) {
        setErrorMessage('กรุณาระบุสถานภาพสมรส');
        return;
      }
    } else if (currentStep === 3) {
      if (!currentAddrObj.houseNo?.trim()) {
        setErrorMessage('กรุณากรอกเลขที่บ้าน (ที่อยู่ปัจจุบัน)');
        return;
      }
      if (!currentAddrObj.province || !currentAddrObj.district || !currentAddrObj.subdistrict) {
        setErrorMessage('กรุณาเลือกจังหวัด อำเภอ/เขต และตำบล/แขวง ให้ครบถ้วน');
        return;
      }
      const computedCurrAddr = formatStructuredThaiAddress(currentAddrObj) || currentAddress.trim();
      if (!computedCurrAddr) {
        setErrorMessage('กรุณาระบุที่อยู่ปัจจุบันที่สามารถติดต่อได้');
        return;
      }
      const cleanPostal = (currentAddrObj.postalCode || postalCode || '').replace(/\D/g, '');
      if (!cleanPostal || cleanPostal.length !== 5) {
        setErrorMessage('กรุณาเลือกตำบลเพื่อให้ระบบแสดงรหัสไปรษณีย์ 5 หลักโดยอัตโนมัติ');
        return;
      }
      const cleanPhone = phone.replace(/\D/g, '');
      if (!cleanPhone || cleanPhone.length !== 10) {
        setErrorMessage('กรุณาระบุเบอร์โทรศัพท์มือถือ 10 หลักให้ครบถ้วน (ตัวเลขเท่านั้น)');
        return;
      }
      // ตรวจสอบเบอร์โทรศัพท์ซ้ำกับสมาชิกในระบบ (ยกเว้นบัญชีสมาชิกเว็บไซต์ของตนเองที่กำลังอัปเกรด)
      if (Array.isArray(membersList) && membersList.length > 0) {
        const dupPhone = membersList.find(m => {
          if (isUpgradingWebsiteMember && currentUser?.id && m.id === currentUser.id) return false;
          const mClean = String(m.phone || '').replace(/\D/g, '');
          return mClean && mClean.length >= 9 && mClean === cleanPhone;
        });
        if (dupPhone) {
          const ownerName = dupPhone.fullName || dupPhone.callsign || 'สมาชิกท่านเดิม';
          setErrorMessage(`เบอร์โทรศัพท์ ${phone.trim()} นี้ถูกลงทะเบียนไว้ในระบบแล้วโดย "${ownerName}" หากท่านเป็นผู้ใช้งานเบอร์นี้ในปัจจุบัน โปรดติดต่อแอดมินสมาคมฯ เพื่อให้แอดมินแก้ไขข้อมูลสมาชิกเดิม`);
          return;
        }
      }
      if (!sameAsCurrent) {
        if (!registeredAddrObj.houseNo?.trim() || !registeredAddrObj.province || !registeredAddrObj.district || !registeredAddrObj.subdistrict) {
          setErrorMessage('กรุณากรอกที่อยู่ตามทะเบียนบ้าน (เลขที่บ้าน จังหวัด อำเภอ ตำบล) ให้ครบถ้วน');
          return;
        }
      }
    } else if (currentStep === 4) {
      const missingDocs = [];
      if (!photoPreview) missingDocs.push('รูปถ่ายหน้าตรง 2 นิ้ว');
      if (!idCardPreview) missingDocs.push('สำเนาบัตรประชาชน');
      if (missingDocs.length > 0) {
        setErrorMessage(`ไม่สามารถผ่านขั้นตอนนี้ได้ กรุณาแนบรูปเอกสารให้ครบทั้ง 2 รายการ (ยังขาด: ${missingDocs.join(', ')})`);
        return;
      }
    }

    if (currentStep < totalSteps) {
      setCurrentStep(prev => prev + 1);
    }
  };

  // Go to Previous Step
  const handlePrevStep = () => {
    setErrorMessage('');
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  // Jump to specific step (only if previous steps are valid)
  const handleJumpToStep = (targetStep) => {
    if (targetStep < currentStep) {
      setErrorMessage('');
      setCurrentStep(targetStep);
    } else if (targetStep === currentStep + 1) {
      handleNextStep();
    }
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage('');

    try {
      if (callsignType === 'has') {
        if (!callsignSubStatus) {
          setErrorMessage('กรุณาเลือกสถานะนามเรียกขาน');
          setCurrentStep(1);
          return;
        }
        if (!callsign.trim()) {
          setErrorMessage('กรุณาระบุสัญญาณเรียกขานของท่าน (Callsign)');
          setCurrentStep(1);
          return;
        }
      }
      if (prefix === 'อื่นๆ' && !customPrefix.trim()) {
        setErrorMessage('กรุณาระบุคำนำหน้าชื่อ');
        setCurrentStep(2);
        return;
      }
      if (!fullNameTh.trim()) {
        setErrorMessage('กรุณาระบุชื่อ-นามสกุล (ภาษาไทย)');
        setCurrentStep(2);
        return;
      }
      if (!fullNameEn.trim()) {
        setErrorMessage('กรุณาระบุ First Name - Last Name (ภาษาอังกฤษ)');
        setCurrentStep(2);
        return;
      }
      const cleanCitizen = citizenId.replace(/\D/g, '');
      if (!cleanCitizen || cleanCitizen.length !== 13) {
        setErrorMessage('กรุณาระบุเลขประจำตัวประชาชน 13 หลักให้ถูกต้อง');
        setCurrentStep(2);
        return;
      }
      if (Array.isArray(membersList) && membersList.length > 0) {
        const dupCitizen = membersList.find(m => {
          if (isUpgradingWebsiteMember && currentUser?.id && m.id === currentUser.id) return false;
          return String(m.citizenId || '').replace(/\D/g, '') === cleanCitizen;
        });
        if (dupCitizen) {
          setErrorMessage(`เลขประจำตัวประชาชน ${cleanCitizen} นี้มีอยู่ในระบบแล้ว (หากท่านเคยยื่นสมัครแล้ว โปรดติดต่อผู้ดูแลระบบ)`);
          setCurrentStep(2);
          return;
        }
      }
      if (!citizenIssueDate.trim() || !citizenExpiryDate.trim() || !birthDate.trim()) {
        setErrorMessage('กรุณาระบุข้อมูลวันที่ให้ครบถ้วน');
        setCurrentStep(2);
        return;
      }
      const computedCurrentAddr = formatStructuredThaiAddress(currentAddrObj) || currentAddress.trim();
      if (!computedCurrentAddr || !currentAddrObj.province || !currentAddrObj.district || !currentAddrObj.subdistrict) {
        setErrorMessage('กรุณาระบุที่อยู่ปัจจุบัน (เลขที่บ้าน จังหวัด อำเภอ ตำบล) ให้ครบถ้วน');
        setCurrentStep(3);
        return;
      }
      const cleanPostal = (currentAddrObj.postalCode || postalCode || '').replace(/\D/g, '');
      if (!cleanPostal || cleanPostal.length !== 5) {
        setErrorMessage('กรุณาระบุรหัสไปรษณีย์ 5 หลักให้ถูกต้อง');
        setCurrentStep(3);
        return;
      }
      const cleanPhone = phone.replace(/\D/g, '');
      if (!cleanPhone || cleanPhone.length !== 10) {
        setErrorMessage('กรุณาระบุเบอร์โทรศัพท์มือถือ 10 หลักให้ครบถ้วน (ตัวเลขเท่านั้น)');
        setCurrentStep(3);
        return;
      }
      if (Array.isArray(membersList) && membersList.length > 0) {
        const dupPhone = membersList.find(m => {
          if (isUpgradingWebsiteMember && currentUser?.id && m.id === currentUser.id) return false;
          return String(m.phone || '').replace(/\D/g, '') === cleanPhone;
        });
        if (dupPhone) {
          const ownerName = dupPhone.fullName || dupPhone.callsign || 'สมาชิกท่านเดิม';
          setErrorMessage(`เบอร์โทรศัพท์ ${phone.trim()} นี้ถูกลงทะเบียนไว้ในระบบแล้วโดย "${ownerName}" หากท่านเป็นผู้ใช้งานเบอร์นี้ในปัจจุบัน โปรดติดต่อแอดมินสมาคมฯ เพื่อให้แอดมินแก้ไขข้อมูลสมาชิกเดิม`);
          setCurrentStep(3);
          return;
        }
      }
      const computedRegAddr = formatStructuredThaiAddress(registeredAddrObj) || registeredAddress.trim();
      if (!sameAsCurrent && (!computedRegAddr || !registeredAddrObj.province || !registeredAddrObj.district || !registeredAddrObj.subdistrict)) {
        setErrorMessage('กรุณาระบุที่อยู่ตามทะเบียนบ้านให้ครบถ้วน');
        setCurrentStep(3);
        return;
      }

      const missingDocs = [];
      if (!photoPreview) missingDocs.push('รูปถ่ายหน้าตรง 2 นิ้ว');
      if (!idCardPreview) missingDocs.push('สำเนาบัตรประชาชน');
      if (missingDocs.length > 0) {
        setErrorMessage(`กรุณาแนบรูปเอกสารหลักฐานให้ครบทั้ง 2 รายการ (ยังขาด: ${missingDocs.join(', ')})`);
        setCurrentStep(4);
        return;
      }

      if (totalAmount > 0 && !slipPreview) {
        setErrorMessage('กรุณาแนบภาพสลิปหลักฐานการโอนเงิน (จำเป็นต้องอัปโหลดเพื่อยืนยันการสมัคร)');
        setCurrentStep(6);
        return;
      }

      const cleanLast4 = cleanCitizen.slice(-4);
      const chosenCallsign = callsignType === 'has' && callsign.trim() ? callsign.trim().toUpperCase() : '-';
      const effectivePrefix = prefix === 'อื่นๆ' ? customPrefix.trim() : prefix;
      const finalFullName = `${effectivePrefix} ${fullNameTh.trim()}`.trim();
      const finalRegisteredAddr = sameAsCurrent ? computedCurrentAddr : (computedRegAddr || computedCurrentAddr);

      // Calculate dates
      const nowDate = new Date();
      const thaiMonthsShort = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
      const startYearBe = currentYearBe;
      const startStr = `${String(nowDate.getDate()).padStart(2, '0')}-${String(nowDate.getMonth() + 1).padStart(2, '0')}-${startYearBe}`;
      const endStr =
        membershipType === '2'
          ? 'ตลอดชีพ'
          : membershipType === '1'
            ? 'กิตติมศักดิ์'
            : membershipType === '5'
              ? 'ตลอดการดำเนินงาน'
              : `${String(nowDate.getDate()).padStart(2, '0')}-${String(nowDate.getMonth() + 1).padStart(2, '0')}-${startYearBe + 5}`;

      // Upload attached images to Cloudinary ONLY NOW when user submits and confirms application!
      const resolveAttachmentUrl = async (blobVal, previewVal, fallbackDataUrl) => {
        const candidate = typeof previewVal === 'string' ? previewVal : (typeof fallbackDataUrl === 'string' ? fallbackDataUrl : null);
        if (!blobVal && !candidate) return null;
        if (!blobVal && candidate && candidate.startsWith('http')) return candidate;
        const uploadSource = blobVal || candidate;
        if (uploadSource) {
          try {
            const uploaded = await uploadToCloudinary(uploadSource);
            if (typeof uploaded === 'string' && uploaded.startsWith('http')) {
              return uploaded;
            }
          } catch (uploadErr) {
            console.warn('[RegisterModal] Attachment upload fallback:', uploadErr);
          }
        }
        return candidate;
      };

      const finalAvatar = await resolveAttachmentUrl(photoBlob, photoPreview, photoDataUrl);
      const finalIdCard = await resolveAttachmentUrl(idCardBlob, idCardPreview, idCardDataUrl);
      const finalSlip = slipPreview ? await resolveAttachmentUrl(slipBlob, slipPreview, slipDataUrl) : null;

      // Allocate official 6-digit Member ID atomically from central cloud ONLY AFTER all attachments succeed
      const allocatedMemberId = await consumeMemberIdAsync(membershipType);

      const safeDataUrl = (dataUrlVal, previewVal) => {
        if (typeof dataUrlVal === 'string' && dataUrlVal.startsWith('data:')) return dataUrlVal;
        if (typeof previewVal === 'string' && previewVal.startsWith('data:')) return previewVal;
        return null;
      };

      const newMemberRecord = {
        id: isUpgradingWebsiteMember && currentUser?.id ? currentUser.id : `mem-${Date.now()}`,
        accountType: 'association_member',
        isAssociationMember: true,
        callsign: chosenCallsign,
        callsignType: callsignType,
        callsignSubStatus: callsignType === 'has' ? callsignSubStatus : null,
        formerCallsign: callsignType === 'has' ? (callsignSubStatus === 'expired' ? callsign.trim().toUpperCase() : '-') : '-',
        username: chosenCallsign !== '-' ? chosenCallsign.toLowerCase() : phone.replace(/\D/g, ''),
        fullName: finalFullName,
        prefix: effectivePrefix,
        nameEnglish: fullNameEn.trim(),
        citizenId: cleanCitizen,
        last4Id: cleanLast4,
        citizenIssueDate: citizenIssueDate.trim() || '10/05/2569',
        citizenExpiryDate: citizenExpiryDate.trim() || '09/05/2579',
        birthDate: birthDate.trim() || `${String(birthDay || '1').padStart(2, '0')}/${String(birthMonth || '1').padStart(2, '0')}/${birthYearBe}`,
        age: calculatedAge || 1,
        gender: gender,
        maritalStatus: maritalStatus,
        postalCode: cleanPostal,
        province: currentAddrObj.province || '',
        district: currentAddrObj.district || '',
        subdistrict: currentAddrObj.subdistrict || '',
        phone: phone.trim(),
        email: email.trim(),
        lineId: lineId.trim(),
        memberId: allocatedMemberId,
        memberType: (selectedTier.name === 'สามัญราย 5 ปี' || selectedTier.name === 'สามัญ 5 ปี') ? 'สมาชิกสามัญ 5 ปี' : selectedTier.name,
        membershipTierKey: membershipType,
        startDate: startStr,
        endDate: endStr,
        registeredAddress: finalRegisteredAddr,
        currentAddress: computedCurrentAddr,
        deNetworkCode: null,
        radioStandby: '145.6750 MHz',
        memberStatus: 'รอตรวจสอบการสมัคร',
        role: 'member',
        isSuperAdmin: false,
        status: 'รอตรวจสอบ',
        avatar: finalAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
        avatarDataUrl: safeDataUrl(photoDataUrl, photoPreview),
        idCardSlip: finalIdCard,
        idCardDataUrl: safeDataUrl(idCardDataUrl, idCardPreview),
        houseSlip: null,
        houseDataUrl: null,
        transferSlip: finalSlip,
        slipDataUrl: safeDataUrl(slipDataUrl, slipPreview),
        registeredDate: `${nowDate.getDate()} ${thaiMonthsShort[nowDate.getMonth()]} ${currentYearBe}`,
        createdAt: nowDate.toISOString(),
        expiryAlert: 'ปกติ'
      };

      setNewRegisteredUser(newMemberRecord);
      setIsSuccess(true);

      // Save to central cloud storage immediately for real-time cross-device sync
      saveNewMemberToCentral(newMemberRecord).catch((err) => {
        console.warn('[MemberSync] Cloud save error:', err);
      });

      // Automatically notify Telegram group with attached photos
      sendNewApplicationToTelegram(newMemberRecord).catch((err) => {
        console.warn('[Telegram Application] Notification error:', err);
      });
    } catch (err) {
      console.error('[RegisterModal] Submit error:', err);
      setErrorMessage(`เกิดข้อผิดพลาดในการส่งใบสมัคร (${err?.message || 'โปรดลองใหม่อีกครั้ง'})`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinish = () => {
    if (newRegisteredUser) {
      onRegisterSuccess(newRegisteredUser);
    }
    setIsSuccess(false);
    setCurrentStep(1);
    onClose();
  };

  // Remaining steps counter
  const remainingSteps = totalSteps - currentStep;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 pt-[max(calc(env(safe-area-inset-top,0px)+12px),24px)] pb-4">
      <div 
        className="relative bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-300 overflow-hidden flex flex-col max-h-[94vh] animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
        style={{ fontFamily: "'Sarabun', 'Prompt', sans-serif" }}
      >
        
        {/* Official Formal Modal Header */}
        <div className="bg-gradient-to-r from-[#07192f] via-[#0c2746] to-[#07192f] text-white px-5 py-4 sm:px-6 sm:py-5 relative border-b-2 border-amber-400/80 shrink-0">
          <button
            onClick={() => {
              setCurrentStep(1);
              onClose();
            }}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
            title="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3.5">
            <AssociationLogo customUrl={defaultSettings?.customLogoUrl} className="w-11 h-11 sm:w-12 sm:h-12 rounded-full shrink-0 shadow-md" clickable={false} />
            <div className="min-w-0 pr-8">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-[11px] font-semibold tracking-wider text-amber-300 uppercase">
                  แบบคำขอสมัครสมาชิกอย่างเป็นทางการ (Official Application Form)
                </p>
                {applyForOther && (
                  <span className="text-[10.5px] font-bold bg-emerald-400 text-slate-950 px-2 py-0.5 rounded-full">
                    สมัครให้ผู้อื่น (ข้อมูลสมาชิกใหม่)
                  </span>
                )}
              </div>
              <h3 className="font-bold text-base sm:text-xl text-white leading-snug truncate">
                ใบสมัครสมาชิกสมาคมวิทยุสมัครเล่นสมิหลา จังหวัดสงขลา
              </h3>
              <p className="text-xs text-sky-200/90 font-mono mt-0.5 truncate">
                SAMILA AMATEUR RADIO ASSOCIATION OF SONGKHLA • CALLSIGN: HS9AS
              </p>
            </div>
          </div>
        </div>

        {/* ================= STEP PROGRESS & REMAINING COUNTER BAR ================= */}
        {!isSuccess && (
          <div className="bg-slate-50 border-b-2 border-slate-200 px-5 sm:px-6 py-3.5 shrink-0">
            {/* Step Counter Status Line */}
            <div className="flex items-center justify-between text-xs sm:text-sm mb-2.5 gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-6 h-6 rounded-full bg-[#0c2746] text-white text-xs font-bold flex items-center justify-center shadow-xs shrink-0">
                  {currentStep}
                </span>
                <span className="font-bold text-slate-900 truncate">
                  ส่วนที่ {currentStep} จาก {totalSteps} : <span className="text-sky-800">{stepTitles[currentStep - 1]}</span>
                </span>
              </div>

              {/* Remaining Counter Badge */}
              <div className="flex items-center gap-1.5 shrink-0">
                <span className={`px-3 py-0.5 rounded-full text-xs font-bold border ${
                  remainingSteps === 0
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : 'bg-white text-sky-900 border-slate-300'
                }`}>
                  {remainingSteps === 0 ? 'ขั้นตอนสุดท้าย' : `เหลืออีก ${remainingSteps} ส่วน`}
                </span>
              </div>
            </div>

            {/* Clean Progress Bar */}
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-[#0c2746] via-sky-600 to-emerald-600 transition-all duration-300 ease-out rounded-full"
                style={{ width: `${(currentStep / totalSteps) * 100}%` }}
              />
            </div>

              {/* Step Badges Row */}
            <div className="grid grid-cols-6 gap-1 sm:gap-1.5 mt-3">
              {stepShortTitles.map((title, idx) => {
                const stepNum = idx + 1;
                const isPassed = stepNum < currentStep;
                const isCurrent = stepNum === currentStep;

                return (
                  <button
                    key={stepNum}
                    type="button"
                    onClick={() => handleJumpToStep(stepNum)}
                    disabled={stepNum > currentStep}
                    className={`py-1.5 px-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition flex items-center justify-center gap-1 text-center truncate ${
                      isCurrent
                        ? 'bg-[#0c2746] text-white font-bold shadow-xs cursor-default'
                        : isPassed
                        ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-300 cursor-pointer'
                        : 'bg-white text-slate-400 cursor-not-allowed border border-slate-200'
                    }`}
                    title={title}
                  >
                    {isPassed ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <span className="shrink-0">{stepIcons[idx]}</span>
                    )}
                    <span className="hidden md:inline truncate">{title}</span>
                    <span className="md:hidden font-mono font-bold">{stepNum}</span>
                  </button>
                );
              })}
            </div>

            {/* Color Legend for Required (Red) vs Optional (Yellow) Fields */}
            <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-3.5 rounded-xs bg-rose-500 inline-block shrink-0" />
                  <span><strong className="text-rose-700">แถบสีแดง</strong> = ช่องบังคับกรอก (หายไปเมื่อกรอกครบ)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-3.5 rounded-xs bg-amber-400 inline-block shrink-0" />
                  <span><strong className="text-amber-700">แถบสีเหลือง</strong> = ช่องเพิ่มเติม (กรอกหรือไม่กรอกก็ได้)</span>
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Modal Body */}
        <div className="overflow-y-auto flex-1 p-4 sm:p-6 text-slate-800">
          
          {!isSuccess ? (
            <form onSubmit={handleSubmit} className="space-y-4">

              {/* Error Alert */}
              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span className="font-semibold">{errorMessage}</span>
                </div>
              )}

              {/* ================= STEP 1: สถานะสัญญาณเรียกขาน ================= */}
              {currentStep === 1 && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="p-5 bg-white rounded-xl border border-slate-300 space-y-4 shadow-2xs">
                    <div className="flex items-center justify-between border-b-2 border-slate-200 pb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#0c2746] text-white flex items-center justify-center font-bold text-sm shadow-xs">
                          1
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-slate-900">
                            ส่วนที่ 1 : สถานะสัญญาณเรียกขาน (Callsign Status)
                          </h4>
                          <p className="text-xs text-slate-600">
                            โปรดเลือกสถานะสัญญาณเรียกขานของท่านตามข้อมูลใบอนุญาต กสทช.
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-sky-900 bg-sky-50 px-3 py-1 rounded-md border border-sky-200 font-semibold">
                        กสทช. / HS9AS
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                      <label className={`p-4 rounded-xl border-2 flex items-start gap-3 cursor-pointer transition ${
                        callsignType === 'new' 
                          ? 'bg-sky-50/80 border-[#0c2746] font-bold text-slate-900 shadow-xs' 
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}>
                        <input
                          type="radio"
                          name="callsignType"
                          checked={callsignType === 'new'}
                          onChange={() => {
                            setCallsignType('new');
                            setCallsignSubStatus('');
                          }}
                          className="w-4 h-4 mt-0.5 text-sky-700 focus:ring-sky-600"
                        />
                        <div>
                          <span className="block text-sm font-bold text-slate-900">สมัครเพื่อขอรับสัญญาณเรียกขาน</span>
                          <span className="block text-xs text-slate-600 font-normal mt-0.5">(สอบผ่านแล้ว / ขอรับนามเรียกขานครั้งแรก)</span>
                        </div>
                      </label>

                      <label className={`p-4 rounded-xl border-2 flex items-start gap-3 cursor-pointer transition ${
                        callsignType === 'has' 
                          ? 'bg-sky-50/80 border-[#0c2746] font-bold text-slate-900 shadow-xs' 
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}>
                        <input
                          type="radio"
                          name="callsignType"
                          checked={callsignType === 'has'}
                          onChange={() => {
                            setCallsignType('has');
                            setCallsignSubStatus((prev) => prev || 'current');
                          }}
                          className="w-4 h-4 mt-0.5 text-sky-700 focus:ring-sky-600"
                        />
                        <div>
                          <span className="block text-sm font-bold text-slate-900">มีนามเรียกขานอยู่แล้ว</span>
                          <span className="block text-xs text-slate-600 font-normal mt-0.5">(กรณีมีนามเรียกขานปัจจุบัน หรือขาดอายุ)</span>
                        </div>
                      </label>
                    </div>

                    {callsignType === 'has' && (
                      <div className="pt-4 border-t border-slate-200 space-y-4 animate-in fade-in">
                        {/* Sub-question */}
                        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                          <label className="block text-sm font-bold text-slate-900">
                            สถานะนามเรียกขานของท่าน <span className="text-rose-600">*</span>
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <label className={`p-3.5 rounded-lg border-2 flex items-start gap-2.5 cursor-pointer transition ${
                              callsignSubStatus === 'current'
                                ? 'bg-emerald-50/60 border-emerald-600 text-slate-900 font-bold shadow-xs'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60'
                            }`}>
                              <input
                                type="radio"
                                name="callsignSubStatus"
                                value="current"
                                checked={callsignSubStatus === 'current'}
                                onChange={() => setCallsignSubStatus('current')}
                                className="w-4 h-4 mt-0.5 text-emerald-600 focus:ring-emerald-500"
                              />
                              <div>
                                <span className="block text-sm font-bold">
                                  นามเรียกขาน<span className="text-emerald-600">ปัจจุบัน</span>
                                </span>
                                <span className="block text-xs text-slate-600 font-normal">กรณีใช้งานปกติ ยังไม่ขาดอายุ</span>
                              </div>
                            </label>

                            <label className={`p-3.5 rounded-lg border-2 flex items-start gap-2.5 cursor-pointer transition ${
                              callsignSubStatus === 'expired'
                                ? 'bg-rose-50/70 border-rose-600 text-rose-950 font-bold shadow-xs'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60'
                            }`}>
                              <input
                                type="radio"
                                name="callsignSubStatus"
                                value="expired"
                                checked={callsignSubStatus === 'expired'}
                                onChange={() => setCallsignSubStatus('expired')}
                                className="w-4 h-4 mt-0.5 text-rose-600 focus:ring-rose-500"
                              />
                              <div>
                                <span className="block text-sm font-bold">
                                  นามเรียกขาน<span className="text-rose-600">ขาดอายุแล้ว</span>
                                </span>
                                <span className="block text-xs text-slate-600 font-normal">กรณีใบอนุญาตขาดอายุ / ขอคืนสัญญาณเดิม</span>
                              </div>
                            </label>
                          </div>
                        </div>

                        {/* Callsign Input */}
                        <div>
                          <label className="block text-sm font-bold text-slate-800 mb-1.5">
                            ระบุสัญญาณเรียกขานของท่าน (Callsign) <span className="text-rose-600">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="เช่น HS9XXX หรือ E26XXX"
                            value={callsign}
                            onChange={(e) => setCallsign(e.target.value.toUpperCase())}
                            className={`w-full px-3.5 py-2.5 border rounded-lg text-base font-mono font-bold uppercase focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none transition ${reqFieldClass(Boolean(callsign.trim()))}`}
                            autoFocus
                            required
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ================= STEP 2: ข้อมูลผู้สมัคร ================= */}
              {currentStep === 2 && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="p-5 bg-white rounded-xl border border-slate-300 space-y-5 shadow-2xs">
                    <div className="flex items-center justify-between border-b-2 border-slate-200 pb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#0c2746] text-white flex items-center justify-center font-bold text-sm shadow-xs">
                          2
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-slate-900">
                            ส่วนที่ 2 : ข้อมูลส่วนบุคคลผู้สมัคร (Personal Information)
                          </h4>
                          <p className="text-xs text-slate-600">
                            โปรดกรอกข้อมูลให้ตรงตามบัตรประจำตัวประชาชนเพื่อความถูกต้องในการออกเอกสารทางการ
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-rose-600 font-semibold">* จำเป็นต้องกรอก</span>
                    </div>

                    {/* Subsection 2.1: ชื่อ-นามสกุล */}
                    <div className="space-y-3.5">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider border-l-4 border-[#0c2746] pl-2.5">
                        2.1 ชื่อ - นามสกุลผู้สมัคร
                      </p>

                      <div className="grid grid-cols-12 gap-3.5">
                        <div className="col-span-12 sm:col-span-3">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            คำนำหน้าชื่อ
                          </label>
                          <select
                            value={prefix}
                            onChange={(e) => handlePrefixChange(e.target.value)}
                            className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none"
                          >
                            <option value="นาย">นาย</option>
                            <option value="นาง">นาง</option>
                            <option value="นางสาว">นางสาว</option>
                            <option value="ว่าที่ ร.ต.">ว่าที่ ร.ต.</option>
                            <option value="ร.ต.">ร.ต.</option>
                            <option value="พ.ต.">พ.ต.</option>
                            <option value="อื่นๆ">อื่นๆ</option>
                          </select>
                        </div>

                        {prefix === 'อื่นๆ' && (
                          <div className="col-span-12 sm:col-span-3">
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              ระบุคำนำหน้า <span className="text-rose-600">*</span>
                            </label>
                            <input
                              type="text"
                              value={customPrefix}
                              onChange={(e) => setCustomPrefix(e.target.value)}
                              placeholder="ระบุคำนำหน้า"
                              className={`w-full px-3 py-2.5 border rounded-lg text-sm focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none transition ${reqFieldClass(Boolean(customPrefix.trim()))}`}
                              required
                            />
                          </div>
                        )}

                        <div className={`col-span-12 ${prefix === 'อื่นๆ' ? 'sm:col-span-6' : 'sm:col-span-9'}`}>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            ชื่อ - นามสกุล (ภาษาไทย) <span className="text-rose-600">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="เช่น ทีป์ชลิต ทองจันทร์"
                            value={fullNameTh}
                            onChange={(e) => setFullNameTh(e.target.value)}
                            className={`w-full px-3 py-2.5 border rounded-lg text-sm focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none font-semibold transition ${reqFieldClass(Boolean(fullNameTh.trim()))}`}
                            required
                            autoFocus
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          First Name - Last Name (ภาษาอังกฤษ) <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="เช่น Theepchalit Thongjun"
                          value={fullNameEn}
                          onChange={(e) => setFullNameEn(e.target.value)}
                          className={`w-full px-3 py-2.5 border rounded-lg text-sm focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none font-mono transition ${reqFieldClass(Boolean(fullNameEn.trim()))}`}
                          required
                        />
                      </div>
                    </div>

                    {/* Divider */}
                    <hr className="border-slate-200" />

                    {/* Subsection 2.2: วันเกิด เพศ และสถานภาพสมรส (ย้ายมาอยู่ด้านบนข้อมูลบัตรประชาชน เพื่อคำนวณวันหมดอายุบัตรอัตโนมัติ) */}
                    <div className="space-y-3.5">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider border-l-4 border-[#0c2746] pl-2.5">
                        2.2 วันเกิด เพศ และสถานภาพสมรส
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
                        <div className="sm:col-span-5">
                          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                            <span>วัน / เดือน / ปีเกิด (พ.ศ.) <span className="text-rose-600">*</span></span>
                            <span className="text-[11px] text-sky-700 font-normal">ปฏิทิน พ.ศ.</span>
                          </label>
                          <BuddhistDatePicker
                            value={birthDate}
                            onChange={(val, meta) => {
                              setBirthDate(val);
                              if (meta) {
                                setBirthDay(String(meta.day));
                                setBirthMonth(String(meta.month));
                                setBirthYearBe(String(meta.yearBe));
                              }
                              syncAutoExpiry(val, citizenIssueDate);
                            }}
                            placeholder="เลือกวัน/เดือน/ปีเกิด (พ.ศ.)"
                            minYearBe={2460}
                            maxYearBe={currentYearBe - 7}
                            defaultViewYearBe={2535}
                            fieldTone={birthDate ? 'normal' : 'required'}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            อายุ (อัตโนมัติ)
                          </label>
                          <div className="px-3 py-2.5 bg-slate-100 border border-slate-300 rounded-lg text-sm font-bold text-slate-900 text-center font-mono">
                            {calculatedAge !== null ? `${calculatedAge} ปี` : '- ปี'}
                          </div>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                            <span>เพศ <span className="text-rose-600">*</span></span>
                          </label>
                          <select
                            value={gender}
                            onChange={(e) => setGender(e.target.value)}
                            className="w-full px-2.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none"
                            required
                          >
                            <option value="ชาย">ชาย</option>
                            <option value="หญิง">หญิง</option>
                          </select>
                        </div>

                        <div className="sm:col-span-3">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            สถานภาพสมรส <span className="text-rose-600">*</span>
                          </label>
                          <select
                            value={maritalStatus}
                            onChange={(e) => setMaritalStatus(e.target.value)}
                            className="w-full px-2.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none"
                            required
                          >
                            <option value="โสด">โสด</option>
                            <option value="สมรส">สมรส</option>
                            <option value="หย่าร้าง">หย่าร้าง</option>
                            <option value="อื่นๆ">อื่นๆ</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Divider */}
                    <hr className="border-slate-200" />

                    {/* Subsection 2.3: ข้อมูลบัตรประจำตัวประชาชน (อยู่ด้านล่าง 2.2 และคำนวณวันหมดอายุ 8 ปี / ตลอดชีพ 70 ปี+ อัตโนมัติ) */}
                    <div className="space-y-3.5">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider border-l-4 border-[#0c2746] pl-2.5">
                        2.3 ข้อมูลบัตรประจำตัวประชาชน
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                            <span>เลขประจำตัวประชาชน (13 หลัก) <span className="text-rose-600">*</span></span>
                            <span className={`text-[11px] font-mono font-bold ${citizenId.replace(/\D/g, '').length === 13 ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {citizenId.replace(/\D/g, '').length}/13
                            </span>
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="กรอกตัวเลข 13 หลัก"
                            value={citizenId}
                            onChange={(e) => setCitizenId(e.target.value.replace(/\D/g, '').slice(0, 13))}
                            className={`w-full px-3 py-2.5 border rounded-lg text-sm font-mono tracking-wider focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none transition ${reqFieldClass(citizenId.replace(/\D/g, '').length === 13)}`}
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                            <span>วันออกบัตรประชาชน <span className="text-rose-600">*</span></span>
                            <span className="text-[11px] text-sky-700 font-normal">พ.ศ.</span>
                          </label>
                          <BuddhistDatePicker
                            value={citizenIssueDate}
                            onChange={(val) => {
                              setCitizenIssueDate(val);
                              syncAutoExpiry(birthDate, val);
                            }}
                            placeholder="เลือกวันออกบัตร (พ.ศ.)"
                            minYearBe={2520}
                            maxYearBe={2575}
                            fieldTone={citizenIssueDate ? 'normal' : 'required'}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                            <span>วันบัตรหมดอายุ <span className="text-rose-600">*</span></span>
                            <span className={`text-[10.5px] font-semibold ${isExpiryAutoCalculated && citizenExpiryDate ? 'text-emerald-700' : 'text-sky-700 font-normal'}`}>
                              {isExpiryAutoCalculated && citizenExpiryDate ? 'อัตโนมัติ (แก้ไขได้)' : 'พ.ศ. / แก้ไขได้'}
                            </span>
                          </label>
                          <BuddhistDatePicker
                            value={citizenExpiryDate}
                            onChange={(val) => {
                              setCitizenExpiryDate(val);
                              setIsExpiryAutoCalculated(false);
                            }}
                            placeholder="คำนวณอัตโนมัติ (หรือเลือกเอง)"
                            minYearBe={2550}
                            maxYearBe={2590}
                            allowLifetimeBtn={true}
                            fieldTone={citizenExpiryDate ? 'normal' : 'required'}
                          />
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 leading-relaxed">
                        💡 <strong>คำนวณวันหมดอายุบัตรอัตโนมัติ:</strong> เมื่อกรอกวันเกิดและวันออกบัตร ระบบจะคำนวณวันหมดอายุตามมาตรฐาน 8 ปี (ก่อนวันเกิด 1 วัน) และกรณีอายุครบ 70 ปีบริบูรณ์ ณ วันออกบัตรจะตั้งเป็น <strong>ตลอดชีพ</strong> ให้อัตโนมัติ (ท่านสามารถคลิกแก้ไขให้ตรงตามหน้าบัตรจริงได้เสมอ)
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* ================= STEP 3: ที่อยู่และข้อมูลติดต่อ (แบบเลือกจังหวัด-อำเภอ-ตำบล + รหัสไปรษณีย์อัตโนมัติ) ================= */}
              {currentStep === 3 && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="p-5 bg-white rounded-xl border border-slate-300 space-y-5 shadow-2xs">
                    <div className="flex items-center justify-between border-b-2 border-slate-200 pb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#0c2746] text-white flex items-center justify-center font-bold text-sm shadow-xs">
                          3
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-slate-900">
                            ส่วนที่ 3 : ที่อยู่และข้อมูลการติดต่อ (Contact & Address)
                          </h4>
                          <p className="text-xs text-slate-600">
                            เลือกจังหวัด อำเภอ ตำบล ระบบจะแสดงรหัสไปรษณีย์ให้อัตโนมัติ
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-rose-600 font-semibold">* จำเป็นต้องกรอก</span>
                    </div>

                    {/* Subsection 3.1: ที่อยู่ปัจจุบัน (Structured Thai Address Picker) */}
                    <div className="space-y-3">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider border-l-4 border-[#0c2746] pl-2.5">
                        3.1 ที่อยู่ปัจจุบันที่สามารถติดต่อได้
                      </p>

                      <ThaiAddressPicker
                        label="ที่อยู่ปัจจุบัน"
                        value={currentAddrObj}
                        required={true}
                        showPostalField={true}
                        onChange={(updatedObj, formattedStr) => {
                          setCurrentAddrObj(updatedObj);
                          setCurrentAddress(formattedStr);
                          if (updatedObj.postalCode) {
                            setPostalCode(updatedObj.postalCode);
                          }
                        }}
                      />
                    </div>

                    {/* Divider */}
                    <hr className="border-slate-200" />

                    {/* Subsection 3.2: ช่องทางการติดต่อ */}
                    <div className="space-y-3.5">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider border-l-4 border-[#0c2746] pl-2.5">
                        3.2 ช่องทางการติดต่อ
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                            <span>เบอร์โทรศัพท์มือถือ (10 หลัก) <span className="text-rose-600">*</span></span>
                            <span className={`text-[11px] font-mono font-bold ${phone.replace(/\D/g, '').length === 10 ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {phone.replace(/\D/g, '').length}/10
                            </span>
                          </label>
                          <input
                            type="tel"
                            inputMode="numeric"
                            placeholder="เช่น 0937925665"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                            className={`w-full px-3 py-2.5 border rounded-lg text-sm font-mono font-bold tracking-wider text-slate-900 focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none transition ${reqFieldClass(phone.replace(/\D/g, '').length === 10)}`}
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            อีเมล (E-MAIL) <span className="text-amber-700 font-normal">(ถ้ามี)</span>
                          </label>
                          <input
                            type="email"
                            placeholder="example@mail.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className={`w-full px-3 py-2.5 border rounded-lg text-sm font-mono focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none transition ${OPT_FIELD_CLASS}`}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            LINE ID <span className="text-amber-700 font-normal">(ถ้ามี)</span>
                          </label>
                          <input
                            type="text"
                            placeholder="ไอดีไลน์"
                            value={lineId}
                            onChange={(e) => setLineId(e.target.value)}
                            className={`w-full px-3 py-2.5 border rounded-lg text-sm font-mono focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none transition ${OPT_FIELD_CLASS}`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Divider */}
                    <hr className="border-slate-200" />

                    {/* Subsection 3.3: ที่อยู่ตามทะเบียนบ้าน */}
                    <div className="space-y-3">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider border-l-4 border-[#0c2746] pl-2.5">
                        3.3 ที่อยู่ตามทะเบียนบ้าน
                      </p>

                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
                        <label className="flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-slate-800">
                          <input
                            type="checkbox"
                            checked={sameAsCurrent}
                            onChange={(e) => setSameAsCurrent(e.target.checked)}
                            className="w-4 h-4 text-sky-700 rounded focus:ring-sky-600"
                          />
                          <span>ที่อยู่ตามทะเบียนบ้าน เหมือนกับที่อยู่ปัจจุบันที่สามารถติดต่อได้</span>
                        </label>

                        {!sameAsCurrent && (
                          <div className="pt-3 border-t border-slate-200">
                            <ThaiAddressPicker
                              label="ระบุที่อยู่ตามทะเบียนบ้าน"
                              value={registeredAddrObj}
                              required={!sameAsCurrent}
                              showPostalField={true}
                              onChange={(updatedObj, formattedStr) => {
                                setRegisteredAddrObj(updatedObj);
                                setRegisteredAddress(formattedStr);
                              }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ================= STEP 4: แนบเอกสารหลักฐาน ================= */}
              {currentStep === 4 && (() => {
                const attachedCount = (photoPreview ? 1 : 0) + (idCardPreview ? 1 : 0);
                const allAttached = attachedCount === 2;
                return (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="p-5 bg-white rounded-xl border border-slate-300 space-y-5 shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-200 pb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#0c2746] text-white flex items-center justify-center font-bold text-sm shadow-xs">
                          4
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-slate-900">
                            ส่วนที่ 4 : แนบเอกสารหลักฐานประกอบการสมัคร (Document Attachments)
                          </h4>
                          <p className="text-xs text-slate-600">
                            แนบรูปถ่ายหน้าตรง และภาพถ่ายหน้าบัตรประชาชน (บังคับแนบครบทั้ง 2 รายการ)
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-300">
                        * บังคับแนบครบทั้ง 2 รายการ
                      </span>
                    </div>

                    {/* Attachment Progress Banner */}
                    <div className={`px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                      allAttached
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}>
                      <span className="flex items-center gap-1.5 font-semibold">
                        {allAttached ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>แนบเอกสารครบทั้ง 2/2 รายการแล้ว พร้อมดำเนินการต่อ</span>
                          </>
                        ) : (
                          <>
                            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>กรุณาแนบรูปเอกสารให้ครบทั้ง 2 รายการจึงจะสามารถไปขั้นตอนถัดไปได้</span>
                          </>
                        )}
                      </span>
                      <span className={`font-mono font-bold px-2 py-0.5 rounded-md text-[11px] shrink-0 ${
                        allAttached ? 'bg-emerald-200/80 text-emerald-900' : 'bg-amber-200/80 text-amber-900'
                      }`}>
                        {attachedCount}/2
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Photo 2 Inch (สัดส่วน 4 x 5.2 ซม. พร้อมระบบย่อ-ขยายและปรับตำแหน่งก่อนยืนยัน) */}
                      <div className={`p-4 rounded-xl text-center flex flex-col items-center justify-between border-2 border-dashed transition ${
                        photoPreview ? 'bg-emerald-50/60 border-emerald-400' : 'bg-rose-50/40 border-rose-400 border-l-4 border-l-rose-500'
                      }`}>
                        <div>
                          <p className="text-xs sm:text-sm font-bold text-slate-900">
                            รูปถ่ายหน้าตรง 2 นิ้ว <span className="text-rose-600">*</span>
                          </p>
                          <p className="text-[11px] text-slate-600 mb-2">
                            (สัดส่วน 4 × 5.2 ซม. • ปรับย่อ-ขยายจัดกรอบได้ก่อนยืนยัน)
                          </p>
                        </div>

                        {photoPreview ? (
                          <div className="relative mb-2.5">
                            <img
                              src={photoPreview}
                              alt="Member 2-Inch Photo"
                              className="w-[72px] h-[94px] object-cover rounded-md border-2 border-emerald-500 shadow-sm bg-white"
                            />
                            <span className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-white p-0.5 rounded-full shadow">
                              <Check className="w-3 h-3" />
                            </span>
                          </div>
                        ) : (
                          <div className="w-[72px] h-[94px] bg-white rounded-md border border-rose-300 flex flex-col items-center justify-center text-rose-400 mb-2.5 gap-1">
                            <ImageIcon className="w-6 h-6" />
                            <span className="text-[9px] font-mono font-bold text-rose-500">2 นิ้ว</span>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          <label className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer shadow-2xs transition ${
                            photoPreview
                              ? 'bg-white hover:bg-emerald-50 border border-emerald-400 text-emerald-800'
                              : 'bg-sky-700 hover:bg-sky-800 text-white'
                          }`}>
                            <span>{photoPreview ? '✓ เปลี่ยนรูปใหม่' : '+ เลือกรูปถ่าย 2 นิ้ว (บังคับ)'}</span>
                            <input type="file" accept="image/*" className="hidden" onChange={handleSelectPortraitPhoto} />
                          </label>

                          {photoPreview && (
                            <button
                              type="button"
                              onClick={() => {
                                setRawPhotoForCrop(rawPhotoForCrop || photoPreview);
                                setCropModalOpen(true);
                              }}
                              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 transition cursor-pointer"
                              title="ปรับตำแหน่งและย่อ-ขยายภาพให้ได้สัดส่วน 2 นิ้ว"
                            >
                              ปรับขนาด/ย่อขยาย
                            </button>
                          )}
                        </div>
                      </div>

                      {/* ID Card Copy */}
                      <div className={`p-4 rounded-xl text-center flex flex-col items-center justify-between border-2 border-dashed transition ${
                        idCardPreview ? 'bg-emerald-50/60 border-emerald-400' : 'bg-rose-50/40 border-rose-400 border-l-4 border-l-rose-500'
                      }`}>
                        <div>
                          <p className="text-xs font-bold text-slate-800">
                            ภาพถ่ายหน้าบัตรประชาชน <span className="text-rose-600">*</span>
                          </p>
                          <p className="text-[10px] text-slate-500 mb-2">(ภาพถ่ายชัดเจน เห็นข้อมูลครบถ้วน)</p>
                        </div>

                        {idCardPreview ? (
                          <div className="relative mb-2">
                            <img src={idCardPreview} alt="ID Card" className="w-24 h-16 object-cover rounded-md border border-emerald-400 shadow-sm" />
                            <span className="absolute -top-1 -right-1 bg-emerald-500 text-white p-0.5 rounded-full">
                              <Check className="w-3 h-3" />
                            </span>
                          </div>
                        ) : (
                          <div className="w-24 h-16 bg-white rounded-md border border-rose-200 flex items-center justify-center text-rose-400 mb-2">
                            <CreditCard className="w-6 h-6" />
                          </div>
                        )}

                        <label className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer shadow-2xs transition ${
                          idCardPreview
                            ? 'bg-white hover:bg-emerald-50 border border-emerald-400 text-emerald-800'
                            : 'bg-sky-700 hover:bg-sky-800 text-white'
                        }`}>
                          <span>{idCardPreview ? '✓ แนบแล้ว (เปลี่ยนไฟล์)' : '+ แนบภาพหน้าบัตร (บังคับ)'}</span>
                          <input type="file" accept="image/*" className="hidden" onChange={(e) => { setErrorMessage(''); handleFileChange(e, setIdCardPreview, setIdCardDataUrl, setIdCardBlob); }} />
                        </label>
                      </div>
                    </div>

                    <div className="px-3.5 py-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-sky-700 shrink-0" />
                      <span>
                        <strong>ความปลอดภัยของข้อมูล:</strong> รูปถ่ายและภาพบัตรประชาชนที่เลือกจะถูกแสดงตัวอย่างในเครื่องของท่านก่อน และจะถูกส่งบันทึกเข้าสู่ระบบฐานข้อมูลสมาคมฯ <strong>เฉพาะเมื่อท่านกด “ส่งเอกสารและยืนยันการสมัคร” ในขั้นตอนสุดท้ายเท่านั้น</strong>
                      </span>
                    </div>
                  </div>
                </div>
                );
              })()}

              {/* ================= STEP 5: เลือกประเภทสมาชิก (แยกหน้าชัดเจนก่อนเข้าหน้าโอนเงิน) ================= */}
              {currentStep === 5 && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="p-5 bg-white rounded-xl border border-slate-300 space-y-5 shadow-2xs">
                    <div className="flex items-center justify-between border-b-2 border-slate-200 pb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#0c2746] text-white flex items-center justify-center font-bold text-sm shadow-xs">
                          5
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-slate-900">
                            ส่วนที่ 5 : เลือกประเภทสมาชิกสมาคม (Membership Type)
                          </h4>
                          <p className="text-xs text-slate-600">
                            โปรดเลือกประเภทสมาชิกที่ต้องการ จากนั้นกด “ถัดไป” เพื่อดำเนินการโอนชำระค่าบำรุงและแนบสลิป
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Subsection 5.1 */}
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider border-l-4 border-[#0c2746] pl-2.5">
                      เลือกประเภทสมาชิก (4 ประเภท)
                    </p>

                    {/* Membership Type Radio */}
                    <div className="space-y-2.5 text-sm">
                      {Object.entries(membershipPrices).map(([key, item]) => (
                        <label
                          key={key}
                          className={`p-3.5 rounded-xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer transition ${
                            membershipType === key
                              ? 'bg-sky-50/90 border-[#0c2746] text-sky-950 font-bold shadow-xs'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="radio"
                              name="membershipType"
                              value={key}
                              checked={membershipType === key}
                              onChange={() => setMembershipType(key)}
                              className="w-4 h-4 text-sky-700 focus:ring-sky-600"
                            />
                            <span className="inline-flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-900 font-mono text-xs font-bold border border-sky-300">
                                รหัสขึ้นต้น {item.code}
                              </span>
                              <span className="text-sm sm:text-base">{item.name}</span>
                            </span>
                          </div>
                          <span className={`text-xs sm:text-sm font-semibold sm:text-right ${item.fee > 0 ? 'text-sky-900' : 'text-emerald-700'}`}>
                            {item.text}
                          </span>
                        </label>
                      ))}

                      <div className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs sm:text-sm text-slate-700 mt-2">
                        <span>รหัสสมาชิก 6 หลักที่จะได้รับโดยประมาณ:</span>
                        <strong className="font-mono text-sky-900 text-base font-extrabold">
                          #{peekNextMemberId(membershipType)}
                        </strong>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs sm:text-sm text-amber-950 flex items-center justify-between gap-2">
                      <span>
                        ประเภทที่เลือก: <strong>{selectedTier.name}</strong>
                      </span>
                      <span className="font-mono font-extrabold text-base text-sky-900">
                        {totalAmount > 0 ? `ค่าบำรุง ${totalAmount.toLocaleString()} บาท` : 'ฟรี (0 บาท)'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* ================= STEP 6: หน้าโอนชำระค่าบำรุง & แนบสลิปสีแดงโดดเด่น + ยืนยันการสมัคร ================= */}
              {currentStep === 6 && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="p-5 bg-white rounded-xl border border-slate-300 space-y-5 shadow-2xs">
                    <div className="flex items-center justify-between border-b-2 border-slate-200 pb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                          6
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-slate-900">
                            ส่วนที่ 6 : ชำระค่าบำรุงสมาคม & แนบสลิปการโอนเงิน (Payment & Confirm)
                          </h4>
                          <p className="text-xs text-slate-600">
                            โอนชำระเข้าบัญชีสมาคมฯ แนบหลักฐานการโอน และตรวจสอบข้อมูลก่อนกดส่งใบสมัคร
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Bank Transfer Box & Prominent RED Transfer Slip Upload Box */}
                    {totalAmount > 0 ? (
                      <div className="space-y-4">
                        <div className="p-4 sm:p-5 bg-gradient-to-br from-[#06182c] to-[#0a2544] text-white rounded-2xl shadow-md space-y-3 border border-sky-800/80">
                          <div className="flex items-center justify-between border-b border-sky-900 pb-2.5">
                            <div className="flex items-center gap-2.5">
                              <div className="w-9 h-9 rounded-lg bg-sky-500/20 border border-sky-400/30 flex items-center justify-center font-bold text-sky-300 text-xs">
                                KTB
                              </div>
                              <div>
                                <p className="text-sm font-bold text-white">บัญชีสมาคมวิทยุสมัครเล่นสมิหลาจังหวัดสงขลา</p>
                                <p className="text-xs text-sky-300">ธนาคารกรุงไทย (Krungthai Bank) — ชำระเข้าบัญชีนี้เท่านั้น</p>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-[11px] text-slate-300">ยอดชำระรวม:</span>
                              <p className="text-lg font-mono font-extrabold text-amber-400">
                                {totalAmount.toLocaleString()} บาท
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                            <div className="sm:col-span-8 space-y-1">
                              <p className="text-xs sm:text-sm text-slate-200">
                                ชื่อบัญชี: <strong className="text-white">สมาคมวิทยุสมัครเล่นสมิหลาจังหวัดสงขลา</strong>
                              </p>
                              <div className="flex items-center gap-2">
                                <span className="text-xs sm:text-sm text-slate-300">เลขที่บัญชี:</span>
                                <span className="text-lg font-mono font-extrabold tracking-widest text-sky-200">
                                  9013394310
                                </span>
                              </div>
                            </div>

                            <div className="sm:col-span-4 flex justify-end">
                              <button
                                type="button"
                                onClick={handleCopyBankAccount}
                                className="w-full sm:w-auto px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow"
                              >
                                {copiedBank ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                                <span>{copiedBank ? 'คัดลอกเลขบัญชีแล้ว!' : 'คัดลอกเลขบัญชี'}</span>
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* PROMINENT RED Upload Transfer Slip Box (สีแดงโดดเด่นเพื่อเห็นชัดว่าต้องแนบสลิป) */}
                        <div className={`p-4 sm:p-5 rounded-2xl border-2 transition shadow-sm ${
                          slipPreview 
                            ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-200' 
                            : 'bg-red-50 border-red-600 ring-4 ring-red-200/80'
                        }`}>
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div className="flex items-center gap-2.5">
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-xs shrink-0 ${
                                slipPreview ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white animate-pulse'
                              }`}>
                                <Upload className="w-5 h-5" />
                              </div>
                              <div>
                                <h5 className={`text-sm sm:text-base font-extrabold flex items-center gap-1.5 flex-wrap ${
                                  slipPreview ? 'text-emerald-950' : 'text-red-800'
                                }`}>
                                  <span>แนบสลิปหลักฐานการโอนเงิน</span>
                                  <span className={slipPreview ? 'text-emerald-700' : 'text-red-600'}>
                                    * (จำเป็นต้องแนบสลิปโอนเงิน)
                                  </span>
                                </h5>
                                <p className={`text-xs mt-0.5 ${slipPreview ? 'text-emerald-800' : 'text-red-700 font-medium'}`}>
                                  เมื่อโอนเงินเข้าบัญชีสมาคมฯ ด้านบนเรียบร้อยแล้ว กรุณาแนบภาพสลิปเพื่อยืนยันการโอนสิทธิ์การสมัคร
                                </p>
                              </div>
                            </div>
                            <span className={`text-xs px-3 py-1 rounded-full font-extrabold shrink-0 ${
                              slipPreview 
                                ? 'bg-emerald-200 text-emerald-900 border border-emerald-400' 
                                : 'bg-red-600 text-white shadow-sm animate-pulse'
                            }`}>
                              {slipPreview ? '✓ แนบสลิปแล้ว' : '! ยังไม่ได้แนบสลิป'}
                            </span>
                          </div>

                          {slipPreview ? (
                            <div className="mt-3 p-3 bg-white rounded-xl border-2 border-emerald-300 flex items-center justify-between gap-3 shadow-2xs">
                              <div className="flex items-center gap-3 min-w-0">
                                <img 
                                  src={slipPreview} 
                                  alt="Transfer Slip Preview" 
                                  className="w-16 h-20 object-cover rounded-lg border border-slate-300 shadow-xs shrink-0" 
                                />
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-emerald-800 flex items-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <span>แนบภาพสลิปการโอนเงินเรียบร้อยแล้ว</span>
                                  </p>
                                  <p className="text-xs text-slate-600 mt-0.5">
                                    ภาพสลิปจะถูกบันทึกและส่งเข้ากลุ่ม Telegram สมาคมฯ เมื่อกดส่งเอกสารด้านล่าง
                                  </p>
                                </div>
                              </div>
                              <label className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 rounded-xl text-xs font-bold cursor-pointer transition shadow-2xs shrink-0">
                                <span>เปลี่ยนภาพสลิป</span>
                                <input type="file" accept="image/*" className="hidden" onChange={(e) => { setErrorMessage(''); handleFileChange(e, setSlipPreview, setSlipDataUrl, setSlipBlob); }} />
                              </label>
                            </div>
                          ) : (
                            <label className="mt-2 w-full flex flex-col items-center justify-center p-5 sm:p-6 border-2 border-dashed border-red-500 bg-white hover:bg-red-100/50 rounded-xl cursor-pointer transition group shadow-xs">
                              <div className="w-12 h-12 rounded-full bg-red-600 text-white flex items-center justify-center mb-2.5 group-hover:scale-110 transition shadow-md">
                                <Upload className="w-6 h-6" />
                              </div>
                              <p className="text-sm sm:text-base font-extrabold text-red-700 group-hover:text-red-800 transition text-center">
                                คลิกที่นี่เพื่อแนบภาพสลิปหลักฐานการโอนเงิน (บังคับแนบรูป) *
                              </p>
                              <p className="text-xs text-red-600/90 mt-1 text-center font-medium">
                                รองรับไฟล์ภาพ JPG, PNG หรือเลือกสลิปจากอัลบั้มรูปในมือถือของท่าน
                              </p>
                              <input type="file" accept="image/*" className="hidden" onChange={(e) => { setErrorMessage(''); handleFileChange(e, setSlipPreview, setSlipDataUrl, setSlipBlob); }} />
                            </label>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-emerald-50 border-2 border-emerald-300 flex items-center gap-3">
                        <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0" />
                        <div>
                          <p className="text-sm font-bold text-emerald-950">
                            ประเภทสมาชิก “{selectedTier.name}” ไม่ต้องชำระค่าบำรุง (ฟรี)
                          </p>
                          <p className="text-xs text-emerald-800 mt-0.5">
                            ท่านสามารถตรวจสอบสรุปข้อมูลด้านล่างและกดปุ่ม “ส่งเอกสารและยืนยันการสมัคร” ได้ทันที
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Divider */}
                    <hr className="border-slate-200" />

                    {/* Summary Quick Card before Final Submit */}
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs sm:text-sm space-y-2">
                      <div className="flex items-center gap-1.5 text-slate-800 font-bold mb-1">
                        <Sparkles className="w-4 h-4 text-amber-500" />
                        <span>สรุปข้อมูลใบสมัครของท่านก่อนยืนยันส่ง:</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm text-slate-700">
                        <div>ชื่อ-สกุล: <strong className="text-slate-900">{prefix === 'อื่นๆ' ? customPrefix : prefix} {fullNameTh || '-'}</strong></div>
                        <div>Name (EN): <strong className="text-slate-900 font-mono">{fullNameEn || '-'}</strong></div>
                        <div>Callsign: <strong className="text-sky-800 font-mono">{callsignType === 'has' && callsign ? `${callsign} (${callsignSubStatus === 'expired' ? 'ขาดอายุ' : 'ปัจจุบัน'})` : 'ขอรับใหม่'}</strong></div>
                        <div>เลขบัตรประชาชน: <strong className="font-mono text-slate-900">{citizenId || '-'}</strong></div>
                        <div>เบอร์โทร: <strong className="font-mono text-slate-900">{phone || '-'}</strong></div>
                        <div>ประเภทสมาชิก: <strong className="text-slate-900">{selectedTier.name}</strong></div>
                        <div className="sm:col-span-2">ที่อยู่: <strong className="text-slate-900">{formatStructuredThaiAddress(currentAddrObj) || currentAddress || '-'} {currentAddrObj.postalCode || postalCode}</strong></div>
                        <div>ยอดชำระ: <strong className="text-emerald-700 font-bold">{totalAmount > 0 ? `${totalAmount.toLocaleString()} บาท` : 'ฟรี (0 บาท)'}</strong></div>
                      </div>
                    </div>

                    {/* Declaration */}
                    <div className="pt-1">
                      <p className="text-xs text-slate-600 leading-relaxed text-justify">
                        ข้าพเจ้าขอรับรองว่าข้อความข้างต้นกับเอกสารที่แนบมาเป็นความจริงทุกประการ ยินยอมให้ข้อมูลและสมาคมเก็บรักษาเอกสารไว้เพื่อประกอบการรับสมัครสมาชิก จะปฏิบัติตามกฎข้อบังคับและระเบียบของสมาคมฯ ทุกประการ
                      </p>
                    </div>

                  </div>
                </div>
              )}

              {/* ================= STEPPER NAVIGATION BUTTONS ================= */}
              <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-200">
                
                {/* Back / Cancel Button */}
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={handlePrevStep}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs sm:text-sm transition cursor-pointer flex items-center gap-1.5 border border-slate-300 shadow-2xs"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>ย้อนกลับ</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentStep(1);
                      onClose();
                    }}
                    className="px-4 py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                )}

                {/* Remaining Counter Helper (Center) */}
                <span className="hidden sm:inline-block text-[11px] text-slate-400 font-mono">
                  หน้า {currentStep} / {totalSteps} {remainingSteps > 0 ? `(เหลืออีก ${remainingSteps} หน้า)` : '(ขั้นตอนสุดท้าย)'}
                </span>

                {/* Next / Submit Button */}
                {currentStep < totalSteps ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="px-6 py-2.5 bg-sky-700 hover:bg-sky-800 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md hover:shadow-lg transition cursor-pointer flex items-center gap-2"
                  >
                    <span>ถัดไป →</span>
                    <span className="text-[10px] bg-sky-900/60 text-sky-200 px-1.5 py-0.5 rounded-full font-mono">
                      เหลือ {remainingSteps} หน้า
                    </span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md hover:shadow-lg transition cursor-pointer flex items-center gap-2 ${
                      isSubmitting ? 'opacity-70 cursor-not-allowed' : ''
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>กำลังส่งเอกสารและบันทึกข้อมูล...</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        <span>ส่งเอกสารและยืนยันการสมัคร ✓</span>
                      </>
                    )}
                  </button>
                )}
              </div>

            </form>
          ) : (
            /* ================= SUCCESS CONFIRMATION SCREEN ================= */
            <div className="py-6 text-center space-y-4 animate-in fade-in">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                  ยื่นใบสมัครสมาชิกสมาคมสำเร็จแล้ว!
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-md mx-auto">
                  สมาคมวิทยุสมัครเล่นสมิหลาจังหวัดสงขลา ได้รับข้อมูลและเอกสารหลักฐานของท่านเรียบร้อยแล้ว
                </p>
              </div>

              {newRegisteredUser && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-left max-w-md mx-auto space-y-2 text-xs shadow-2xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">รหัสสมาชิกที่ออกให้:</span>
                    <span className="font-mono font-bold text-sky-800 text-sm">{newRegisteredUser.memberId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">ชื่อ-สกุล:</span>
                    <span className="font-bold text-slate-900">{newRegisteredUser.fullName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">สัญญาณเรียกขาน:</span>
                    <span className="font-mono font-bold text-amber-700">
                      {newRegisteredUser.callsign !== '-' ? newRegisteredUser.callsign : 'รอขอรับจาก กสทช.'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">ประเภทสมาชิก:</span>
                    <span className="text-slate-800">{newRegisteredUser.memberType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">ระยะเวลาสมาชิกภาพ:</span>
                    <span className="font-mono text-slate-700">{newRegisteredUser.startDate} ถึง {newRegisteredUser.endDate}</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-200">
                    <span className="text-slate-500">สถานะคำขอ:</span>
                    <span className="text-amber-700 font-semibold">ส่งเอกสารเรียบร้อย (รอตรวจสอบรับรอง)</span>
                  </div>
                </div>
              )}

              <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                ท่านสามารถเข้าสู่ระบบเพื่อดูสถานะ และขอรับ "หนังสือรับรองสถานะการเป็นสมาชิก" เพื่อนำไปยื่นขอนามเรียกขานกับ กสทช. ได้ทันที
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenReceipt && newRegisteredUser) {
                      onOpenReceipt(newRegisteredUser);
                    }
                    handleFinish();
                  }}
                  className="w-full sm:w-auto px-5 py-3 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <Receipt className="w-4 h-4 text-emerald-200" />
                  <span>ดาวน์โหลดใบเสร็จรับเงิน (e-Receipt)</span>
                </button>

                <button
                  onClick={handleFinish}
                  className="w-full sm:w-auto px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition cursor-pointer"
                >
                  {applyForOther ? 'เสร็จสิ้น / ปิดหน้าต่าง' : 'เข้าสู่ระบบด้วยบัญชีที่สมัครทันที'}
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Developer Credit Signature on bottom */}
        <div className="shrink-0">
          <DeveloperCredit variant="light" />
        </div>

      </div>

      {/* Interactive 2-Inch Portrait Photo Cropper Modal (ปรับย่อ-ขยายและจัดกรอบสัดส่วน 2 นิ้ว) */}
      <PhotoCropModal
        isOpen={cropModalOpen}
        imageSrc={rawPhotoForCrop}
        onClose={() => setCropModalOpen(false)}
        onConfirmCrop={({ dataUrl, blob }) => {
          setPhotoPreview(dataUrl);
          setPhotoDataUrl(dataUrl);
          setPhotoBlob(blob);
          setErrorMessage('');
        }}
      />
    </div>
  );
}
