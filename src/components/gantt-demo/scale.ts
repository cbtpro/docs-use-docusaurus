export const MS_PER_DAY = 86_400_000;

export interface TimeScale {
  originDay: number;
  pxPerDay: number;
}

export type Zoom = 'day' | 'week' | 'month';

export const ZOOM_PX: Record<Zoom, number> = {
  day: 34,
  week: 16,
  month: 8,
};

export function dayToX(scale: TimeScale, day: number): number {
  return (day - scale.originDay) * scale.pxPerDay;
}

export function xToDay(scale: TimeScale, x: number): number {
  return scale.originDay + Math.floor(x / scale.pxPerDay);
}

export function ymdToDay(year: number, month: number, date: number): number {
  return Math.floor(Date.UTC(year, month, date) / MS_PER_DAY);
}

export function dayToDate(day: number): Date {
  return new Date(day * MS_PER_DAY);
}

export function monthStart(day: number): number {
  const date = dayToDate(day);
  return ymdToDay(date.getUTCFullYear(), date.getUTCMonth(), 1);
}

export function nextMonthStart(day: number): number {
  const date = dayToDate(day);
  return ymdToDay(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
}

export function mondayOf(day: number): number {
  const weekday = (dayToDate(day).getUTCDay() + 6) % 7;
  return day - weekday;
}

export function isoWeek(day: number): number {
  const target = dayToDate(day);
  const weekday = (target.getUTCDay() + 6) % 7;
  const thursday = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate() - weekday + 3),
  );
  const firstThursday = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 4));
  const firstWeekday = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstWeekday + 3);
  return 1 + Math.round((thursday.getTime() - firstThursday.getTime()) / (7 * MS_PER_DAY));
}

export interface Tick {
  day: number;
  label: string;
  width: number;
}

export function buildTicks(
  zoom: Zoom,
  scale: TimeScale,
  origin: number,
  days: number,
): Tick[] {
  if (zoom === 'day') {
    return Array.from({length: days}, (_, i) => ({
      day: origin + i,
      label: String(dayToDate(origin + i).getUTCDate()),
      width: scale.pxPerDay,
    }));
  }

  if (zoom === 'week') {
    const ticks: Tick[] = [];
    let cursor = mondayOf(origin);
    while (cursor < origin + days) {
      const start = Math.max(cursor, origin);
      const end = Math.min(cursor + 7, origin + days);
      ticks.push({
        day: start,
        label: `W${isoWeek(cursor)}`,
        width: (end - start) * scale.pxPerDay,
      });
      cursor += 7;
    }
    return ticks;
  }

  const ticks: Tick[] = [];
  let cursor = monthStart(origin);
  while (cursor < origin + days) {
    const start = Math.max(cursor, origin);
    const end = Math.min(nextMonthStart(cursor), origin + days);
    const date = dayToDate(cursor);
    ticks.push({
      day: start,
      label: `${date.getUTCFullYear()} 年 ${date.getUTCMonth() + 1} 月`,
      width: (end - start) * scale.pxPerDay,
    });
    cursor = nextMonthStart(cursor);
  }
  return ticks;
}
