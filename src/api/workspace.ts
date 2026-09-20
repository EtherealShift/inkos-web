import { api } from './client'
import type { Category, Quote, Tag } from '@/types'
export type Id = string | number
export interface ArticleForm {
  id?: Id; title: string; slug: string; summary: string; coverUrl: string;
  contentMd: string; categoryId: Id | null; tagIds: Id[]; visibility: number
}
export interface ManagedQuote extends Quote { sortOrder: number; status: number }
export interface CategoryForm { id?: Id; parentId: Id; name: string; slug: string; description: string; sortOrder: number }
export interface TagForm { id?: Id; name: string; slug: string }
const base = '/api/v1/admin'
export const workspaceApi = {
  create: (form: ArticleForm) => api.post<Id>(base + '/articles', form),
  update: (form: ArticleForm) => api.put<void>(base + '/articles', form),
  action: (id: Id, action: 'publish' | 'offline' | 'recycle' | 'restore') => api.put<void>(base + '/articles/' + encodeURIComponent(id) + '/' + action),
  categories: () => api.get<Category[]>(base + '/categories'),
  tags: () => api.get<Tag[]>(base + '/tags'),
  quotes: () => api.get<ManagedQuote[]>(base + '/quotes'),
  saveCategory: (form: CategoryForm) => form.id == null ? api.post<Id>(base + '/categories', form) : api.put<void>(base + '/categories', form),
  saveTag: (form: TagForm) => form.id == null ? api.post<Id>(base + '/tags', form) : api.put<void>(base + '/tags', form),
  saveQuote: (form: Omit<ManagedQuote, 'id'> & { id?: Id }) => form.id == null ? api.post<Id>(base + '/quotes', form) : api.put<void>(base + '/quotes', form),
  remove: (kind: 'categories' | 'tags' | 'quotes', id: Id) => api.delete<void>(base + '/' + kind + '/' + encodeURIComponent(id)),
}
