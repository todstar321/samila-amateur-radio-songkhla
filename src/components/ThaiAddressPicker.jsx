import React, { useMemo } from 'react';
import { MapPin, CheckCircle2 } from 'lucide-react';
import thaiAddressData from '../data/thaiAddressData.json';

/**
 * Formats structured Thai address fields into an official single-line Thai address string
 * compatible with Association documents (without trailing postal code).
 */
export function formatStructuredThaiAddress(addr = {}) {
  const parts = [];
  if (addr.houseNo && addr.houseNo.trim()) {
    parts.push(addr.houseNo.trim());
  }
  if (addr.moo && addr.moo.trim()) {
    const cleanMoo = addr.moo.trim().replace(/^หมู่(?:ที่)?\s*/i, '');
    if (cleanMoo) parts.push(`หมู่ ${cleanMoo}`);
  }
  if (addr.village && addr.village.trim()) {
    parts.push(addr.village.trim());
  }

  const isBangkok = addr.province === 'กรุงเทพมหานคร';
  if (addr.subdistrict) {
    parts.push(isBangkok ? `แขวง${addr.subdistrict}` : `ต.${addr.subdistrict}`);
  }
  if (addr.district) {
    parts.push(isBangkok ? `เขต${addr.district}` : `อ.${addr.district}`);
  }
  if (addr.province) {
    parts.push(isBangkok ? addr.province : `จ.${addr.province}`);
  }

  return parts.join(' ').trim();
}

export const EMPTY_THAI_ADDRESS = {
  houseNo: '',
  moo: '',
  village: '',
  province: '',
  district: '',
  subdistrict: '',
  postalCode: '',
};

/**
 * ThaiAddressPicker
 * Structured Province -> District -> Subdistrict selector covering all 77 provinces of Thailand,
 * with automatic 5-digit postal code lookup, plus House No., Moo, and Village/Road fields.
 */
