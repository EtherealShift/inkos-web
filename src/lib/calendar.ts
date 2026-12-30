/**
 * 古风小字：公历日期 + 星期 + 农历（Intl 中文农历，不支持时省略）+ 节气名（按月份给出当令节气，不做精确交节推算）。
 * 不编造农历：浏览器不支持 Intl 农历日历或结果无效时，只显示公历与星期。
 */

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']
const LUNAR_MONTHS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊']
const LUNAR_DAYS = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十']
const STEMS = '甲乙丙丁戊己庚辛壬癸'
const BRANCHES = '子丑寅卯辰巳午未申酉戌亥'

/** 每月当令节气的名称（按节气区间粗分，仅作古风小字点缀，不构成历法推算）。 */
const SEASON_TERMS = ['小寒', '立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪']

/** 农历年干支：如 2026 → 丙午。以 1984 甲子年为零点计算。 */
function sexagenaryYear(year: number): string {
  const offset = ((year - 1984) % 60 + 60) % 60
  return `${STEMS[offset % 10]}${BRANCHES[offset % 12]}`
}

/** 农历日期文本（Intl 中文农历）；不支持的浏览器返回空字符串。 */
export function lunarDateOf(date: Date): string {
  try {
    const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { month: 'numeric', day: 'numeric' }).formatToParts(date)
    const monthPart = parts.find(part => part.type === 'month')?.value || ''
    const dayPart = parts.find(part => part.type === 'day')?.value || ''
    if (!monthPart || !dayPart) return ''
    const isLeap = /闰|bis/i.test(monthPart)
    const monthNum = Number(monthPart.replace(/\D/g, ''))
    const dayNum = Number(dayPart.replace(/\D/g, ''))
    const monthName = monthNum >= 1 && monthNum <= 12 ? `${LUNAR_MONTHS[monthNum - 1]}月` : ''
    const dayName = dayNum >= 1 && dayNum <= 30 ? LUNAR_DAYS[dayNum - 1] : ''
    if (!monthName || !dayName) return ''
    return `${sexagenaryYear(date.getFullYear())}年 ${isLeap ? '闰' : ''}${monthName}${dayName}`
  } catch {
    return ''
  }
}

export interface CalendarCaption {
  /** 公历：如「2026 年 12 月 30 日」 */
  solar: string
  /** 星期：如「星期三」 */
  weekday: string
  /** 农历（可能为空） */
  lunar: string
  /** 当令节气名（粗分） */
  term: string
  /** 展示用整行 */
  text: string
}

export function calendarCaption(date: Date = new Date()): CalendarCaption {
  const solar = `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`
  const weekday = `星期${WEEKDAYS[date.getDay()]}`
  const lunar = lunarDateOf(date)
  const term = SEASON_TERMS[date.getMonth()] || ''
  const parts = [solar, weekday, lunar, term ? `${term}时令` : ''].filter(Boolean)
  return { solar, weekday, lunar, term, text: parts.join(' · ') }
}
