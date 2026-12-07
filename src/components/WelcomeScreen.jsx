import React from 'react';
import { ArrowRight, Radio, ShieldCheck, Waves } from 'lucide-react';
import AssociationLogo from './AssociationLogo';
import DeveloperCredit from './DeveloperCredit';
import { getSectionTheme, getOverlayGradient } from '../utils/themeUtils';

export default function WelcomeScreen({ settings, onEnterWebsite }) {
  const welcomeTheme = getSectionTheme(settings, 'welcome');
  const bgImage =
    welcomeTheme.bgUrl ||
    settings?.heroBgUrl ||
    'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=2000&q=80';
  const bgOpacity = Math.max((welcomeTheme.opacity ?? 85) / 100, 0.3);
  const overlayGradient = getOverlayGradient(welcomeTheme.overlayType, 'ocean-deep');

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden bg-[#011424] text-white selection:bg-cyan-500 selection:text-white">
      {/* Dynamic Admin-Configurable Background Image */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-700 scale-105 pointer-events-none"
        style={{
          backgroundImage: `url('${bgImage}')`,
          opacity: bgOpacity,
        }}
      />

      {/* Oceanic Gradient Overlay */}
      <div className={`absolute inset-0 bg-gradient-to-b ${overlayGradient} pointer-events-none`} />

      {/* Subtle Ambient Radio & Sea Wave Decorations */}
      <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(#38bdf8_1.5px,transparent_1.5px)] [background-size:28px_28px]" />
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[540px] h-[260px] bg-cyan-400/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-12 right-10 w-80 h-80 bg-sky-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Center Welcome Content */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-12 pt-[max(calc(env(safe-area-inset-top,0px)+28px),48px)] text-center">
        <div className="w-full max-w-3xl mx-auto flex flex-col items-center space-y-6 sm:space-y-8 animate-in fade-in zoom-in-95 duration-500">
          {/* Official Association Logo */}
          <div className="relative">
            <div className="absolute -inset-3 rounded-full bg-cyan-400/25 blur-xl animate-pulse pointer-events-none" />
            <div className="relative p-1.5 rounded-full bg-gradient-to-br from-cyan-300/70 via-sky-500/40 to-amber-300/70 shadow-[0_0_40px_rgba(0,180,216,0.35)]">
              <AssociationLogo
                customUrl={settings?.customLogoUrl}
                className="w-28 h-28 sm:w-36 sm:h-36 rounded-full shadow-2xl"
                clickable={false}
              />
            </div>
          </div>

          {/* Official Welcome Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#012038]/80 backdrop-blur-md border border-cyan-400/40 text-cyan-200 text-xs sm:text-sm font-medium shadow-lg">
            <Radio className="w-4 h-4 text-amber-300 animate-pulse" />
            <span>ยินดีต้อนรับสู่เว็บไซต์อย่างเป็นทางการ</span>
          </div>

          {/* Association Name & Callsign */}
          <div className="space-y-2.5 sm:space-y-3">
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-snug drop-shadow-[0_4px_16px_rgba(0,0,0,0.5)]">
              {settings?.associationNameTh || 'สมาคมวิทยุสมัครเล่นสมิหลาจังหวัดสงขลา'}
            </h1>
            <p className="text-cyan-200 font-mono text-xs sm:text-base font-semibold tracking-wider uppercase drop-shadow">
              {settings?.associationNameEn || 'SAMILA AMATEUR RADIO ASSOCIATION OF SONGKHLA PROVINCE'}
            </p>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-lg bg-slate-950/60 border border-amber-400/40 text-amber-300 font-mono text-xs sm:text-sm font-bold tracking-widest">
              <span>OFFICIAL CALLSIGN : {settings?.officialCallsign || 'HS9AS'}</span>
            </div>
          </div>

          {/* Tagline / Motto */}
          <p className="max-w-xl text-slate-100/90 text-sm sm:text-base font-light leading-relaxed drop-shadow">
            {settings?.tagline || 'มิตรภาพไร้พรมแดน สื่อสารเพื่อสาธารณประโยชน์ ข่ายสำรองฉุกเฉินยามภัยพิบัติ'}
          </p>

          {/* Center Primary Action Button: เข้าชมเว็บ */}
          <div className="pt-2 sm:pt-4 flex flex-col items-center gap-4 w-full">
            <button
              type="button"
              onClick={onEnterWebsite}
              className="group relative inline-flex items-center justify-center gap-3 px-10 sm:px-14 py-4 sm:py-4.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 hover:from-amber-300 hover:via-yellow-200 hover:to-amber-300 text-slate-950 font-extrabold text-base sm:text-lg shadow-[0_12px_35px_rgba(251,191,36,0.38)] hover:shadow-[0_16px_45px_rgba(251,191,36,0.55)] transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer ring-2 ring-amber-200/70"
            >
              <span>เข้าชมเว็บ</span>
              <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 text-slate-950 transition-transform duration-300 group-hover:translate-x-1.5" />
            </button>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] sm:text-xs text-cyan-100/80 bg-[#012038]/65 backdrop-blur-md px-4 py-2 rounded-xl border border-cyan-400/25">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>ลงทะเบียนเข้าชมเว็บไซต์ฟรี ไม่มีค่าใช้จ่าย</span>
              </span>
              <span className="hidden sm:inline text-cyan-500/60">•</span>
              <span className="inline-flex items-center gap-1.5">
                <Waves className="w-3.5 h-3.5 text-cyan-300" />
                <span>ความถี่รีพีทเตอร์ {settings?.radioFrequencyRepeater?.split(' ')[0] || '145.6750 MHz'}</span>
              </span>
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
