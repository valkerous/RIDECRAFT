/** Ngày theo lịch local YYYY-MM-DD */
export function localDateISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Thứ Hai đầu tuần (ISO week style) theo local. */
export function startOfWeekMonday(d: Date): Date {
  const date = new Date(d)
  const day = date.getDay()
  const diff = date.getDate() - day + (day === 0 ? -6 : 1)
  date.setDate(diff)
  date.setHours(0, 0, 0, 0)
  return date
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export function parseLocalDate(iso: string): Date {
  if (!iso || typeof iso !== 'string') return new Date()
  const parts = iso.split('-')
  if (parts.length < 3) return new Date()
  const [y, m, day] = parts.map(Number)
  return new Date(y, m - 1, day, 0, 0, 0, 0)
}

const SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const

/** index 0 = CN … 6 = T7 theo getDay() */
export function weekdayShortViFromGetDay(getDay: number): string {
  return SHORT[getDay] ?? 'T2'
}

/** Ví dụ Thứ 2, Chủ nhật — dùng cho danh sách tuần. */
export function weekdayLongViHeading(d: Date): string {
  const gd = d.getDay()
  if (gd === 0) return 'Chủ nhật'
  return `Thứ ${gd + 1}`
}

export function formatMonthDayVi(iso: string): string {
  const d = parseLocalDate(iso)
  return `${String(d.getDate()).padStart(2, '0')} Tháng ${d.getMonth() + 1}`
}

/** Ví dụ: Thứ Năm, 11 Tháng 4 */
export function formatWeekdayMonthDayVi(iso: string): string {
  const d = parseLocalDate(iso)
  return `${weekdayLongViHeading(d)}, ${d.getDate()} Tháng ${d.getMonth() + 1}`
}

export function formatMonthYearVi(year: number, month: number): string {
  return `Tháng ${month}, ${year}`
}

export function addMonths(d: Date, months: number): Date {
  const x = new Date(d)
  x.setMonth(x.getMonth() + months)
  return x
}

export type MonthCalendarCell = {
  dateISO: string
  inCurrentMonth: boolean
}

/** Lưới tháng T2–CN, gồm ngày tháng trước/sau (màu xám trên UI). */
export function monthCalendarGrid(year: number, month: number): MonthCalendarCell[] {
  const first = new Date(year, month - 1, 1)
  const lastDay = new Date(year, month, 0).getDate()
  const startPad = (first.getDay() + 6) % 7
  const cells: MonthCalendarCell[] = []

  const prevMonthLast = new Date(year, month - 1, 0).getDate()
  for (let i = startPad - 1; i >= 0; i--) {
    const day = prevMonthLast - i
    const prevMonth = month === 1 ? 12 : month - 1
    const prevYear = month === 1 ? year - 1 : year
    cells.push({
      dateISO: localDateISO(new Date(prevYear, prevMonth - 1, day)),
      inCurrentMonth: false,
    })
  }

  for (let day = 1; day <= lastDay; day++) {
    cells.push({
      dateISO: localDateISO(new Date(year, month - 1, day)),
      inCurrentMonth: true,
    })
  }

  let nextDay = 1
  const nextMonth = month === 12 ? 1 : month + 1
  const nextYear = month === 12 ? year + 1 : year
  while (cells.length % 7 !== 0) {
    cells.push({
      dateISO: localDateISO(new Date(nextYear, nextMonth - 1, nextDay)),
      inCurrentMonth: false,
    })
    nextDay += 1
  }

  return cells
}

/** @deprecated Dùng `monthCalendarGrid` */
export function monthCalendarCells(year: number, month: number): (string | null)[] {
  return monthCalendarGrid(year, month).map((c) => c.dateISO)
}

export function monthRangeISO(year: number, month: number): { from: string; to: string } {
  const from = localDateISO(new Date(year, month - 1, 1))
  const to = localDateISO(new Date(year, month, 0))
  return { from, to }
}

export function formatWeekRangeLabel(mondayISO: string): string {
  const mon = parseLocalDate(mondayISO)
  const sun = addDays(mon, 6)
  return `${mon.getDate()} - ${sun.getDate()} Tháng ${sun.getMonth() + 1}`
}

/** Chọn hôm nay nếu nằm trong tuần, không thì Thứ Hai tuần đó. */
export function defaultSelectedDateInWeek(weekMonday: Date): string {
  const today = localDateISO(new Date())
  const end = localDateISO(addDays(weekMonday, 6))
  const start = localDateISO(weekMonday)
  if (today >= start && today <= end) return today
  return start
}

export function clampDateToRange(d: Date, min: Date, max: Date): Date {
  const t = d.getTime()
  if (t < min.getTime()) return new Date(min)
  if (t > max.getTime()) return new Date(max)
  return new Date(d)
}
