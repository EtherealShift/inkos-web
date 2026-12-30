import { computed, ref, watchEffect } from 'vue'
import { darkTheme, type GlobalThemeOverrides } from 'naive-ui'

export type ThemeMode = 'paper' | 'night'
const STORAGE_KEY = 'inkos_theme'

function readMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'night' || stored === 'paper') return stored
  } catch { /* Storage may be unavailable. */ }
  return 'paper'
}

const mode = ref<ThemeMode>(readMode())

watchEffect(() => {
  const root = document.documentElement
  root.dataset.theme = mode.value
  root.style.colorScheme = mode.value === 'night' ? 'dark' : 'light'
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', mode.value === 'night' ? '#121916' : '#f6f1e5')
})

export const themeState = {
  mode,
  isNight: computed(() => mode.value === 'night'),
  toggle() {
    mode.value = mode.value === 'night' ? 'paper' : 'night'
    try { localStorage.setItem(STORAGE_KEY, mode.value) } catch { /* Storage is optional. */ }
  },
  set(value: ThemeMode) {
    mode.value = value
    try { localStorage.setItem(STORAGE_KEY, value) } catch { /* Storage is optional. */ }
  },
}

export const naiveTheme = computed(() => (mode.value === 'night' ? darkTheme : null))

const PAPER = {
  primary: '#315c55', primaryHover: '#3d6f67', primaryPressed: '#274b46',
  cinnabar: '#b03a2e', gold: '#b9975b', ink: '#22302a', text2: '#55635c', text3: '#7a877f',
  paper0: '#f6f1e5', paper1: '#efe7d6', raised: '#fcf9f1', border: '#d9cfba', divider: '#e3d9c5',
  hover: '#ece4d2',
}

const NIGHT = {
  primary: '#6aa79c', primaryHover: '#7fb9ae', primaryPressed: '#5a948a',
  cinnabar: '#d0614e', gold: '#c9a86e', ink: '#ece5d4', text2: '#b5bdb2', text3: '#879184',
  paper0: '#121916', paper1: '#1b2420', raised: '#1a2420', border: '#33413a', divider: '#2b3832',
  hover: '#202c26',
}

