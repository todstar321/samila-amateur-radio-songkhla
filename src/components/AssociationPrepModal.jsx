import React from 'react';
import {
  X,
  ClipboardCheck,
  CheckCircle2,
  User,
  CreditCard,
  Camera,
  Award,
  Building2,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import AssociationLogo from './AssociationLogo';

export default function AssociationPrepModal({
  isOpen,
  onClose,
  onConfirmProceed,
  settings,
}) {
  if (!isOpen) return null;

  const membershipTiers = [
    { no: '4.1.', name: 'กิตติมศักดิ์', fee: 'ฟรี', highlight: false },
    { no: '4.2.', name: 'สามัญตลอดชีพ', fee: '2,500.-', highlight: true },
    { no: '4.3.', name: 'สามัญราย 5 ปี', fee: '500.-', highlight: true },
    { no: '4.4.', name: 'รูปแบบขององค์กรวิทยุสมัครเล่น', fee: 'ฟรี', highlight: false },
  ];

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 pt-[max(calc(env(safe-area-inset-top,0px)+12px),24px)] pb-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
        style={{ fontFamily: "'Sarabun', 'Prompt', sans-serif" }}
      >
        {/* Official Formal Header */}
        <div className="bg-gradient-to-r from-[#07192f] via-[#0b2a4a] to-[#07192f] text-white px-5 py-4 sm:px-6 sm:py-5 relative border-b-2 border-amber-400/80 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
            title="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3.5 pr-8">
            <AssociationLogo
              customUrl={settings?.customLogoUrl}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full shrink-0 shadow-md"
              clickable={false}
            />
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-300 tracking-wide uppercase">
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>ข้อชี้แจงก่อนยื่นใบสมัคร</span>
              </span>
              <h3 className="font-bold text-base sm:text-xl text-white leading-snug mt-0.5">
                สิ่งที่ท่านต้องเตรียมในการสมัครสมาชิกสมาคม
              </h3>
            </div>
          </div>
        </div>

        {/* Checklist Body */}
        <div className="overflow-y-auto flex-1 px-5 py-4 sm:px-6 sm:py-4 space-y-3.5 text-slate-800">
          {/* Items 1 - 3 */}
          <div className="space-y-2">
            <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="w-7 h-7 rounded-lg bg-[#0b2a4a] text-white font-bold text-sm flex items-center justify-center shrink-0">
                1
              </div>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-sky-700 shrink-0" />
                <span className="text-sm sm:text-base font-semibold text-slate-900">
                  ข้อมูลพื้นฐานของท่าน
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="w-7 h-7 rounded-lg bg-[#0b2a4a] text-white font-bold text-sm flex items-center justify-center shrink-0">
                2
              </div>
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-sky-700 shrink-0" />
                <span className="text-sm sm:text-base font-semibold text-slate-900">
                  ภาพถ่ายหน้าบัตรประชาชน
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="w-7 h-7 rounded-lg bg-[#0b2a4a] text-white font-bold text-sm flex items-center justify-center shrink-0">
                3
              </div>
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-sky-700 shrink-0" />
                <span className="text-sm sm:text-base font-semibold text-slate-900">
                  รูปถ่ายหน้าตรง (ติดบัตร)
                </span>
              </div>
            </div>

            {/* Item 4: Membership Types Table */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-[#0b2a4a] text-white font-bold text-sm flex items-center justify-center shrink-0">
                  4
                </div>
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="text-sm sm:text-base font-bold text-slate-900">
                    เลือกประเภทสมาชิก 4 ประเภท
                  </span>
                </div>
              </div>

              {/* Official Formal Table */}
              <div className="overflow-hidden rounded-xl border border-slate-300 bg-white">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 text-slate-800 text-xs sm:text-sm">
                      <th className="py-2 px-3.5 font-bold">ประเภท</th>
                      <th className="py-2 px-3.5 font-bold text-right whitespace-nowrap">ค่าบำรุง (ครั้ง)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm sm:text-[15px]">
                    {membershipTiers.map((tier) => (
                      <tr key={tier.no} className="hover:bg-sky-50/50 transition">
                        <td className="py-2 px-3.5 font-medium text-slate-900">
                          <span className="font-bold text-sky-900 mr-1.5">{tier.no}</span>
                          <span>{tier.name}</span>
                        </td>
                        <td className="py-2 px-3.5 text-right font-bold whitespace-nowrap">
                          <span
                            className={
                              tier.highlight
                                ? 'text-sky-900 font-mono text-base'
                                : 'text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 text-xs sm:text-sm'
                            }
                          >
                            {tier.fee}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Bank Account Warning Banner */}
          <div className="p-3.5 rounded-xl bg-amber-50 border-2 border-amber-400/90 flex items-center gap-3 shadow-2xs">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 mt-0.5">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm sm:text-base font-extrabold text-amber-950 leading-snug">
                ชำระเข้าบัญชี สมาคมวิทยุสมัครเล่นสมิหลาจังหวัดสงขลา เท่านั้น
              </p>
              <p className="text-xs sm:text-sm text-amber-900/90 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
                <span>
                  {settings?.bankName || 'ธนาคารกรุงไทย'} เลขที่บัญชี{' '}
                  <strong className="font-mono">{settings?.bankAccountNumber || '9013394310'}</strong>
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 sm:px-6 bg-slate-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-3 bg-white hover:bg-slate-100 text-slate-700 font-semibold rounded-xl text-sm border border-slate-300 transition cursor-pointer"
          >
            ยังก่อน / ปิดหน้าต่าง
          </button>

          <button
            type="button"
            onClick={onConfirmProceed}
            className="w-full sm:flex-1 py-3 px-6 bg-gradient-to-r from-[#0b2a4a] via-sky-800 to-sky-700 hover:from-sky-800 hover:to-sky-600 text-white font-bold rounded-xl shadow-md hover:shadow-lg transition text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5 text-amber-300 shrink-0" />
            <span>ยืนยันการสมัคร</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}
