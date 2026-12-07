/**
 * Login History & Frequency Analytics Utilities
 * Tracks per-member login timestamps and groups them by Buddhist Year (พ.ศ.) and Month,
 * omitting any month or year with zero activity.
 */

export const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export function formatThaiDateTime(isoString) {
  if (!isoString) return { dateTh: '-', timeTh: '-', fullTh: '-' };
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return { dateTh: '-', timeTh: '-', fullTh: '-' };

  const day = d.getDate();
  const monthIdx = d.getMonth();
  const yearBe = d.getFullYear() + 543;
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');

  const dateTh = `${day} ${THAI_MONTHS_SHORT[monthIdx]} ${yearBe}`;
  const timeTh = `${hh}:${mm} น.`;
  return {
    dateTh,
    timeTh,
    fullTh: `${dateTh} เวลา ${timeTh}`,
  };
}

/**
 * Extract normalized login history timestamps (ISO strings, newest first) for a member
 */
export function getMemberLoginTimestamps(member) {
  if (!member) return [];
  const raw = Array.isArray(member.loginHistory) ? member.loginHistory : [];
  const valid = raw.filter((ts) => {
    if (!ts) return false;
    const d = new Date(ts);
    return !Number.isNaN(d.getTime());
  });

  if (valid.length === 0 && member.lastLoginAt) {
    const d = new Date(member.lastLoginAt);
    if (!Number.isNaN(d.getTime())) valid.push(member.lastLoginAt);
  }

  // Sort newest first
  return [...valid].sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
}

/**
 * Group login timestamps by Buddhist Year (พ.ศ.) and Month (1-12).
 * Months with 0 logins are strictly omitted from year/month lists.
 */
export function buildLoginStats(member, referenceDate = new Date()) {
  const timestamps = getMemberLoginTimestamps(member);
  const currentYearBe = referenceDate.getFullYear() + 543;
  const currentMonth = referenceDate.getMonth() + 1;
  const currentMonthName = THAI_MONTHS_FULL[currentMonth - 1];

  const yearMap = new Map();

  for (const iso of timestamps) {
    const d = new Date(iso);
    const yearBe = d.getFullYear() + 543;
    const month = d.getMonth() + 1;

    if (!yearMap.has(yearBe)) {
      yearMap.set(yearBe, {
        yearBe,
        isCurrentYear: yearBe === currentYearBe,
        totalCount: 0,
        monthMap: new Map(),
      });
    }

    const yGroup = yearMap.get(yearBe);
    yGroup.totalCount += 1;

    if (!yGroup.monthMap.has(month)) {
      yGroup.monthMap.set(month, {
        yearBe,
        month,
        monthName: THAI_MONTHS_FULL[month - 1],
        monthShort: THAI_MONTHS_SHORT[month - 1],
        isCurrentMonth: yearBe === currentYearBe && month === currentMonth,
        count: 0,
        entries: [],
      });
    }

    const mGroup = yGroup.monthMap.get(month);
    mGroup.count += 1;
    const fmt = formatThaiDateTime(iso);
    mGroup.entries.push({
      iso,
      dateTh: fmt.dateTh,
      timeTh: fmt.timeTh,
      fullTh: fmt.fullTh,
    });
  }

  // Convert maps to sorted arrays (newest year & newest month first)
  const years = Array.from(yearMap.values())
    .sort((a, b) => b.yearBe - a.yearBe)
    .map((y) => ({
      yearBe: y.yearBe,
      isCurrentYear: y.isCurrentYear,
      totalCount: y.totalCount,
      months: Array.from(y.monthMap.values()).sort((a, b) => b.month - a.month),
    }));

  const currentYearObj = years.find((y) => y.yearBe === currentYearBe) || null;
  const currentMonthObj =
    currentYearObj?.months.find((m) => m.month === currentMonth) || null;
  const otherCurrentYearMonths =
    currentYearObj?.months.filter((m) => m.month !== currentMonth) || [];
  const previousYears = years.filter((y) => y.yearBe !== currentYearBe);

  const lastLogin = timestamps.length > 0 ? formatThaiDateTime(timestamps[0]) : null;

  return {
    totalCount: timestamps.length,
    currentYearBe,
    currentMonth,
    currentMonthName,
    currentYearCount: currentYearObj?.totalCount || 0,
    currentMonthCount: currentMonthObj?.count || 0,
    currentMonthEntries: currentMonthObj?.entries || [],
    otherCurrentYearMonths,
    previousYears,
    years,
    lastLogin,
  };
}
