/** 文本与数字的轻量工具：字数统计、阅读时长、分类主色、简短日期。 */

const CJK = /[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff]/g

/** 中文字符 + 英文单词（标点不计入），用于“字数”展示。 */
export function countWords(text: string): number {
  if (!text) return 0
  const plain = text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~\-`|]/g, ' ')
  const cjk = (plain.match(CJK) || []).length
  const latin = (plain.replace(CJK, ' ').match(/[A-Za-z0-9]+/g) || []).length
  return cjk + latin
}

export function readingMinutesOf(words: number, fallback = 1): number {
  return Math.max(fallback || 1, Math.ceil(words / 400))
}

const CATEGORY_TONES = ['wall', 'glaze', 'blue', 'indigo', 'gold'] as const
export type CategoryTone = (typeof CATEGORY_TONES)[number]

/** 分类主色：按名称稳定取色，让同一分类在全站颜色一致。 */
export function categoryTone(name?: string | null): CategoryTone {
  const key = String(name || '').trim()
  if (!key) return 'indigo'
  let hash = 0
  for (let index = 0; index < key.length; index += 1) hash = (hash * 31 + key.charCodeAt(index)) >>> 0
  return CATEGORY_TONES[hash % CATEGORY_TONES.length]
}

/** 把 2026-03-11 09:30:00 之类的字符串转成“3 天前 / 2 小时前”式的短相对时间，失败回退到原日期。 */
export function relativeTime(value?: string | null): string {
  if (!value) return ''
  const date = new Date(value.replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return value
  const diff = Date.now() - date.getTime()
  if (diff < 60_000) return '刚刚'
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 60) return `${minutes} 分钟前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} 小时前`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} 天前`
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'short', day: '2-digit' }).format(date)
}

export function formatNumber(value?: number | null): string {
  if (value == null || !Number.isFinite(Number(value))) return '0'
  const num = Number(value)
  if (num >= 10000) return `${(num / 10000).toFixed(num >= 100000 ? 0 : 1)} 万`
  return String(Math.round(num))
}
