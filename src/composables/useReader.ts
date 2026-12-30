import { computed, ref, type Ref } from 'vue'

export type PaperTone = 'rice' | 'ochre' | 'green'
export const PAPER_TONES: { value: PaperTone; label: string; swatch: string }[] = [
  { value: 'rice', label: '宣纸', swatch: '#f6f1e5' },
  { value: 'ochre', label: '米黄', swatch: '#efe0c0' },
  { value: 'green', label: '黛绿', swatch: '#e4e9dc' },
]
export const FONT_SIZE_RANGE = { min: 15, max: 22, step: 1 }

const SIZE_KEY = 'inkos_reader_font'
const TONE_KEY = 'inkos_reader_tone'

function readNumber(key: string, fallback: number) {
  try {
    const value = Number(localStorage.getItem(key))
    if (Number.isFinite(value) && value >= FONT_SIZE_RANGE.min && value <= FONT_SIZE_RANGE.max) return value
  } catch { /* Storage is optional. */ }
  return fallback
}
function readTone(): PaperTone {
  try {
    const value = localStorage.getItem(TONE_KEY)
    if (value === 'rice' || value === 'ochre' || value === 'green') return value
  } catch { /* Storage is optional. */ }
  return 'rice'
}

const fontSize = ref<number>(readNumber(SIZE_KEY, 17))
const paperTone = ref<PaperTone>(readTone())
const style = computed<Record<string, string>>(() => ({
  '--reading-size': `${fontSize.value}px`,
  '--reading-leading': fontSize.value >= 20 ? '2.05' : '1.95',
}))

export function setReaderFontSize(value: number) {
  const clamped = Math.min(FONT_SIZE_RANGE.max, Math.max(FONT_SIZE_RANGE.min, Math.round(value)))
  fontSize.value = clamped
  try { localStorage.setItem(SIZE_KEY, String(clamped)) } catch { /* Storage is optional. */ }
}
export function setReaderTone(value: PaperTone) {
  paperTone.value = value
  try { localStorage.setItem(TONE_KEY, value) } catch { /* Storage is optional. */ }
}

// One shared reading preference so the reader settings persist across articles.
export const readerSettings: { fontSize: Ref<number>; paperTone: Ref<PaperTone>; style: Ref<Record<string, string>> } = {
  fontSize,
  paperTone,
  style,
}