export const naiveOverrides = computed<GlobalThemeOverrides>(() => {
  const p = mode.value === 'night' ? NIGHT : PAPER
  return {
    common: {
      fontFamily: '"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif',
      fontFamilyMono: '"Cascadia Code",Consolas,monospace',
      primaryColor: p.primary,
      primaryColorHover: p.primaryHover,
      primaryColorPressed: p.primaryPressed,
      primaryColorSuppl: p.primaryHover,
      infoColor: p.primary,
      infoColorHover: p.primaryHover,
      infoColorPressed: p.primaryPressed,
      infoColorSuppl: p.primaryHover,
      successColor: p.primary,
      successColorHover: p.primaryHover,
      successColorPressed: p.primaryPressed,
      successColorSuppl: p.primaryHover,
      warningColor: p.gold,
      warningColorHover: p.gold,
      warningColorPressed: p.gold,
      warningColorSuppl: p.gold,
      errorColor: p.cinnabar,
      errorColorHover: p.cinnabar,
      errorColorPressed: p.cinnabar,
      errorColorSuppl: p.cinnabar,
      textColorBase: p.ink,
      textColor1: p.ink,
      textColor2: p.text2,
      textColor3: p.text3,
      textColorDisabled: p.text3,
      placeholderColor: p.text3,
      placeholderColorDisabled: p.text3,
      borderColor: p.border,
      dividerColor: p.divider,
      hoverColor: p.hover,
      borderColorHover: p.primary,
      modalColor: p.raised,
      popoverColor: p.raised,
      cardColor: p.raised,
      bodyColor: p.paper0,
      tableColor: p.raised,
      tableHeaderColor: p.paper1,
      inputColor: mode.value === 'night' ? p.raised : '#fdfbf6',
      inputColorDisabled: p.paper1,
      actionColor: p.paper1,
      tagColor: p.paper1,
      tagColorPrimary: p.paper1,
      tagTextColorPrimary: p.primary,
      tagBorderPrimary: p.border,
      tagColorDefault: p.paper1,
      tagTextColorDefault: p.text2,
      tagBorderDefault: p.border,
      borderRadius: '5px',
      borderRadiusSmall: '4px',
      boxShadow1: mode.value === 'night' ? '0 2px 8px rgba(0,0,0,.3)' : '0 2px 8px rgba(34,48,42,.06)',
      boxShadow2: mode.value === 'night' ? '0 8px 24px rgba(0,0,0,.36)' : '0 8px 24px rgba(34,48,42,.08)',
      boxShadow3: mode.value === 'night' ? '0 12px 40px rgba(0,0,0,.45)' : '0 12px 40px rgba(34,48,42,.12)',
    },
    Button: {
      borderRadiusMedium: '5px',
      borderRadiusLarge: '5px',
      fontWeight: '500',
      textColorPrimary: '#fbf7ee',
      textColorHoverPrimary: '#fbf7ee',
      textColorPressedPrimary: '#fbf7ee',
      textColorFocusPrimary: '#fbf7ee',
      textColorPrimaryDisabled: '#e6e0d2',
    },
    Card: {
      borderRadius: '8px',
      color: p.raised,
      borderColor: p.border,
      titleFontSizeMedium: '16px',
      titleFontSizeSmall: '15px',
    },
    Input: {
      borderRadius: '5px',
      border: `1px solid ${p.border}`,
      borderHover: `1px solid ${p.primary}`,
      borderFocus: `1px solid ${p.primary}`,
      boxShadowFocus: `0 0 0 2px ${mode.value === 'night' ? 'rgba(106,167,156,.22)' : 'rgba(49,92,85,.14)'}`,
    },
    Tag: { borderRadius: '3px' },
    Menu: {
      borderRadius: '5px',
      itemColorActive: p.paper1,
      itemColorActiveHover: p.paper1,
      itemTextColorActive: p.primary,
      itemTextColorActiveHover: p.primary,
      itemIconColorActive: p.primary,
      itemIconColorActiveHover: p.primary,
      itemColorHover: p.hover,
      arrowColorActive: p.primary,
    },
    Modal: { borderRadius: '10px', color: p.raised },
    Drawer: { color: p.paper0 },
    Tabs: {
      tabTextColorActiveBar: p.primary,
      barColor: p.primary,
      tabTextColorHover: p.primary,
      tabFontWeightActive: '600',
    },
    Pagination: {
      itemTextColorActive: '#fbf7ee',
      itemColorActive: p.primary,
      itemColorActiveHover: p.primaryHover,
      itemBorderActive: `1px solid ${p.primary}`,
    },
    Skeleton: { color: p.paper1, colorEnd: mode.value === 'night' ? '#26322c' : '#f6f0e2' },
    Breadcrumb: { itemTextColor: p.text2, itemTextColorHover: p.primary, separatorColor: p.gold },
    Divider: { color: p.divider },
    Switch: { railColorActive: p.primary, buttonColor: '#fbf7ee' },
    Slider: { fillColor: p.primary, fillColorHover: p.primaryHover, handleColor: p.primary },
    Avatar: { color: p.paper1, textColor: p.primary },
    Statistic: { valueFontSize: '30px', labelFontSize: '12px', labelFontWeight: '400', labelTextColor: p.text2 },
    DataTable: {
      thColor: p.paper1,
      thColorHover: p.paper1,
      thTextColor: p.text2,
      thFontWeight: '500',
      tdColorHover: p.hover,
      borderColor: p.divider,
      borderRadius: '8px',
      tdTextColor: p.ink,
      thPaddingMedium: '12px 14px',
      tdPaddingMedium: '12px 14px',
    },
    Empty: { textColor: p.text3 },
  }
})
