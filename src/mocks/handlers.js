import { http, HttpResponse } from 'msw'

export const handlers = [
  // Categories list
  http.get('*/categories', () => {
    const categories = [
      { id: 1, category_name: 'general', category_description: 'General topics' },
      { id: 2, category_name: 'tech', category_description: 'Technology' },
    ]
    return HttpResponse.json({ data: categories })
  }),

  // Posts index with paging
  http.get('*/posts', ({ request }) => {
    const url = new URL(request.url)
    const page = Number(url.searchParams.get('page') || '1')
    const postsPage1 = [
      { id: 101, post_title: 'MSW Post 1', post_content: 'Content 1', category_id: 1, category: { category_name: 'general' }, tags: [], created_at: '2024-01-01', updated_at: '2024-01-02', is_public: true },
      { id: 102, post_title: 'MSW Post 2', post_content: 'Content 2', category_id: 2, category: { category_name: 'tech' }, tags: [], created_at: '2024-01-03', updated_at: '2024-01-04', is_public: true },
    ]
    const postsPage2 = [
      { id: 201, post_title: 'MSW Post 3', post_content: 'Content 3', category_id: 1, category: { category_name: 'general' }, tags: [], created_at: '2024-02-01', updated_at: '2024-02-02', is_public: true },
    ]
    const data = page === 2 ? postsPage2 : postsPage1
    const meta = { current_page: page, last_page: 2, per_page: 10, total: postsPage1.length + postsPage2.length }
    return HttpResponse.json({ data, meta })
  }),
  // Tags (used by Create/Edit pages and some components)
  http.get('*/tags', () => {
    return HttpResponse.json({ data: [] })
  }),
  // 標籤還在不在(決策 21vsz-1 第 14 點):預設都還在;要測「被刪了」的測試自己覆寫成 404
  http.get('*/tags/:id', ({ params }) => {
    return HttpResponse.json({ data: { id: Number(params.id), tag_name: `Tag ${params.id}`, is_private: false } })
  }),

  // 待審修訂版(決策 31ve4-1 第 13 點):預設沒有;要測清單的測試自己覆寫。要排在 posts/:id 前面,否則被它接走
  http.get('*/posts/revisions', () => {
    return HttpResponse.json({ data: [], links: {}, meta: { current_page: 1, last_page: 1, per_page: 20, total: 0 } })
  }),

  // Single post show
  http.get('*/posts/:id', ({ params }) => {
    const { id } = params
    const post = { id, post_title: `MSW Show Post ${id}`, post_content: 'Body', category_id: 1, category: { category_name: 'general' }, tags: [], created_at: '2024-01-01', updated_at: '2024-01-02', is_public: true, locale: 'en' }
    return HttpResponse.json({ data: post })
  }),

  // Auth check
  http.get('*/is-logged-in', () => {
    return HttpResponse.json({ data: 'ok' })
  }),
]
