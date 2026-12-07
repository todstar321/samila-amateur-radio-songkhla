import React, { useState } from 'react';
import {
  X,
  CheckCircle2,
  Copy,
  Check,
  UserPlus,
  Share2,
  Smartphone,
  ShieldCheck,
  ArrowRight,
  Link2,
} from 'lucide-react';
import AssociationLogo from './AssociationLogo';

/**
 * ApplyForOtherModal
 * Shown when an existing Association Member (or Admin) clicks the "สมัครให้ผู้อื่น" button.
 * Clarifies they are already a member and offers:
 * 1. Copy / Share direct link so the applicant can register on their own phone (Recommended)
 * 2. Proceed to fill out a brand-new blank application form on someone else's behalf
 * 3. Close
 */
export default function ApplyForOtherModal({
  isOpen,
  onClose,
  onProceedForOther,
  currentUser,
  settings,
}) {
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen) return null;

  const shareUrl =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://hs9as.vercel.app';

  const shareText = `เชิญชวนลงทะเบียนเว็บไซต์และสมัครสมาชิก ${settings?.associationNameTh || 'สมาคมวิทยุสมัครเล่นสมิหลาจังหวัดสงขลา'} (${settings?.officialCallsign || 'HS9AS'}) ได้ที่ลิงก์นี้ครับ: ${shareUrl}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareUrl;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: settings?.associationNameTh || 'สมาคมวิทยุสมัครเล่นสมิหลาจังหวัดสงขลา',
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // user cancelled or share unavailable -> fallback to copy
      }
    }
    handleCopyLink();
  };

  const isPending = currentUser?.status === 'รอตรวจสอบ';

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 pt-[max(calc(env(safe-area-inset-top,0px)+12px),24px)] pb-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
        style={{ fontFamily: "'Sarabun', 'Prompt', sans-serif" }}
      >
        {/* Formal Header */}
        <div className="bg-gradient-to-r from-[#07192f] via-[#0c2746] to-[#07192f] text-white px-5 py-4 relative border-b-2 border-cyan-400/70">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
            title="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 pr-8">
            <AssociationLogo
              customUrl={settings?.customLogoUrl}
              className="w-11 h-11 rounded-full shrink-0 shadow-md"
              clickable={false}
            />
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{isPending ? 'ท่านได้ยื่นสมัครสมาชิกสมาคมไว้แล้ว (รอตรวจสอบ)' : 'ท่านเป็นสมาชิกสมาคมเรียบร้อยแล้ว'}</span>
              </span>
              <h3 className="font-bold text-base sm:text-lg text-white leading-snug mt-0.5">
                ต้องการสมัครสมาชิกให้กับผู้อื่นหรือไม่?
              </h3>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4 text-slate-800">
          {/* Current Member Confirmation Pill */}
          {currentUser && (
            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-xs sm:text-sm">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-emerald-950 truncate">
                  บัญชีปัจจุบัน: <strong>{currentUser.fullName}</strong>
                </span>
              </div>
              <span className="font-mono font-bold text-emerald-800 bg-white px-2 py-0.5 rounded border border-emerald-200 text-xs shrink-0">
                {currentUser.callsign && currentUser.callsign !== '-' ? currentUser.callsign : `#${currentUser.memberId || '-'}`}
              </span>
            </div>
          )}

          {/* Option 1 (Recommended): Copy / Share Link for applicant to register on their own phone */}
          <div className="p-4 rounded-xl bg-sky-50/90 border-2 border-sky-300 space-y-3">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-sky-700 text-white flex items-center justify-center shrink-0 mt-0.5">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm sm:text-base font-bold text-sky-950">
                    1. คัดลอกลิงก์ให้ผู้สมัครกรอกเองบนมือถือ
                  </h4>
                  <span className="text-[10px] font-bold bg-sky-700 text-white px-2 py-0.5 rounded-full">
                    แนะนำ
                  </span>
                </div>
                <p className="text-xs text-sky-900/85 mt-0.5 leading-relaxed">
                  ส่งลิงก์ให้เพื่อนนักวิทยุสมัครเล่นเปิดกรอกข้อมูล ถ่ายรูปหน้าตรง และแนบหลักฐานด้วยโทรศัพท์ของตนเองได้สะดวกและปลอดภัยที่สุด
                </p>
              </div>
            </div>

            {/* URL Box + Copy & Share Buttons */}
            <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-sky-200 text-xs font-mono text-slate-700">
              <Link2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span className="truncate flex-1 select-all">{shareUrl}</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-xs ${
                  copiedLink
                    ? 'bg-emerald-600 text-white'
                    : 'bg-sky-700 hover:bg-sky-800 text-white'
                }`}
              >
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>คัดลอกลิงก์เรียบร้อยแล้ว!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>คัดลอกลิงก์สมัครสมาชิก</span>
                  </>
                )}
              </button>

              {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="sm:w-auto py-2.5 px-4 bg-white hover:bg-sky-100 text-sky-800 border border-sky-300 font-bold rounded-xl text-xs sm:text-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>แชร์ลิงก์</span>
                </button>
              )}
            </div>
          </div>

          {/* Option 2: Register on behalf of someone else (Blank fresh form) */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                <UserPlus className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm sm:text-base font-bold text-slate-900">
                  2. ดำเนินการสมัครสมาชิกให้ผู้อื่น (กรณีผู้สมัครไม่สะดวก)
                </h4>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  เปิดแบบฟอร์มใบสมัครใหม่ทั้งหมดสำหรับผู้สมัครท่านอื่น โดยระบบจะ<strong>ไม่ดึงข้อมูลส่วนตัวของท่าน</strong>มาใส่ และจะไม่เปลี่ยนบัญชีที่ท่านเข้าสู่ระบบอยู่
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedForOther}
              className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-bold rounded-xl text-xs sm:text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>ดำเนินการสมัครสมาชิกให้ผู้อื่น</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Footer Close Button */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-2.5 bg-white hover:bg-slate-100 text-slate-700 font-semibold rounded-xl text-sm border border-slate-300 transition cursor-pointer"
          >
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
