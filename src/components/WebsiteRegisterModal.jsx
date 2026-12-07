import React, { useState, useRef } from 'react';
import {
  X,
  UserPlus,
  User,
  Phone,
  CreditCard,
  Radio,
  Camera,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Image as ImageIcon,
} from 'lucide-react';
import AssociationLogo from './AssociationLogo';
import DeveloperCredit from './DeveloperCredit';
import { compressAvatarImage } from './EditProfileModal';
import { uploadToCloudinary, extractPublicIdFromUrl } from '../utils/cloudinaryUtils';
import { saveNewMemberToCentral } from '../utils/memberSyncUtils';

export default function WebsiteRegisterModal({
  isOpen,
  onClose,
  onRegisterSuccess,
  settings,
  membersList = [],
}) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [citizenId, setCitizenId] = useState('');
  const [callsign, setCallsign] = useState('');

  const [photoPreview, setPhotoPreview] = useState('');
  const [photoBlob, setPhotoBlob] = useState(null);
  const [photoSizeKb, setPhotoSizeKb] = useState(null);
  const [isCompressing, setIsCompressing] = useState(false);

  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage('');
    setIsCompressing(true);
    try {
      const result = await compressAvatarImage(file, 30, 360, 360);
      setPhotoPreview(result.dataUrl);
      setPhotoBlob(result.blob);
      setPhotoSizeKb(result.sizeKb);
    } catch (err) {
      console.error('[WebsiteRegisterModal] Photo compression error:', err);
      setErrorMessage('ไม่สามารถอ่านไฟล์รูปถ่ายได้ กรุณาลองเลือกไฟล์ใหม่อีกครั้ง');
    } finally {
      setIsCompressing(false);
      e.target.value = '';
    }
  };

  const resetForm = () => {
    setFullName('');
    setPhone('');
    setCitizenId('');
    setCallsign('');
    setPhotoPreview('');
    setPhotoBlob(null);
    setPhotoSizeKb(null);
    setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMessage('');

    const trimmedName = fullName.trim();
    const cleanPhone = phone.replace(/\D/g, '');
    const cleanCitizen = citizenId.replace(/\D/g, '');
    const cleanCallsign = callsign.trim().toUpperCase();

    if (!trimmedName) {
      setErrorMessage('กรุณากรอกชื่อและนามสกุลของท่าน');
      return;
    }
    if (!cleanPhone || cleanPhone.length !== 10) {
      setErrorMessage('กรุณากรอกเบอร์โทรศัพท์มือถือ 10 หลักให้ครบถ้วน (ตัวเลขเท่านั้น)');
      return;
    }
    if (!cleanCitizen || cleanCitizen.length !== 13) {
      setErrorMessage('กรุณากรอกเลขประจำตัวประชาชน 13 หลักให้ครบถ้วน (ตัวเลขเท่านั้น)');
      return;
    }
    if (!photoPreview) {
      setErrorMessage('กรุณาแนบรูปถ่ายของท่านเพื่อใช้เป็นข้อมูลประจำตัวสมาชิกเว็บไซต์');
      return;
    }

    // Check duplicates in existing database
    if (Array.isArray(membersList) && membersList.length > 0) {
      const dupCitizen = membersList.find(
        (m) => String(m.citizenId || '').replace(/\D/g, '') === cleanCitizen
      );
      if (dupCitizen) {
        setErrorMessage(
          `เลขบัตรประชาชนนี้ลงทะเบียนไว้ในระบบแล้ว กรุณาปิดหน้านี้แล้วเข้าสู่ระบบด้วยเบอร์โทร/นามเรียกขาน และรหัสผ่านเลขท้ายบัตร 4 ตัว (${cleanCitizen.slice(-4)})`
        );
        return;
      }

      const dupPhone = membersList.find((m) => {
        const mPhone = String(m.phone || '').replace(/\D/g, '');
        return mPhone.length >= 9 && mPhone === cleanPhone;
      });
      if (dupPhone) {
        setErrorMessage(
          `เบอร์โทรศัพท์ ${phone.trim()} นี้ถูกลงทะเบียนในระบบแล้ว ท่านสามารถใช้เบอร์นี้เข้าสู่ระบบได้ทันที`
        );
        return;
      }
    }

    setIsSubmitting(true);
    try {
      let finalAvatarUrl = photoPreview;
      let avatarPublicId = '';

      if (photoBlob) {
        try {
          const uploadedUrl = await uploadToCloudinary(photoBlob, { folder: 'samila_hs9as_avatars' });
          if (typeof uploadedUrl === 'string' && uploadedUrl.startsWith('http')) {
            finalAvatarUrl = uploadedUrl;
            avatarPublicId = extractPublicIdFromUrl(uploadedUrl) || '';
          }
        } catch (uploadErr) {
          console.warn('[WebsiteRegisterModal] Cloudinary upload fallback:', uploadErr);
        }
      }

      const nowDate = new Date();
      const thaiMonthsShort = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
      const currentYearBe = nowDate.getFullYear() + 543;
      const last4 = cleanCitizen.slice(-4);
      const chosenCallsign = cleanCallsign || '-';

      const newWebMember = {
        id: `web-${Date.now()}`,
        accountType: 'website_member',
        isAssociationMember: false,
        callsign: chosenCallsign,
        username: chosenCallsign !== '-' ? chosenCallsign.toLowerCase() : cleanPhone,
        fullName: trimmedName,
        phone: phone.trim(),
        citizenId: cleanCitizen,
        last4Id: last4,
        memberId: '-',
        memberType: 'สมาชิกเว็บไซต์',
        startDate: `${String(nowDate.getDate()).padStart(2, '0')}-${String(nowDate.getMonth() + 1).padStart(2, '0')}-${currentYearBe}`,
        endDate: '-',
        registeredAddress: '',
        currentAddress: '',
        postalCode: '',
        deNetworkCode: null,
        radioStandby: '145.6750 MHz',
        memberStatus: 'สมาชิกเว็บไซต์ (ยังไม่สมัครสมาคม)',
        role: 'member',
        isSuperAdmin: false,
        status: 'สมาชิกเว็บไซต์',
        avatar: finalAvatarUrl,
        avatarPublicId,
        registeredDate: `${nowDate.getDate()} ${thaiMonthsShort[nowDate.getMonth()]} ${currentYearBe}`,
        createdAt: nowDate.toISOString(),
        expiryAlert: 'ปกติ',
      };

      // Sync to central cloud DB
      saveNewMemberToCentral(newWebMember).catch((err) => {
        console.warn('[WebsiteRegisterModal] Cloud save error:', err);
      });

      resetForm();
      onRegisterSuccess(newWebMember);
      onClose();
    } catch (err) {
      console.error('[WebsiteRegisterModal] Submit error:', err);
      setErrorMessage('เกิดข้อผิดพลาดในการลงทะเบียน กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsSubmitting(false);
    }
  };

  const cleanCitizenDigits = citizenId.replace(/\D/g, '');

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 pt-[max(calc(env(safe-area-inset-top,0px)+12px),24px)] pb-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Formal Header */}
        <div className="bg-gradient-to-r from-[#012a4a] via-[#01497c] to-[#013a63] text-white p-5 relative border-b border-cyan-400/40 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
            title="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 pr-8">
            <AssociationLogo customUrl={settings?.customLogoUrl} className="w-11 h-11 rounded-full shrink-0 shadow-md" clickable={false} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base sm:text-lg text-white leading-tight">
                  ลงทะเบียนสมาชิกเว็บไซต์
                </h3>
                <span className="text-[10px] font-bold bg-emerald-400 text-slate-950 px-2 py-0.5 rounded-full">
                  ฟรี ไม่มีค่าใช้จ่าย
                </span>
              </div>
              <p className="text-xs text-cyan-200 mt-0.5">
                ลงทะเบียนเพื่อเข้าชมข้อมูลเว็บไซต์ {settings?.associationNameTh || 'สมาคมวิทยุสมัครเล่นสมิหลาจังหวัดสงขลา'}
              </p>
            </div>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-5 sm:p-6 space-y-4 text-slate-800">
          {/* Info Banner */}
          <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl text-xs text-sky-900 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              เมื่อลงทะเบียนเว็บไซต์เรียบร้อยแล้ว ท่านสามารถเข้าชมเว็บไซต์ได้ทันทีโดยไม่มีค่าใช้จ่าย และหากสนใจเป็นสมาชิกสมาคมฯ สามารถกดปุ่ม <strong>“สมัครสมาชิกสมาคม”</strong> ด้านบนขวาภายหลังได้ตลอดเวลา
            </p>
          </div>

          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span className="font-semibold leading-relaxed">{errorMessage}</span>
            </div>
          )}

          {/* 1. ชื่อและนามสกุล */}
          <div>
            <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5">
              1. ชื่อและนามสกุล <span className="text-rose-600">*</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="เช่น นายสมชาย ใจดี"
                className={`w-full pl-9 pr-3.5 py-2.5 border rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 transition ${
                  fullName.trim()
                    ? 'bg-white border-slate-300'
                    : 'border-l-4 border-l-rose-500 border-rose-300 bg-rose-50/40'
                }`}
                required
              />
            </div>
          </div>

          {/* 2. เบอร์โทรศัพท์ */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs sm:text-sm font-semibold text-slate-800">
                2. เบอร์โทรศัพท์มือถือ (10 หลัก) <span className="text-rose-600">*</span>
              </label>
              <span className={`text-[11px] font-mono font-bold ${phone.replace(/\D/g, '').length === 10 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {phone.replace(/\D/g, '').length}/10 หลัก
              </span>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <Phone className="w-4 h-4" />
              </span>
              <input
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="เช่น 0812345678 (กรอกตัวเลข 10 หลัก)"
                className={`w-full pl-9 pr-3.5 py-2.5 border rounded-xl text-sm font-mono tracking-wider text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 transition ${
                  phone.replace(/\D/g, '').length === 10
                    ? 'bg-white border-slate-300'
                    : 'border-l-4 border-l-rose-500 border-rose-300 bg-rose-50/40'
                }`}
                required
              />
            </div>
          </div>

          {/* 3. เลขบัตรประชาชน 13 หลัก */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs sm:text-sm font-semibold text-slate-800">
                3. เลขบัตรประชาชน 13 หลัก <span className="text-rose-600">*</span>
              </label>
              <span className={`text-[11px] font-mono font-bold ${cleanCitizenDigits.length === 13 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {cleanCitizenDigits.length}/13 หลัก
              </span>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <CreditCard className="w-4 h-4" />
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={citizenId}
                onChange={(e) => setCitizenId(e.target.value.replace(/\D/g, '').slice(0, 13))}
                placeholder="กรอกเลขประจำตัวประชาชน 13 หลัก (ตัวเลขเท่านั้น)"
                className={`w-full pl-9 pr-3.5 py-2.5 border rounded-xl text-sm font-mono tracking-wider text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 transition ${
                  cleanCitizenDigits.length === 13
                    ? 'bg-white border-slate-300'
                    : 'border-l-4 border-l-rose-500 border-rose-300 bg-rose-50/40'
                }`}
                required
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              * เลข 4 ตัวท้ายของบัตรประชาชนจะถูกใช้เป็น <strong>รหัสผ่านเข้าสู่ระบบ</strong> ของท่าน
              {cleanCitizenDigits.length === 13 && (
                <span className="ml-1.5 text-sky-700 font-mono font-bold">
                  (รหัสผ่านของท่าน: {cleanCitizenDigits.slice(-4)})
                </span>
              )}
            </p>
          </div>

          {/* 4. นามเรียกขาน (ถ้ามี - แถบสีเหลือง ช่องไม่บังคับ) */}
          <div>
            <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5">
              4. นามเรียกขาน <span className="text-amber-700 font-normal text-xs">(ถ้ามี - ไม่บังคับ)</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <Radio className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={callsign}
                onChange={(e) => setCallsign(e.target.value.toUpperCase())}
                placeholder="เช่น HS9XXX หรือ E26XXX (หากยังไม่มีให้เว้นว่างได้)"
                className="w-full pl-9 pr-3.5 py-2.5 border border-l-4 border-l-amber-400 border-amber-300 bg-amber-50/30 rounded-xl text-sm font-mono uppercase text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
              />
            </div>
          </div>

          {/* 5. รูปถ่าย */}
          <div>
            <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5">
              5. รูปถ่าย <span className="text-rose-600">*</span>
            </label>
            <div
              className={`p-4 rounded-xl border-2 border-dashed transition flex flex-col sm:flex-row items-center gap-4 ${
                photoPreview ? 'bg-emerald-50/50 border-emerald-400' : 'bg-rose-50/40 border-rose-400 border-l-4 border-l-rose-500'
              }`}
            >
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-20 h-24 rounded-xl overflow-hidden border border-slate-300 bg-white flex items-center justify-center shrink-0 cursor-pointer shadow-xs"
              >
                {photoPreview ? (
                  <img src={photoPreview} alt="รูปถ่ายผู้ลงทะเบียน" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="w-7 h-7 text-slate-400" />
                )}
              </div>

              <div className="flex-1 text-center sm:text-left space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isCompressing}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-sky-700 hover:bg-sky-800 text-white font-semibold rounded-xl text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  {isCompressing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>กำลังเตรียมรูปถ่าย...</span>
                    </>
                  ) : (
                    <>
                      <Camera className="w-4 h-4" />
                      <span>{photoPreview ? 'เปลี่ยนรูปถ่าย' : 'ถ่ายภาพ / เลือกรูปถ่ายจากเครื่อง'}</span>
                    </>
                  )}
                </button>
                <p className="text-[11px] text-slate-500">
                  {photoPreview ? (
                    <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      แนบรูปถ่ายเรียบร้อยแล้ว {photoSizeKb ? `(${photoSizeKb} KB)` : ''}
                    </span>
                  ) : (
                    'รองรับไฟล์ภาพ JPG, PNG, WEBP ระบบจะย่อขนาดให้อัตโนมัติ'
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="sm:w-1/3 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isCompressing}
              className="sm:w-2/3 py-3 px-5 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-extrabold rounded-xl shadow-md transition text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>กำลังบันทึกข้อมูลและเข้าชมเว็บ...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>ยืนยันลงทะเบียนและเข้าชมเว็บ</span>
                </>
              )}
            </button>
          </div>
        </form>

        <DeveloperCredit variant="light" />
      </div>
    </div>
  );
}
