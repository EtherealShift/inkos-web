const safeDate = (value?: string | null) => value ? new Date(value.replace(' ', 'T')) : null

export function formatDate(value?: string | null, style: 'long' | 'medium' | 'short' = 'medium') {
  const date = safeDate(value)
  if (!date || Number.isNaN(date.getTime())) return '未标记日期'
  if (style === 'long') return new Intl.DateTimeFormat('zh-CN', { dateStyle: 'long' }).format(date)
  if (style === 'short') return new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit' }).format(date)
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'short', day: '2-digit' }).format(date)
}

export function formatDateTime(value?: string | null) {
  return value ? value.replace('T', ' ').slice(0, 16) : '—'
}

export function splitYearMonth(value?: string | null): { year: string; month: string; label: string } {
  const date = safeDate(value)
  if (!date || Number.isNaN(date.getTime())) return { year: '未知', month: '00', label: '未知时间' }
  const year = String(date.getFullYear())
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return { year, month, label: `${year} 年 ${Number(month)} 月` }
}

export const stripHtml = (value: string) => value
  .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
  .replace(/<[^>]*>/g, '')
  .replace(/&lt;|&gt;|&amp;|&quot;|&#39;/g, (entity) => ({ '&lt;': '<', '&gt;': '>', '&amp;': '&', '&quot;': '"', '&#39;': "'" }[entity] || entity))

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] || char
))
