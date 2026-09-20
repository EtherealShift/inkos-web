import { computed, ref } from 'vue'

const key = 'inkos_token'
const read = () => sessionStorage.getItem(key) || localStorage.getItem(key) || ''
const token = ref(read())
export const authenticated = computed(() => !!token.value)
export const session = {
  getToken() { token.value = read(); return token.value },
  set(value: string, remember: boolean) {
    this.clear()
    ;(remember ? localStorage : sessionStorage).setItem(key, value)
    token.value = value
  },
  clear() { localStorage.removeItem(key); sessionStorage.removeItem(key); token.value = '' },
}
window.addEventListener('storage', () => { token.value = read() })

export function safeReturnPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u0020]/.test(value)) return '/console'
  try {
    const url = new URL(value, location.origin)
    if (url.origin !== location.origin || url.pathname === '/login') return '/console'
    return `${url.pathname}${url.search}${url.hash}`
  } catch { return '/console' }
}
