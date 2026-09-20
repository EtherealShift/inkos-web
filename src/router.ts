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
  if (router.currentRoute.value.meta.workspace) router.replace({ name: 'login', query: { redirect: router.currentRoute.value.fullPath, expired: '1' } })
})

export default router
