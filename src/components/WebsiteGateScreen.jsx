import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  Lock,
  User,
  UserPlus,
  Globe,
  Award,
} from 'lucide-react';
import AssociationLogo from './AssociationLogo';
import DeveloperCredit from './DeveloperCredit';
import { demoAccounts } from '../data/mockData';
import { getSectionTheme, getOverlayGradient } from '../utils/themeUtils';

export default function WebsiteGateScreen({
  settings,
  membersList = [],
  onLoginSuccess,
  onOpenWebsiteRegister,
  onBackToWelcome,
}) {
  const [identifierInput, setIdentifierInput] = useState('');
  const [last4Input, setLast4Input] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  const loginTheme = getSectionTheme(settings, 'login');
  const bgImage =
    loginTheme.bgUrl ||
    settings?.heroBgUrl ||
    'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=2000&q=80';
  const bgOpacity = Math.max((loginTheme.opacity ?? 85) / 100, 0.35);
  const overlayGradient = getOverlayGradient(loginTheme.overlayType, 'ocean-wave');

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setLoginError('');

    const cleanInput = identifierInput.trim();
    const cleanInputDigits = cleanInput.replace(/\D/g, '');
    const cleanLast4 = last4Input.trim().replace(/\D/g, '');

    if (!cleanInput) {
      setLoginError('กรุณากรอกเบอร์โทรศัพท์ หรือ นามเรียกขาน (Callsign)');
      return;
    }
    if (!cleanLast4 || cleanLast4.length !== 4) {
      setLoginError('กรุณากรอกเลขท้ายบัตรประชาชน 4 ตัว (รหัสผ่าน)');
      return;
    }

    // Combine live membersList + demoAccounts (live membersList takes priority)
    const combinedAccounts = [...membersList];
    demoAccounts.forEach((acc) => {
      const exists = combinedAccounts.some(
        (m) =>
          (acc.id && m.id === acc.id) ||
          (acc.citizenId && m.citizenId && String(m.citizenId).replace(/\D/g, '') === String(acc.citizenId).replace(/\D/g, ''))
      );
      if (!exists) combinedAccounts.push(acc);
    });

    const found = combinedAccounts.find((acc) => {
      const accCallsign = String(acc.callsign || '').trim().toUpperCase();
      const accUsername = String(acc.username || '').trim().toLowerCase();
      const accPhoneDigits = String(acc.phone || '').replace(/\D/g, '');
      const accCitizenDigits = String(acc.citizenId || '').replace(/\D/g, '');

      const matchCallsign = accCallsign && accCallsign !== '-' && accCallsign === cleanInput.toUpperCase();
      const matchUsername = accUsername && accUsername === cleanInput.toLowerCase();
      const matchPhone = cleanInputDigits.length >= 9 && accPhoneDigits && accPhoneDigits === cleanInputDigits;
      const matchCitizen = cleanInputDigits.length === 13 && accCitizenDigits && accCitizenDigits === cleanInputDigits;

      return matchCallsign || matchUsername || matchPhone || matchCitizen;
    });

    if (!found) {
      setLoginError(
        'ไม่พบข้อมูลผู้ใช้งานนี้ในระบบ กรุณากดปุ่ม "ลงทะเบียนเว็บไซต์" ด้านล่างเพื่อสร้างบัญชีเข้าชมเว็บไซต์ฟรี'
      );
      return;
    }

    const foundCitizenDigits = String(found.citizenId || '').replace(/\D/g, '');
    const expectedLast4 = String(found.last4Id || (foundCitizenDigits.length >= 4 ? foundCitizenDigits.slice(-4) : '')).trim();
    const isOwnerAccount = found.callsign === 'E26ECG' || found.isSuperAdmin;

    const passMatches =
      (expectedLast4 && expectedLast4 === cleanLast4) ||
      (foundCitizenDigits && foundCitizenDigits.endsWith(cleanLast4)) ||
      (isOwnerAccount && cleanLast4 === '5532');

    if (passMatches) {
      onLoginSuccess(found);
    } else {
      setLoginError('รหัสผ่านไม่ถูกต้อง กรุณากรอกเลขท้ายบัตรประชาชน 4 ตัวท้ายของท่าน');
    }
  };

  const handleQuickFill = (account) => {
    setIdentifierInput(account.callsign !== '-' ? account.callsign : account.phone);
    setLast4Input(account.last4Id || '5532');
    setLoginError('');
  };

  const handleForgotPassword = () => {
    alert(
      'ระบบลืมรหัสผ่าน:\n\n' +
        "รหัสผ่านเข้าสู่ระบบของท่านคือ 'เลขบัตรประชาชน 4 ตัวท้าย'\n" +
        'หากท่านยังไม่เคยลงทะเบียนเว็บไซต์ กรุณากดปุ่ม "ลงทะเบียนเว็บไซต์" เพื่อเข้าชมเว็บไซต์ฟรี\n\n' +
        'หากต้องการความช่วยเหลือ กรุณาติดต่อนายทะเบียนสมาคมฯ\n' +
        'โทร: ' +
        (settings?.contactPhone || '093-792-5665')
    );
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden bg-[#011424] text-white">
      {/* Dynamic Admin-Configurable Background Image */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-700 scale-105 pointer-events-none"
        style={{
          backgroundImage: `url('${bgImage}')`,
          opacity: bgOpacity,
        }}
      />

      {/* Oceanic Gradient Overlay */}
      <div className={`absolute inset-0 bg-gradient-to-r ${overlayGradient} pointer-events-none`} />

      {/* Decorative Patterns */}
      <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(#38bdf8_1.5px,transparent_1.5px)] [background-size:24px_24px]" />
      <div className="absolute top-1/4 left-10 w-96 h-96 bg-cyan-400/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-sky-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Minimal Top Brand Bar */}
      <header className="relative z-20 w-full bg-[#012038]/75 backdrop-blur-md border-b border-cyan-400/30 pt-[max(calc(env(safe-area-inset-top,0px)+12px),18px)] pb-3 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AssociationLogo customUrl={settings?.customLogoUrl} className="w-10 h-10 sm:w-11 sm:h-11 rounded-full shrink-0 shadow-md" />
            <div className="min-w-0">
              <p className="text-xs sm:text-base font-bold text-white truncate">
                {settings?.associationNameTh || 'สมาคมวิทยุสมัครเล่นสมิหลาจังหวัดสงขลา'}
              </p>
              <p className="text-[10px] sm:text-xs text-cyan-200/85 truncate">
                {settings?.associationNameEn || 'Samila Amateur Radio Association of Songkhla Province'}
              </p>
            </div>
          </div>

          {onBackToWelcome && (
            <button
              type="button"
              onClick={onBackToWelcome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-cyan-300/30 text-cyan-100 text-xs font-semibold transition cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>กลับหน้าต้อนรับ</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex items-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Column: Association Identity & 3-Step Flow */}
            <div className="lg:col-span-6 text-center lg:text-left space-y-5">
              <div className="space-y-1.5">
                <h1 className="text-xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-snug">
                  {settings?.associationNameTh || 'สมาคมวิทยุสมัครเล่นสมิหลาจังหวัดสงขลา'}
                </h1>
                <p className="text-sky-300 font-mono text-xs sm:text-sm font-semibold tracking-wider">
                  SAMILA AMATEUR RADIO ASSOCIATION • CALLSIGN: {settings?.officialCallsign || 'HS9AS'}
                </p>
                <p className="text-slate-200 text-xs sm:text-base font-light leading-relaxed pt-1">
                  {settings?.tagline}
                </p>
              </div>

              {/* 3-Step Journey Box */}
              <div className="bg-[#012038]/75 backdrop-blur-md border border-cyan-400/30 rounded-2xl p-4 sm:p-5 text-left space-y-3 shadow-xl">
                <p className="text-xs font-bold text-cyan-300 tracking-wide uppercase">
                  ขั้นตอนการเข้าใช้งานเว็บไซต์สมาคมฯ
                </p>
                <div className="space-y-2.5 text-xs sm:text-sm">
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <div>
                      <p className="font-bold text-white flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-amber-300" />
                        <span>ลงทะเบียนเว็บไซต์ (ฟรี ไม่มีค่าใช้จ่าย)</span>
                      </p>
                      <p className="text-[11.5px] text-slate-300 font-light">
                        กรอกชื่อ-นามสกุล เบอร์โทร เลขบัตร 13 หลัก นามเรียกขาน (ถ้ามี) และรูปถ่าย
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-cyan-500 text-slate-950 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <div>
                      <p className="font-bold text-white flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-cyan-300" />
                        <span>เข้าสู่ระบบและเข้าชมข้อมูลเว็บไซต์ได้ทันที</span>
                      </p>
                      <p className="text-[11.5px] text-slate-300 font-light">
                        ดูข่าวสาร ประกาศ สถานีทวนสัญญาณ ความถี่ และข้อมูลบริการต่าง ๆ ของสมาคมฯ
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-emerald-500 text-slate-950 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <div>
                      <p className="font-bold text-white flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-emerald-300" />
                        <span>สมัครสมาชิกสมาคม (เมื่อท่านพร้อม)</span>
                      </p>
                      <p className="text-[11.5px] text-slate-300 font-light">
                        กดปุ่ม “สมัครสมาชิกสมาคม” มุมขวาบนของเว็บไซต์เพื่อยื่นสมัครสมาชิกอย่างเป็นทางการได้ตลอดเวลา
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Login & Website Registration Card */}
            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <div className="w-full max-w-md bg-[#012440]/92 backdrop-blur-xl rounded-2xl border-2 border-cyan-400/50 shadow-[0_15px_45px_rgba(0,180,216,0.28)] p-6 sm:p-7 relative overflow-hidden">
                {/* Decorative Glow */}
                <div className="absolute -top-16 -right-16 w-36 h-36 bg-cyan-400/25 rounded-full blur-2xl pointer-events-none" />

                {/* Card Header */}
                <div className="flex items-center justify-between border-b border-slate-700/80 pb-4 mb-5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-sky-600/30 border border-sky-400/40 flex items-center justify-center text-sky-300">
                      <KeyRound className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-bold text-white leading-tight">
                        เข้าสู่ระบบเว็บไซต์
                      </h2>
                      <p className="text-[11px] text-slate-300">
                        กรุณาเข้าสู่ระบบ หรือลงทะเบียนเว็บไซต์ก่อนเข้าชม
                      </p>
                    </div>
                  </div>

                  <span className="text-[11px] text-sky-300 font-mono bg-sky-950/80 px-2 py-0.5 rounded border border-sky-700/60">
                    {settings?.officialCallsign || 'HS9AS'}
                  </span>
                </div>

                {/* Error Alert */}
                {loginError && (
                  <div className="mb-4 p-3 bg-rose-950/80 border border-rose-700/80 rounded-xl text-rose-200 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                    <span className="leading-relaxed">{loginError}</span>
                  </div>
                )}

                {/* LOGIN FORM */}
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  {/* Username: Phone or Callsign */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                      ชื่อผู้ใช้งาน (เบอร์โทรศัพท์ หรือ นามเรียกขาน)
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-sky-400">
                        <User className="w-4 h-4" />
                      </span>
                      <input
                        type="text"
                        value={identifierInput}
                        onChange={(e) => setIdentifierInput(e.target.value)}
                        placeholder="เช่น 093-xxx-xxxx หรือ E26ECG / HS9xxx"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-slate-950/75 border border-slate-700 rounded-xl text-xs sm:text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition"
                        required
                      />
                    </div>
                  </div>

                  {/* Password: Last 4 digits of Citizen ID */}
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-xs font-semibold text-slate-200">
                        รหัสผ่าน (เลขบัตรประชาชน 4 ตัวท้าย)
                      </label>
                      <span className="text-[10px] text-cyan-300 font-mono">ตัวเลข 4 หลัก</span>
                    </div>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-sky-400">
                        <Lock className="w-4 h-4" />
                      </span>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        maxLength={4}
                        inputMode="numeric"
                        value={last4Input}
                        onChange={(e) => setLast4Input(e.target.value.replace(/\D/g, ''))}
                        placeholder="กรอกเลข 4 ตัวท้ายบัตรประชาชน"
                        className="w-full pl-10 pr-10 py-2.5 bg-slate-950/75 border border-slate-700 rounded-xl text-xs sm:text-sm font-mono tracking-widest text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-200 cursor-pointer"
                        title={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* BUTTON ROW 1: เข้าสู่ระบบ + ลืมรหัส */}
                  <div className="pt-1 flex items-center gap-2">
                    <button
                      type="submit"
                      className="w-[70%] py-3 bg-gradient-to-r from-sky-600 via-sky-700 to-blue-700 hover:from-sky-500 hover:to-blue-600 text-white font-bold rounded-xl shadow-lg hover:shadow-sky-500/25 transition text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4 shrink-0" />
                      <span>เข้าสู่ระบบ</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="w-[30%] py-3 bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 hover:text-white border border-slate-700 hover:border-slate-600 font-medium rounded-xl transition text-xs sm:text-sm flex items-center justify-center gap-1 cursor-pointer"
                      title="คลิกเพื่อดูคำแนะนำการลืมรหัสผ่าน"
                    >
                      <HelpCircle className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      <span>ลืมรหัส</span>
                    </button>
                  </div>

                  {/* Divider */}
                  <div className="relative flex items-center py-1">
                    <div className="flex-grow border-t border-slate-700/80" />
                    <span className="shrink mx-3 text-[11px] text-slate-400">ยังไม่เคยลงทะเบียนเข้าชมเว็บ?</span>
                    <div className="flex-grow border-t border-slate-700/80" />
                  </div>

                  {/* BUTTON ROW 2: ลงทะเบียนเว็บไซต์ */}
                  <div>
                    <button
                      type="button"
                      onClick={onOpenWebsiteRegister}
                      className="w-full py-3 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-extrabold rounded-xl shadow-md hover:shadow-lg transition text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4 text-slate-950 shrink-0" />
                      <span>ลงทะเบียนเว็บไซต์ (เข้าชมเว็บฟรี)</span>
                    </button>
                  </div>
                </form>

                {/* Owner Quick-Fill Shortcut */}
                {demoAccounts[0] && (
                  <div className="mt-5 pt-4 border-t border-slate-800">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2 text-center">
                      เข้าสู่ระบบผู้ดูแลหลัก (เจ้าของแอป):
                    </p>
                    <button
                      type="button"
                      onClick={() => handleQuickFill(demoAccounts[0])}
                      className="w-full p-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-left transition cursor-pointer flex items-center justify-between text-xs"
                      title="เข้าสู่ระบบ ผอ.โต๊ด (E26ECG)"
                    >
                      <div>
                        <span className="font-mono font-bold text-amber-300">E26ECG</span>
                        <span className="text-[11px] text-slate-300 ml-2">ผอ.โต๊ด (เจ้าของแอป / แอดมิน)</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">PIN: 5532</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Discreet Credit */}
      <div className="relative z-10">
        <DeveloperCredit variant="dark" />
      </div>
    </div>
  );
}
