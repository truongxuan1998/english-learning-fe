const dayFmt = new Intl.DateTimeFormat('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' });

/** '2026-11-26' -> 'Th 5, 26/11'. Parsed by hand: new Date('YYYY-MM-DD') is UTC and can shift the day. */
export function formatStudyDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return dayFmt.format(new Date(y, m - 1, d));
}
