import { createRouter, createWebHistory } from 'vue-router'
import { can, loadWorkspaceUser } from '@/lib/workspace'
import { session, safeReturnPath } from '@/lib/session'

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }
    if (to.path === _from.path) return false
    return { top: 0, behavior: 'instant' }
  },
  routes: [
    { path: '/', name: 'home', component: () => import('@/views/HomeView.vue') },
    { path: '/archive', name: 'archive', component: () => import('@/views/ArchiveView.vue') },
    { path: '/article/:slug', name: 'article', component: () => import('@/views/ArticleView.vue') },
    { path: '/search', name: 'search', component: () => import('@/views/SearchView.vue') },
    { path: '/categories', name: 'categories', component: () => import('@/views/CategoriesView.vue') },
    { path: '/tags', name: 'tags', component: () => import('@/views/TagsView.vue') },
    { path: '/about', name: 'about', component: () => import('@/views/AboutView.vue') },
    { path: '/favorites', name: 'favorites', meta: { requiresAuth: true }, component: () => import('@/views/FavoritesView.vue') },
    { path: '/login', name: 'login', component: () => import('@/views/LoginView.vue') },
    { path: '/console', component: () => import('@/views/WorkspaceLayout.vue'), meta: { workspace: true }, children: [
      { path: '', name: 'console', component: () => import('@/views/ConsoleView.vue') },
      { path: 'articles/new', name: 'article-new', meta: { permissions: ['content:article:add'] }, component: () => import('@/views/ArticleEditorView.vue') },
      { path: 'articles/:id/edit', name: 'article-edit', meta: { permissions: ['content:article:query', 'content:article:edit'] }, component: () => import('@/views/ArticleEditorView.vue') },
      ...(['categories', 'tags', 'quotes'] as const).map(kind => ({ path: kind, name: 'console-' + kind, meta: { kind, permissions: ['content:' + ({ categories: 'category', tags: 'tag', quotes: 'quote' })[kind] + ':list'] }, component: () => import('@/views/TaxonomyView.vue') })),
    ] },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
  ],
})

router.beforeEach(async to => {
  if (to.meta.requiresAuth && !session.getToken()) return { name: 'login', query: { redirect: to.fullPath } }
  if (to.meta.workspace && !session.getToken()) return { name: 'login', query: { redirect: to.fullPath } }
  if (to.meta.workspace) {
    try {
      await loadWorkspaceUser()
      if ((to.meta.permissions as string[] | undefined)?.some(permission => !can(permission))) return '/console?denied=1'
    } catch {
      if (!session.getToken()) return { name: 'login', query: { redirect: to.fullPath } }
    }
  }
  if (to.name === 'login' && session.getToken()) return safeReturnPath(to.query.redirect)
})
window.addEventListener('inkos:session-expired', () => {
  const current = router.currentRoute.value
  if (current.meta.workspace || current.meta.requiresAuth) router.replace({ name: 'login', query: { redirect: current.fullPath, expired: '1' } })
})

const TITLES: Record<string, string> = {
  home: '砚知 · 一方砚台，几页闲思', archive: '文章归档 · 砚知', article: '文章 · 砚知', search: '搜索 · 砚知',
  categories: '分类 · 砚知', tags: '标签 · 砚知', about: '关于 · 砚知', favorites: '我的收藏 · 砚知', login: '登录 · 砚知',
  console: '工作台 · 砚知', 'article-new': '写文章 · 砚知', 'article-edit': '编辑文章 · 砚知',
  'console-categories': '分类管理 · 砚知', 'console-tags': '标签管理 · 砚知', 'console-quotes': '首页语句 · 砚知',
  'not-found': '此路不通 · 砚知',
}
router.afterEach((to) => {
  if (typeof document === 'undefined') return
  document.title = TITLES[String(to.name || '')] || '砚知 · 一方砚台，几页闲思'
})

export default router
