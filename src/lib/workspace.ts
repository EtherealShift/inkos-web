import { shallowRef } from 'vue'
import { contentApi } from '@/api/content'
import type { Category, UserInfo } from '@/types'
import { session } from './session'
export const workspaceUser = shallowRef<UserInfo | null>(null)
let loadedToken = ''
let pending: Promise<UserInfo> | null = null
export function can(permission: string) {
  return !!workspaceUser.value?.permissions?.some(pattern => pattern === '*' || pattern === '*:*:*' || pattern === permission || (pattern.endsWith(':*') && permission.startsWith(pattern.slice(0, -1))))
}
export async function loadWorkspaceUser() {
  const token = session.getToken()
  if (token !== loadedToken) { loadedToken = token; workspaceUser.value = null; pending = null }
  if (workspaceUser.value) return workspaceUser.value
  if (!pending) {
    pending = contentApi.userInfo().then(user => { if (loadedToken === token) workspaceUser.value = user; return user })
      .finally(() => { if (loadedToken === token) pending = null })
  }
  return pending
}
export function flattenCategories(rows: Category[], depth = 0): (Category & { label: string })[] {
  return rows.flatMap(row => [{ ...row, label: '　'.repeat(depth) + row.name }, ...flattenCategories(row.children || [], depth + 1)])
}
export const articleStatuses = ['草稿', '待审核', '已发布', '已下线', '回收站']