export default function ThaiAddressPicker({
  value = EMPTY_THAI_ADDRESS,
  onChange,
  label = 'ที่อยู่ปัจจุบันที่สามารถติดต่อได้',
  required = true,
  showPostalField = true,
}) {
  const provinces = useMemo(() => {
    const all = Object.keys(thaiAddressData);
    // Put สงขลา first for quick access while keeping all 77 provinces sorted alphabetically
    return all;
  }, []);

  const districts = useMemo(() => {
    if (!value.province || !thaiAddressData[value.province]) return [];
    return Object.keys(thaiAddressData[value.province]);
  }, [value.province]);

  const subdistricts = useMemo(() => {
    if (!value.province || !value.district) return [];
    return thaiAddressData[value.province]?.[value.district] || [];
  }, [value.province, value.district]);

  const handleFieldChange = (field, nextVal) => {
    const updated = { ...value, [field]: nextVal };

    if (field === 'province') {
      updated.district = '';
      updated.subdistrict = '';
      updated.postalCode = '';
    } else if (field === 'district') {
      updated.subdistrict = '';
      updated.postalCode = '';
    } else if (field === 'subdistrict') {
      // Match either exact "name|zipcode" or name
      const [subName, explicitZip] = String(nextVal).split('|');
      updated.subdistrict = subName || '';
      if (explicitZip) {
        updated.postalCode = explicitZip;
      } else {
        const found = subdistricts.find(([name]) => name === subName);
        updated.postalCode = found ? found[1] : '';
      }
    }

    onChange(updated, formatStructuredThaiAddress(updated));
  };

  const formattedPreview = formatStructuredThaiAddress(value);
  const isBangkok = value.province === 'กรุงเทพมหานคร';

  // Determine current select value for subdistrict (handles duplicate subdistrict names with diff zipcodes)
  const selectedSubValue = useMemo(() => {
    if (!value.subdistrict) return '';
    const match = subdistricts.find(
      ([name, zip]) => name === value.subdistrict && (!value.postalCode || zip === value.postalCode)
    );
    if (match) return `${match[0]}|${match[1]}`;
    const first = subdistricts.find(([name]) => name === value.subdistrict);
    return first ? `${first[0]}|${first[1]}` : '';
  }, [value.subdistrict, value.postalCode, subdistricts]);

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-sky-700 shrink-0" />
          <span>{label}</span>
          {required && <span className="text-rose-600">*</span>}
        </label>

        {/* Quick-select Songkhla button */}
        {value.province !== 'สงขลา' && (
          <button
            type="button"
            onClick={() => handleFieldChange('province', 'สงขลา')}
            className="text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2.5 py-1 rounded-lg transition cursor-pointer"
          >
            เลือก จ.สงขลา ด่วน
          </button>
        )}
      </div>

      {/* Row 1: เลขที่บ้าน (บังคับ=แดงจนกว่าจะกรอก) + หมู่ที่ (ไม่บังคับ=เหลือง) + ชื่อหมู่บ้าน/ซอย/ถนน (ไม่บังคับ=เหลือง) */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-3">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            เลขที่บ้าน {required && <span className="text-rose-600">*</span>}
          </label>
          <input
            type="text"
            placeholder="เช่น 66 หรือ 123/4"
            value={value.houseNo || ''}
            onChange={(e) => handleFieldChange('houseNo', e.target.value)}
            className={`w-full px-3 py-2.5 border rounded-lg text-sm text-slate-900 focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none transition ${
              required && !String(value.houseNo || '').trim()
                ? 'border-l-4 border-l-rose-500 border-rose-300 bg-rose-50/40'
                : 'bg-white border-slate-300'
            }`}
            required={required}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            หมู่ที่ <span className="text-amber-700 font-normal">(ถ้ามี)</span>
          </label>
          <input
            type="text"
            placeholder="เช่น 2"
            value={value.moo || ''}
            onChange={(e) => handleFieldChange('moo', e.target.value)}
            className="w-full px-3 py-2.5 border border-l-4 border-l-amber-400 border-amber-300 bg-amber-50/30 rounded-lg text-sm text-slate-900 focus:bg-white focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none transition"
          />
        </div>

        <div className="sm:col-span-7">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            ชื่อหมู่บ้าน / อาคาร / ซอย / ถนน <span className="text-amber-700 font-normal">(ถ้ามี)</span>
          </label>
          <input
            type="text"
            placeholder="เช่น หมู่บ้านประกายทอง ซ.5 ถ.รามวิถี"
            value={value.village || ''}
            onChange={(e) => handleFieldChange('village', e.target.value)}
            className="w-full px-3 py-2.5 border border-l-4 border-l-amber-400 border-amber-300 bg-amber-50/30 rounded-lg text-sm text-slate-900 focus:bg-white focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none transition"
          />
        </div>
      </div>

      {/* Row 2: จังหวัด -> อำเภอ/เขต -> ตำบล/แขวง -> รหัสไปรษณีย์อัตโนมัติ */}
      <div className={`grid grid-cols-1 ${showPostalField ? 'sm:grid-cols-4' : 'sm:grid-cols-3'} gap-3`}>
        {/* จังหวัด */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            จังหวัด {required && <span className="text-rose-600">*</span>}
          </label>
          <select
            value={value.province || ''}
            onChange={(e) => handleFieldChange('province', e.target.value)}
            className={`w-full h-[42px] px-2.5 border rounded-lg text-sm text-slate-900 focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none transition ${
              required && !value.province
                ? 'border-l-4 border-l-rose-500 border-rose-300 bg-rose-50/40'
                : 'bg-white border-slate-300'
            }`}
            required={required}
          >
            <option value="">เลือกจังหวัด</option>
            <option value="สงขลา">สงขลา (จังหวัดหลัก)</option>
            <option disabled>──────────</option>
            {provinces.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        {/* อำเภอ / เขต */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBangkok ? 'เขต' : 'อำเภอ'} {required && <span className="text-rose-600">*</span>}
          </label>
          <select
            value={value.district || ''}
            onChange={(e) => handleFieldChange('district', e.target.value)}
            disabled={!value.province}
            className={`w-full h-[42px] px-2.5 border rounded-lg text-sm text-slate-900 focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none transition disabled:bg-slate-100 disabled:text-slate-400 ${
              required && value.province && !value.district
                ? 'border-l-4 border-l-rose-500 border-rose-300 bg-rose-50/40'
                : 'bg-white border-slate-300'
            }`}
            required={required}
          >
            <option value="">{value.province ? `เลือก${isBangkok ? 'เขต' : 'อำเภอ'}` : 'เลือกจังหวัดก่อน'}</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {/* ตำบล / แขวง */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBangkok ? 'แขวง' : 'ตำบล'} {required && <span className="text-rose-600">*</span>}
          </label>
          <select
            value={selectedSubValue}
            onChange={(e) => handleFieldChange('subdistrict', e.target.value)}
            disabled={!value.district}
            className={`w-full h-[42px] px-2.5 border rounded-lg text-sm text-slate-900 focus:border-sky-600 focus:ring-2 focus:ring-sky-200 outline-none transition disabled:bg-slate-100 disabled:text-slate-400 ${
              required && value.district && !value.subdistrict
                ? 'border-l-4 border-l-rose-500 border-rose-300 bg-rose-50/40'
                : 'bg-white border-slate-300'
            }`}
            required={required}
          >
            <option value="">{value.district ? `เลือก${isBangkok ? 'แขวง' : 'ตำบล'}` : 'เลือกอำเภอก่อน'}</option>
            {subdistricts.map(([subName, zip], idx) => (
              <option key={`${subName}-${zip}-${idx}`} value={`${subName}|${zip}`}>
                {subName} ({zip})
              </option>
            ))}
          </select>
        </div>

        {/* รหัสไปรษณีย์อัตโนมัติ */}
        {showPostalField && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
              <span>รหัสไปรษณีย์ {required && <span className="text-rose-600">*</span>}</span>
              {value.postalCode && (
                <span className="text-[10px] font-bold text-emerald-700">อัตโนมัติ</span>
              )}
            </label>
            <div className="relative">
              <input
                type="text"
                maxLength={5}
                value={value.postalCode || ''}
                onChange={(e) => handleFieldChange('postalCode', e.target.value.replace(/\D/g, ''))}
                placeholder="แสดงอัตโนมัติ"
                className={`w-full h-[42px] px-3 border rounded-lg text-sm font-mono font-bold tracking-widest outline-none transition ${
                  value.postalCode
                    ? 'bg-emerald-50/70 border-emerald-400 text-emerald-950'
                    : 'bg-slate-100 border-slate-300 text-slate-500'
                }`}
                required={required}
              />
              {value.postalCode && (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Live Formatted Official Address Preview */}
      {formattedPreview && (
        <div className="px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold text-slate-500">สรุปที่อยู่ที่จะแสดงในใบสมัคร:</span>
          <span className="font-semibold text-slate-900">
            {formattedPreview} {value.postalCode ? value.postalCode : ''}
          </span>
        </div>
      )}
    </div>
  );
}
