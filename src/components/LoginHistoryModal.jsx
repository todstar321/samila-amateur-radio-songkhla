import React, { useState, useMemo } from 'react';
import {
  X,
  BarChart3,
  Calendar,
  Clock,
  ChevronDown,
  ChevronRight,
  Activity,
  History,
} from 'lucide-react';
import { buildLoginStats } from '../utils/loginStatsUtils';

/**
 * LoginHistoryModal
 * Interactive popup showing a member's login frequency & history:
 * - Current month count & timestamps displayed immediately
 * - Other months in current year hidden behind expandable toggle (only months with data shown)
 * - Previous years separated year-by-year (only years & months with data shown)
 */
export default function LoginHistoryModal({ isOpen, onClose, member }) {
  const [showOtherCurrentMonths, setShowOtherCurrentMonths] = useState(false);
  const [expandedYears, setExpandedYears] = useState({});
  const [expandedMonths, setExpandedMonths] = useState({});
  const [showCurrentMonthDetails, setShowCurrentMonthDetails] = useState(true);

  const stats = useMemo(() => buildLoginStats(member), [member]);

  if (!isOpen || !member) return null;

  const toggleYear = (yearBe) => {
    setExpandedYears((prev) => ({ ...prev, [yearBe]: !prev[yearBe] }));
  };

  const toggleMonth = (key) => {
    setExpandedMonths((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 pt-[max(calc(env(safe-area-inset-top,0px)+12px),24px)] pb-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
        style={{ fontFamily: "'Sarabun', 'Prompt', sans-serif" }}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#012a4a] via-[#01497c] to-[#013a63] text-white px-5 py-4 relative border-b border-cyan-400/40 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
            title="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3.5 pr-8">
            <img
              src={
                member.avatar ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
              }
              alt={member.fullName}
              className="w-12 h-12 rounded-xl object-cover border-2 border-cyan-300/80 shadow shrink-0 bg-slate-800"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-200 uppercase tracking-wide">
                  <BarChart3 className="w-3.5 h-3.5 text-amber-300" />
                  <span>สถิติการเข้าสู่ระบบย้อนหลัง</span>
                </span>
              </div>
              <h3 className="font-bold text-base sm:text-lg text-white leading-tight truncate mt-0.5">
                {member.fullName}
              </h3>
              <p className="text-xs text-cyan-200 font-mono mt-0.5 flex items-center gap-2 flex-wrap">
                <span>Callsign: <strong className="text-amber-300">{member.callsign && member.callsign !== '-' ? member.callsign : '-'}</strong></span>
                {member.deNetworkCode && (
                  <span>• <strong className="text-emerald-300">{member.deNetworkCode}</strong></span>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-3 gap-2.5 p-4 bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="bg-white p-3 rounded-xl border border-slate-200 text-center shadow-2xs">
            <p className="text-[11px] text-slate-500 font-medium">เดือนปัจจุบัน</p>
            <p className="text-xl font-extrabold font-mono text-sky-700 mt-0.5">
              {stats.currentMonthCount}
            </p>
            <p className="text-[10.5px] text-slate-500">ครั้ง ({stats.currentMonthName})</p>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200 text-center shadow-2xs">
            <p className="text-[11px] text-slate-500 font-medium">รวมปี พ.ศ. {stats.currentYearBe}</p>
            <p className="text-xl font-extrabold font-mono text-emerald-700 mt-0.5">
              {stats.currentYearCount}
            </p>
            <p className="text-[10.5px] text-slate-500">ครั้งในปีนี้</p>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200 text-center shadow-2xs">
            <p className="text-[11px] text-slate-500 font-medium">สะสมทั้งหมด</p>
            <p className="text-xl font-extrabold font-mono text-slate-900 mt-0.5">
              {stats.totalCount}
            </p>
            <p className="text-[10.5px] text-slate-500">ครั้งทั้งหมด</p>
          </div>
        </div>

        {/* Scrollable History Body */}
        <div className="overflow-y-auto flex-1 p-4 sm:p-5 space-y-4 text-slate-800">
          {/* Last Login Banner */}
          <div className="px-3.5 py-2.5 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-between gap-2 text-xs">
            <span className="text-sky-900 font-semibold flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-sky-600 shrink-0" />
              <span>เข้าสู่ระบบครั้งล่าสุด:</span>
            </span>
            <span className="font-mono font-bold text-sky-950">
              {stats.lastLogin ? stats.lastLogin.fullTh : 'ยังไม่มีบันทึกการเข้าสู่ระบบ'}
            </span>
          </div>

          {/* 1. CURRENT MONTH CARD (แสดงเดือนปัจจุบันทันที) */}
          <div className="rounded-xl border-2 border-sky-300 bg-white overflow-hidden shadow-2xs">
            <button
              type="button"
              onClick={() => setShowCurrentMonthDetails((prev) => !prev)}
              className="w-full px-4 py-3 bg-sky-50/80 hover:bg-sky-100/70 flex items-center justify-between gap-2 transition cursor-pointer text-left"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-sky-700 text-white flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-sky-950">
                      เดือนปัจจุบัน : {stats.currentMonthName} {stats.currentYearBe}
                    </span>
                    <span className="text-[10px] font-bold bg-sky-700 text-white px-2 py-0.5 rounded-full">
                      เดือนนี้
                    </span>
                  </div>
                  <p className="text-xs text-sky-800 mt-0.5">
                    เข้าสู่ระบบทั้งหมด <strong className="font-mono text-sm">{stats.currentMonthCount}</strong> ครั้ง
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-sky-700 shrink-0">
                <span className="px-2.5 py-1 rounded-lg bg-white border border-sky-200 font-mono font-extrabold text-sm text-sky-900">
                  {stats.currentMonthCount} ครั้ง
                </span>
                {stats.currentMonthEntries.length > 0 && (
                  showCurrentMonthDetails ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />
                )}
              </div>
            </button>

            {showCurrentMonthDetails && (
              <div className="px-4 py-3 border-t border-sky-100">
                {stats.currentMonthEntries.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-2">
                    ยังไม่มีการเข้าสู่ระบบในเดือน{stats.currentMonthName} {stats.currentYearBe}
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                    {stats.currentMonthEntries.map((entry, idx) => (
                      <div
                        key={entry.iso + idx}
                        className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs"
                      >
                        <span className="text-slate-600 font-medium flex items-center gap-1.5">
                          <Activity className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span>ครั้งที่ {stats.currentMonthEntries.length - idx}</span>
                        </span>
                        <span className="font-mono text-slate-800 font-semibold">
                          {entry.dateTh} • {entry.timeTh}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. OTHER MONTHS IN CURRENT YEAR (ซ่อนไว้ กดขยายเพื่อดูได้ เฉพาะเดือนที่มีข้อมูลเท่านั้น) */}
          {stats.otherCurrentYearMonths.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <button
                type="button"
                onClick={() => setShowOtherCurrentMonths((prev) => !prev)}
                className="w-full px-4 py-3 bg-slate-50 hover:bg-slate-100 flex items-center justify-between gap-2 transition cursor-pointer text-left"
              >
                <div className="flex items-center gap-2">
                  {showOtherCurrentMonths ? (
                    <ChevronDown className="w-4 h-4 text-slate-600 shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                  <History className="w-4 h-4 text-sky-600 shrink-0" />
                  <span className="text-xs sm:text-sm font-bold text-slate-800">
                    ดูเดือนอื่น ๆ ย้อนหลังในปี พ.ศ. {stats.currentYearBe} ({stats.otherCurrentYearMonths.length} เดือนที่มีข้อมูล)
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-slate-700 bg-white px-2.5 py-0.5 rounded-full border border-slate-200 shrink-0">
                  {stats.otherCurrentYearMonths.reduce((acc, m) => acc + m.count, 0)} ครั้ง
                </span>
              </button>

              {showOtherCurrentMonths && (
                <div className="p-3 space-y-2 border-t border-slate-200 bg-white">
                  {stats.otherCurrentYearMonths.map((mObj) => {
                    const mKey = `${mObj.yearBe}-${mObj.month}`;
                    const isOpenMonth = Boolean(expandedMonths[mKey]);
                    return (
                      <div key={mKey} className="rounded-lg border border-slate-200 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => toggleMonth(mKey)}
                          className="w-full px-3.5 py-2.5 bg-slate-50/70 hover:bg-slate-100 flex items-center justify-between text-xs transition cursor-pointer"
                        >
                          <span className="font-bold text-slate-800 flex items-center gap-1.5">
                            {isOpenMonth ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                            <span>{mObj.monthName} {mObj.yearBe}</span>
                          </span>
                          <span className="font-mono font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                            {mObj.count} ครั้ง
                          </span>
                        </button>
                        {isOpenMonth && (
                          <div className="p-2.5 space-y-1 bg-white border-t border-slate-100 max-h-36 overflow-y-auto">
                            {mObj.entries.map((entry, idx) => (
                              <div key={entry.iso + idx} className="flex items-center justify-between px-2.5 py-1 text-[11.5px] text-slate-700 bg-slate-50 rounded">
                                <span>ครั้งที่ {mObj.entries.length - idx}</span>
                                <span className="font-mono">{entry.dateTh} • {entry.timeTh}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 3. PREVIOUS YEARS (เมื่อครบปี แยกเป็นปี ๆ ซ่อนไว้กดขยายดูได้ เดือนไหนไม่มีข้อมูลไม่แสดง) */}
          {stats.previousYears.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider border-l-4 border-slate-400 pl-2">
                สถิติย้อนหลังแยกตามปี พ.ศ. (แสดงเฉพาะปีและเดือนที่มีการใช้งาน)
              </p>

              {stats.previousYears.map((yObj) => {
                const isYearOpen = Boolean(expandedYears[yObj.yearBe]);
                return (
                  <div key={yObj.yearBe} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleYear(yObj.yearBe)}
                      className="w-full px-4 py-3 bg-slate-50 hover:bg-slate-100 flex items-center justify-between gap-2 transition cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2">
                        {isYearOpen ? (
                          <ChevronDown className="w-4 h-4 text-slate-600 shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-600 shrink-0" />
                        )}
                        <span className="text-sm font-bold text-slate-900">
                          ปี พ.ศ. {yObj.yearBe}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          ({yObj.months.length} เดือนที่มีการใช้งาน)
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-xs font-bold">
                        รวมทั้งปี {yObj.totalCount} ครั้ง
                      </span>
                    </button>

                    {isYearOpen && (
                      <div className="p-3 space-y-2 border-t border-slate-200 bg-white">
                        {yObj.months.map((mObj) => {
                          const mKey = `${mObj.yearBe}-${mObj.month}`;
                          const isOpenMonth = Boolean(expandedMonths[mKey]);
                          return (
                            <div key={mKey} className="rounded-lg border border-slate-200 overflow-hidden">
                              <button
                                type="button"
                                onClick={() => toggleMonth(mKey)}
                                className="w-full px-3.5 py-2 bg-slate-50/70 hover:bg-slate-100 flex items-center justify-between text-xs transition cursor-pointer"
                              >
                                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                                  {isOpenMonth ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                                  <span>{mObj.monthName} {mObj.yearBe}</span>
                                </span>
                                <span className="font-mono font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                                  {mObj.count} ครั้ง
                                </span>
                              </button>
                              {isOpenMonth && (
                                <div className="p-2.5 space-y-1 bg-white border-t border-slate-100 max-h-36 overflow-y-auto">
                                  {mObj.entries.map((entry, idx) => (
                                    <div key={entry.iso + idx} className="flex items-center justify-between px-2.5 py-1 text-[11.5px] text-slate-700 bg-slate-50 rounded">
                                      <span>ครั้งที่ {mObj.entries.length - idx}</span>
                                      <span className="font-mono">{entry.dateTh} • {entry.timeTh}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {stats.totalCount === 0 && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
              ระบบจะเริ่มบันทึกสถิติการเข้าระบบอัตโนมัติทันทีเมื่อสมาชิกท่านนี้เข้าสู่ระบบครั้งถัดไป
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs shrink-0">
          <span className="text-slate-500">
            * เดือนที่ไม่มีการใช้งานจะไม่แสดงชื่อเดือน
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition cursor-pointer"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
}
