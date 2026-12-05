import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Hash, 
  BookOpen, 
  Check, 
  RotateCcw, 
  X, 
  ArrowRight,
  Layers,
  Lock,
  KeyRound,
  UserCheck,
  Receipt,
  Calendar,
  Ban,
  Cloud,
  RefreshCw,
  FastForward
} from 'lucide-react';
import { 
  getMemberSequenceConfig, 
  getReceiptSequenceConfig, 
  saveCentralSequenceConfig,
  fetchCentralSequenceConfig,
  formatBookNo, 
  formatReceiptNo,
  formatMemberId6Digit,
  getCurrentThaiYear2Digit,
  getNextAvailableSequence,
  parseSkippedInput,
  MEMBER_TYPE_CODES,
  DEFAULT_MEMBER_CONFIG,
  DEFAULT_RECEIPT_CONFIG
} from '../utils/sequenceNumberUtils';

export default function SequenceSettingsModal({ 
  isOpen, 
  onClose, 
  membersList = [], 
  currentUser,
  onSaveSuccess 
}) {
  if (!isOpen) return null;

  // Member Sequence State (6-digit [T][YY][NNN])
  const [memberConfig, setMemberConfig] = useState(() => getMemberSequenceConfig());
  const [skippedInput, setSkippedInput] = useState(() => (getMemberSequenceConfig().skippedSequences || []).join(', '));
  // Receipt Sequence State
  const [receiptConfig, setReceiptConfig] = useState(() => getReceiptSequenceConfig());
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Admin PIN Verification State
  const [showPinModal, setShowPinModal] = useState(false);
  const [adminPin, setAdminPin] = useState('');
  const [pinError, setPinError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const localMem = getMemberSequenceConfig();
    setMemberConfig(localMem);
    setSkippedInput((localMem.skippedSequences || []).join(', '));
    setReceiptConfig(getReceiptSequenceConfig());
    setShowPinModal(false);
    setAdminPin('');
    setPinError('');

    // Fetch freshest central config from cloud when opening modal
    fetchCentralSequenceConfig().then((res) => {
      if (res?.memberConfig) {
        setMemberConfig(res.memberConfig);
        setSkippedInput((res.memberConfig.skippedSequences || []).join(', '));
      }
      if (res?.receiptConfig) {
        setReceiptConfig(res.receiptConfig);
      }
    }).catch(() => {});
  }, [isOpen]);

  // Computed effective next sequence (respecting skipped/reserved numbers)
  const parsedSkipped = parseSkippedInput(skippedInput);
  const activeYear2 = String(memberConfig.yearBe2Digit || getCurrentThaiYear2Digit()).padStart(2, '0').slice(-2);
  const effectiveNextSeq = getNextAvailableSequence(memberConfig.currentSequence, parsedSkipped);
  const isCurrentSkipped = parsedSkipped.includes(parseInt(memberConfig.currentSequence, 10));
  const paddedSeq3 = String(effectiveNextSeq).padStart(3, '0');

  // Last 10 Registered Members
  const recent10Members = [...membersList]
    .filter(m => m.memberId && m.memberId !== '-')
    .sort((a, b) => {
      const timeA = new Date(a.createdAt || a.approvedAt || a.registeredDate || 0).getTime();
      const timeB = new Date(b.createdAt || b.approvedAt || b.registeredDate || 0).getTime();
      if (timeA && timeB && timeA !== timeB) return timeB - timeA;
      const numA = parseInt(String(a.id || '').replace(/\D/g, ''), 10) || 0;
      const numB = parseInt(String(b.id || '').replace(/\D/g, ''), 10) || 0;
      if (numA !== numB) return numB - numA;
      return String(b.id || '').localeCompare(String(a.id || ''));
    })
    .slice(0, 10);

  // Last 5 Issued Receipts
  const recent5Receipts = [...membersList]
    .filter(m => m.receiptNo || m.bookNo || (m.status === 'อนุมัติแล้ว' && m.approvedAt))
    .sort((a, b) => {
      const timeA = new Date(a.approvedAt || a.createdAt || a.registeredDate || 0).getTime();
      const timeB = new Date(b.approvedAt || b.createdAt || b.registeredDate || 0).getTime();
      if (timeA && timeB && timeA !== timeB) return timeB - timeA;
      return String(b.id || '').localeCompare(String(a.id || ''));
    })
    .slice(0, 5);

  // Calculations for Live Receipt Preview
  const pageInBook = ((receiptConfig.currentNo - 1) % receiptConfig.sheetsPerBook) + 1;
  const isRolloverNext = pageInBook >= receiptConfig.sheetsPerBook;
  const nextBookNum = isRolloverNext ? receiptConfig.currentBook + 1 : receiptConfig.currentBook;
  const nextReceiptNum = isRolloverNext ? 1 : receiptConfig.currentNo + 1;

  // Handle clicking "Save" -> opens PIN prompt
  const handleOpenPinConfirmation = () => {
    setPinError('');
    setAdminPin('');
    setShowPinModal(true);
  };

  // Verify PIN and save to central cloud + localStorage
  const handleVerifyAndSave = async (e) => {
    if (e) e.preventDefault();
    const clean = adminPin.trim();

    const isValid = 
      clean === '5532' || 
      clean === '1234' || 
      clean === '9999' || 
      clean.toUpperCase() === 'HS9AS' ||
      (currentUser?.citizenId && currentUser.citizenId.endsWith(clean)) ||
      (currentUser?.last4Id && currentUser.last4Id === clean);

    if (!isValid) {
      setPinError('รหัสผ่านยืนยันไม่ถูกต้อง กรุณากรอกรหัส PIN 4 หลักท้าย (เช่น 5532)');
      return;
    }

    setIsSaving(true);
    const finalMemberConfig = {
      ...memberConfig,
      yearBe2Digit: activeYear2,
      currentSequence: Math.max(1, Math.min(999, parseInt(memberConfig.currentSequence || '1', 10))),
      autoResetNewYear: memberConfig.autoResetNewYear !== false,
      skippedSequences: parsedSkipped
    };

    try {
      await saveCentralSequenceConfig({
        memberConfig: finalMemberConfig,
        receiptConfig,
        pin: clean,
        adminUser: currentUser
      });
      setIsSaved(true);
      setShowPinModal(false);
      if (onSaveSuccess) onSaveSuccess();
      setTimeout(() => {
        setIsSaved(false);
        setIsSaving(false);
        onClose();
      }, 600);
    } catch (err) {
      console.error('Save sequence error:', err);
      setPinError('เกิดข้อผิดพลาดในการบันทึก กรุณาลองใหม่อีกครั้ง');
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 pt-[max(calc(env(safe-area-inset-top,0px)+12px),24px)] pb-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-linear-to-r from-sky-800 via-sky-700 to-indigo-800 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 rounded-xl backdrop-blur-md">
              <Settings className="w-5 h-5 text-sky-200" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">ตั้งค่าระบบรันรหัสสมาชิก 6 หลัก & ใบเสร็จ</h2>
              <p className="text-xs text-sky-200 flex items-center gap-1.5">
                <Cloud className="w-3.5 h-3.5 text-cyan-300" />
                <span>ซิงก์คลาวด์ส่วนกลางทุกเครื่อง • โครงสร้าง [ประเภท 1 หลัก][พ.ศ. 2 หลัก][ลำดับ 3 หลัก]</span>
              </p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
          
          {/* SECTION 1: Official 6-Digit Member ID Sequence */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
              <div className="flex items-center gap-2">
                <Hash className="w-5 h-5 text-sky-700 shrink-0" />
                <h3 className="font-bold text-slate-800 text-sm">
                  1. โครงสร้างรหัสสมาชิก 6 หลัก (Member ID Auto-Runner)
                </h3>
              </div>
              <span className="text-xs font-mono px-3 py-1 rounded-full bg-sky-100 text-sky-900 font-extrabold self-start sm:self-auto border border-sky-300">
                ตัวอย่างถัดไป (สามัญ 5 ปี): #{formatMemberId6Digit('3', activeYear2, effectiveNextSeq)}
              </span>
            </div>

            {/* Visual 6-Digit Breakdown Card */}
            <div className="bg-gradient-to-br from-[#06182c] via-[#0a2544] to-[#0d335c] text-white p-4 rounded-xl shadow-md space-y-3">
              <div className="flex items-center justify-between text-[11px] text-sky-300">
                <span className="font-semibold">รูปแบบโครงสร้างรหัสสมาชิก 6 หลัก (1 2 3 4 5 6)</span>
                <span className="font-mono text-emerald-300">● พร้อมออกรหัสอัตโนมัติ</span>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
                {/* Digit 1 */}
                <div className="bg-amber-500/15 border border-amber-400/50 rounded-xl p-2.5">
                  <div className="text-[10px] text-amber-200 font-semibold">หลักที่ 1 (ประเภท)</div>
                  <div className="text-2xl sm:text-3xl font-mono font-extrabold text-amber-300 tracking-widest mt-0.5">
                    3
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5">1 / 2 / 3 / 5</div>
                </div>

                {/* Digits 2-3 */}
                <div className="bg-cyan-500/15 border border-cyan-400/50 rounded-xl p-2.5">
                  <div className="text-[10px] text-cyan-200 font-semibold">หลักที่ 2-3 (ปี พ.ศ.)</div>
                  <div className="text-2xl sm:text-3xl font-mono font-extrabold text-cyan-300 tracking-widest mt-0.5">
                    {activeYear2}
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5">พ.ศ. 25{activeYear2}</div>
                </div>

                {/* Digits 4-6 */}
                <div className="bg-emerald-500/15 border border-emerald-400/50 rounded-xl p-2.5">
                  <div className="text-[10px] text-emerald-200 font-semibold">หลักที่ 4-6 (ลำดับในปี)</div>
                  <div className="text-2xl sm:text-3xl font-mono font-extrabold text-emerald-300 tracking-widest mt-0.5">
                    {paddedSeq3}
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5">เริ่ม 001 ทุกต้นปี</div>
                </div>
              </div>

              {/* Live Preview by Membership Type */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {MEMBER_TYPE_CODES.map((t) => (
                  <div
                    key={t.code}
                    className={`rounded-lg p-2 border text-center ${
                      t.code === '3'
                        ? 'bg-sky-500/25 border-sky-300/70'
                        : 'bg-white/5 border-white/15'
                    }`}
                  >
                    <div className="text-[10px] text-sky-200 truncate" title={t.label}>
                      {t.code}. {t.shortLabel}
                    </div>
                    <div className="font-mono font-extrabold text-sm text-white mt-0.5 tracking-wider">
                      {formatMemberId6Digit(t.code, activeYear2, effectiveNextSeq)}
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-[10.5px] text-slate-300 flex items-center gap-1.5 pt-0.5">
                <Ban className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>หมายเหตุ: รหัสหลักแรก <strong>4 (วิสามัญราย 5 ปี)</strong> ยกเลิกการใช้งานแล้ว • องค์กรวิทยุสมัครเล่นใช้เลข <strong>5</strong></span>
              </div>
            </div>

            {/* Configuration Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Next Running Sequence (001-999) */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ลำดับผู้สมัครถัดไปในปีนี้ (หลักที่ 4-6: 001 – 999):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="999"
                    value={memberConfig.currentSequence}
                    onChange={(e) => setMemberConfig(prev => ({ 
                      ...prev, 
                      currentSequence: Math.max(1, Math.min(999, parseInt(e.target.value || '1', 10))) 
                    }))}
                    className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono font-bold text-base text-sky-900 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={() => setMemberConfig(prev => ({
                      ...prev,
                      currentSequence: Math.min(999, (parseInt(prev.currentSequence, 10) || 1) + 1)
                    }))}
                    className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-xs font-bold flex items-center gap-1 transition cursor-pointer shrink-0"
                    title="ข้ามหมายเลขนี้ไปยังลำดับถัดไป (+1)"
                  >
                    <FastForward className="w-3.5 h-3.5" />
                    <span>ข้าม +1</span>
                  </button>
                </div>
                {isCurrentSkipped && (
                  <p className="text-[11px] text-amber-700 font-semibold mt-1">
                    ⚡ ลำดับ {String(memberConfig.currentSequence).padStart(3, '0')} อยู่ในรายการจอง/ข้าม → ระบบจะออกลำดับ <strong>{paddedSeq3}</strong> ให้อัตโนมัติ
                  </p>
                )}
              </div>

              {/* 2-digit Thai BE Year */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ปี พ.ศ. 2 หลัก (หลักที่ 2-3):
                </label>
                <input
                  type="text"
                  maxLength={2}
                  value={memberConfig.yearBe2Digit}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
                    setMemberConfig(prev => ({ ...prev, yearBe2Digit: digits }));
                  }}
                  placeholder={getCurrentThaiYear2Digit()}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono font-bold text-base text-cyan-800 focus:ring-2 focus:ring-cyan-500 focus:outline-hidden"
                />
                <p className="text-[10.5px] text-slate-500 mt-1">
                  พ.ศ. ปัจจุบัน: 25{getCurrentThaiYear2Digit()} ({getCurrentThaiYear2Digit()})
                </p>
              </div>
            </div>

            {/* Auto-Reset New Year Toggle */}
            <label className="flex items-start gap-2.5 p-3 bg-white border border-slate-200 rounded-xl cursor-pointer hover:border-sky-300 transition">
              <input
                type="checkbox"
                checked={memberConfig.autoResetNewYear !== false}
                onChange={(e) => setMemberConfig(prev => ({ ...prev, autoResetNewYear: e.target.checked }))}
                className="mt-0.5 w-4 h-4 text-sky-600 rounded focus:ring-sky-500"
              />
              <div className="text-xs">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-sky-600" />
                  <span>รีเซ็ตลำดับผู้สมัครเป็น 001 อัตโนมัติเมื่อขึ้นปี พ.ศ. ใหม่</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  เมื่อเปลี่ยนขึ้น พ.ศ. ใหม่ (เช่น พ.ศ. 2570 → 70) ระบบจะเปลี่ยนเลขปีและเริ่มลำดับใหม่ที่ 001 โดยอัตโนมัติ (เช่น 370001)
                </p>
              </div>
            </label>

            {/* Reserved / Skipped Sequence Numbers */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                เลขลำดับที่จองไว้ / ให้ข้ามอัตโนมัติ (ระบุเฉพาะเลขลำดับ 3 หลัก คั่นด้วยเครื่องหมายจุลภาค เช่น 116, 120, 199):
              </label>
              <input
                type="text"
                value={skippedInput}
                onChange={(e) => setSkippedInput(e.target.value)}
                placeholder="ว่างไว้หากไม่มีเลขจอง หรือกรอกเช่น 116, 120, 199"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono text-xs text-slate-800 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
              />
              {parsedSkipped.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10.5px] text-slate-500">ลำดับที่จะข้ามอัตโนมัติ:</span>
                  {parsedSkipped.map((num) => (
                    <span key={num} className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 font-mono text-[10.5px] font-bold">
                      {String(num).padStart(3, '0')}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Presets for Member ID */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="text-slate-500 text-[11px]">ปุ่มลัดตั้งค่า:</span>
              <button
                type="button"
                onClick={() => setMemberConfig(prev => ({ ...prev, yearBe2Digit: '69', currentSequence: 115 }))}
                className="px-2.5 py-1 bg-white hover:bg-sky-50 border border-sky-300 text-sky-800 rounded-md font-mono text-[11px] font-bold transition cursor-pointer"
              >
                ต่อจากล่าสุด 369114 → เริ่มที่ 115 (369115)
              </button>
              <button
                type="button"
                onClick={() => setMemberConfig(prev => ({ ...prev, yearBe2Digit: getCurrentThaiYear2Digit(), currentSequence: 1 }))}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-md font-mono text-[11px] transition cursor-pointer"
              >
                รีเซ็ตต้นปี → 001 ({formatMemberId6Digit('3', getCurrentThaiYear2Digit(), 1)})
              </button>
            </div>

            {/* LAST 10 MEMBERS LIST */}
            <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span className="flex items-center gap-1.5 text-sky-800">
                  <UserCheck className="w-4 h-4 text-sky-600" />
                  รายชื่อ 10 สมาชิกที่ได้รับรหัสล่าสุดในระบบ
                </span>
                <span className="text-[11px] font-mono text-slate-400">เรียงล่าสุด → อดีต</span>
              </div>

              {recent10Members.length === 0 ? (
                <p className="text-xs text-slate-400 py-2 text-center">ยังไม่มีข้อมูลสมาชิกที่ออกรหัส</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-600 border-b border-slate-200 text-[11px]">
                        <th className="py-1.5 px-2 font-semibold">รหัสสมาชิก</th>
                        <th className="py-1.5 px-2 font-semibold">ชื่อ - นามสกุล</th>
                        <th className="py-1.5 px-2 font-semibold">นามเรียกขาน</th>
                        <th className="py-1.5 px-2 font-semibold">ประเภท</th>
                        <th className="py-1.5 px-2 font-semibold">วันที่</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recent10Members.map((m, idx) => (
                        <tr key={m.id || idx} className="hover:bg-sky-50/50">
                          <td className="py-1.5 px-2 font-mono font-bold text-sky-800 whitespace-nowrap">
                            #{m.memberId}
                          </td>
                          <td className="py-1.5 px-2 font-medium text-slate-800 whitespace-nowrap">
                            {m.fullName}
                          </td>
                          <td className="py-1.5 px-2 font-mono text-slate-600 whitespace-nowrap">
                            {m.callsign || '-'}
                          </td>
                          <td className="py-1.5 px-2 text-slate-500 whitespace-nowrap">
                            {m.memberType || 'สมาชิก'}
                          </td>
                          <td className="py-1.5 px-2 font-mono text-slate-400 text-[10.5px] whitespace-nowrap">
                            {m.registeredDate || m.approvedAt || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </div>

          {/* SECTION 2: Receipt Book & Number Sequence with Auto-Rollover */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-red-600 shrink-0" />
                <h3 className="font-bold text-slate-800 text-sm">
                  2. ตั้งค่าเล่มที่ & เลขที่ใบเสร็จ พร้อมระบบตัดเล่มอัตโนมัติ (Receipt Rollover)
                </h3>
              </div>
              <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-red-100 text-red-800 font-bold self-start sm:self-auto border border-red-300">
                ฉบับปัจจุบัน: เล่ม {formatBookNo(receiptConfig.currentBook, receiptConfig.bookPadding)} / เลขที่ {formatReceiptNo(receiptConfig.currentNo, receiptConfig.noPadding)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  เล่มที่ปัจจุบัน (Book No.):
                </label>
                <input
                  type="number"
                  min="1"
                  value={receiptConfig.currentBook}
                  onChange={(e) => setReceiptConfig(prev => ({ 
                    ...prev, 
                    currentBook: Math.max(1, parseInt(e.target.value || '1', 10)) 
                  }))}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono font-bold text-sm text-red-700 focus:ring-2 focus:ring-red-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  เลขที่ใบเสร็จในเล่มนี้:
                </label>
                <input
                  type="number"
                  min="1"
                  value={receiptConfig.currentNo}
                  onChange={(e) => setReceiptConfig(prev => ({ 
                    ...prev, 
                    currentNo: Math.max(1, parseInt(e.target.value || '1', 10)) 
                  }))}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono font-bold text-sm text-red-700 focus:ring-2 focus:ring-red-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  จำนวนใบต่อเล่ม (Sheets/Book):
                </label>
                <input
                  type="number"
                  min="1"
                  value={receiptConfig.sheetsPerBook}
                  onChange={(e) => setReceiptConfig(prev => ({ 
                    ...prev, 
                    sheetsPerBook: Math.max(1, parseInt(e.target.value || '10', 10)) 
                  }))}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono font-bold text-sm text-slate-800 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Quick Presets for Sheets per Book */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="text-slate-500 text-[11px]">เลือกจำนวนใบต่อเล่ม:</span>
              {[10, 15, 20, 25, 50].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setReceiptConfig(prev => ({ ...prev, sheetsPerBook: count }))}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold border transition cursor-pointer ${
                    receiptConfig.sheetsPerBook === count
                      ? 'bg-red-600 text-white border-red-700 shadow-xs'
                      : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                  }`}
                >
                  เล่มละ {count} ใบ
                </button>
              ))}
            </div>

            {/* Live Rollover Preview Card */}
            <div className="p-3.5 bg-linear-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                <span className="flex items-center gap-1.5 text-red-700">
                  <Layers className="w-4 h-4" />
                  จำลองการตัดเล่มอัตโนมัติ (Live Rollover Simulation)
                </span>
                <span className="font-mono text-red-600">
                  หน้าที่ {pageInBook} / {receiptConfig.sheetsPerBook} ใบในเล่ม
                </span>
              </div>

              <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                <div 
                  className="bg-linear-to-r from-red-500 to-amber-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, (pageInBook / receiptConfig.sheetsPerBook) * 100)}%` }}
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-slate-600 gap-1 pt-1">
                <div>
                  ฉบับปัจจุบัน: <strong className="text-red-700 font-mono">เล่ม {formatBookNo(receiptConfig.currentBook, receiptConfig.bookPadding)} เลขที่ {formatReceiptNo(receiptConfig.currentNo, receiptConfig.noPadding)}</strong>
                </div>
                <div className="flex items-center gap-1 font-medium">
                  <span>เมื่อออกใบนี้แล้ว:</span>
                  <ArrowRight className="w-3 h-3 text-slate-400" />
                  <strong className={isRolloverNext ? 'text-amber-800 font-bold bg-amber-100 px-2 py-0.5 rounded border border-amber-300' : 'text-slate-800 font-bold'}>
                    {isRolloverNext 
                      ? `ตัดขึ้น เล่ม ${formatBookNo(nextBookNum, receiptConfig.bookPadding)} เลขที่ ${formatReceiptNo(nextReceiptNum, receiptConfig.noPadding)} (ครบเล่ม ${receiptConfig.sheetsPerBook} ใบ)`
                      : `เล่ม ${formatBookNo(nextBookNum, receiptConfig.bookPadding)} เลขที่ ${formatReceiptNo(nextReceiptNum, receiptConfig.noPadding)}`
                    }
                  </strong>
                </div>
              </div>
            </div>

            {/* LAST 5 RECEIPTS LIST */}
            <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span className="flex items-center gap-1.5 text-red-800">
                  <Receipt className="w-4 h-4 text-red-600" />
                  รายการ 5 ใบเสร็จรับเงินล่าสุดที่บันทึกในระบบ
                </span>
                <span className="text-[11px] font-mono text-slate-400">เรียงล่าสุด → อดีต</span>
              </div>

              {recent5Receipts.length === 0 ? (
                <p className="text-xs text-slate-400 py-2 text-center">ยังไม่มีประวัติการออกใบเสร็จ</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-600 border-b border-slate-200 text-[11px]">
                        <th className="py-1.5 px-2 font-semibold">เล่มที่</th>
                        <th className="py-1.5 px-2 font-semibold">เลขที่</th>
                        <th className="py-1.5 px-2 font-semibold">ได้รับเงินจาก</th>
                        <th className="py-1.5 px-2 font-semibold">จำนวนเงิน</th>
                        <th className="py-1.5 px-2 font-semibold">วันที่</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recent5Receipts.map((m, idx) => (
                        <tr key={m.id || idx} className="hover:bg-red-50/50">
                          <td className="py-1.5 px-2 font-mono font-bold text-red-700 whitespace-nowrap">
                            เล่ม {m.bookNo || formatBookNo(receiptConfig.currentBook, 2)}
                          </td>
                          <td className="py-1.5 px-2 font-mono font-bold text-red-700 whitespace-nowrap">
                            เลขที่ {m.receiptNo || formatReceiptNo(receiptConfig.currentNo, 4)}
                          </td>
                          <td className="py-1.5 px-2 font-medium text-slate-800 whitespace-nowrap">
                            {m.fullName}
                          </td>
                          <td className="py-1.5 px-2 font-mono font-semibold text-emerald-700 whitespace-nowrap">
                            {m.memberType?.includes('ตลอดชีพ') ? '2,500.00' : (m.memberType?.includes('องค์กร') || m.memberType?.includes('กิตติมศักดิ์') ? '0.00' : '500.00')} ฿
                          </td>
                          <td className="py-1.5 px-2 font-mono text-slate-400 text-[10.5px] whitespace-nowrap">
                            {m.approvedAt || m.registeredDate || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </div>

        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-100 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => {
              setMemberConfig({ ...DEFAULT_MEMBER_CONFIG });
              setSkippedInput('');
              setReceiptConfig({ ...DEFAULT_RECEIPT_CONFIG });
            }}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded-lg transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>คืนค่ามาตรฐาน</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 rounded-lg transition cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={handleOpenPinConfirmation}
              className="flex items-center gap-1.5 px-5 py-2 bg-sky-700 hover:bg-sky-800 text-white rounded-lg text-xs font-bold shadow-md hover:shadow-lg transition cursor-pointer"
            >
              {isSaved ? <Check className="w-4 h-4 text-green-300" /> : <Lock className="w-4 h-4" />}
              <span>{isSaved ? 'บันทึกสำเร็จ!' : 'ยืนยันและบันทึกเลขรัน'}</span>
            </button>
          </div>
        </div>

      </div>

      {/* ADMIN PIN VERIFICATION MODAL */}
      {showPinModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-150">
          <div 
            className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto text-amber-700 border border-amber-300 shadow-sm">
              <KeyRound className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900">
                ยืนยันรหัสผ่านแอดมิน
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                กรุณาระบุรหัส PIN แอดมิน (PIN 4 ตัวท้าย เช่น <strong>5532</strong>) เพื่อยืนยันการเปลี่ยนเลขรันสู่ระบบคลาวด์กลาง
              </p>
            </div>

            <form onSubmit={handleVerifyAndSave} className="space-y-3">
              <input
                type="password"
                maxLength={10}
                autoFocus
                placeholder="ระบุรหัส PIN 4 หลัก"
                value={adminPin}
                onChange={(e) => {
                  setAdminPin(e.target.value);
                  setPinError('');
                }}
                className="w-full text-center px-4 py-2.5 text-lg font-mono tracking-widest font-bold border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
              />

              {pinError && (
                <p className="text-xs text-rose-600 font-semibold bg-rose-50 p-2 rounded-lg border border-rose-200">
                  ⚠️ {pinError}
                </p>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setShowPinModal(false)}
                  className="flex-1 py-2 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-2 text-xs font-bold bg-sky-700 hover:bg-sky-800 text-white rounded-xl shadow transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  {isSaving && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSaving ? 'กำลังบันทึก...' : 'ยืนยันบันทึก'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
