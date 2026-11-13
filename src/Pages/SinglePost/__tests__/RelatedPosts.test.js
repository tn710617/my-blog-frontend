// 票 15(決策 17-1 第 8 點):文章頁最後的「相關文章」區
import React from 'react'
import { render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { IntlProvider } from 'react-intl'
import { MemoryRouter } from 'react-router'
import { http, HttpResponse } from 'msw'
import { server } from '../../../mocks/server'
import en from '../../../locales/en.json'
import zhTW from '../../../locales/zh-TW.json'

vi.mock('../PostBody', () => ({
  default: () => <div>Body</div>
}))

import SinglePost from '..'

const messagesOf = { en, 'zh-TW': zhTW }

const renderPost = (postId = 500, locale = 'en') => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <IntlProvider locale={locale} messages={messagesOf[locale]}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[`/single-post?post_id=${postId}`]}>
          <SinglePost />
        </MemoryRouter>
      </QueryClientProvider>
    </IntlProvider>
  )
}

const makePost = (id, created_at, tags = [{ id: 7, tag_name: 'laravel' }], extra = {}) => ({
  id,
  post_title: `Post ${id}`,
  post_content: 'Body',
  category_id: 1,
  category: { category_name: 'general' },
  tags,
  created_at,
  updated_at: created_at,
  is_public: true,
  locale: 'en',
  is_preview_displayed: true,
  ...extra,
})

// 本篇(500)是同標籤裡最新的一篇,另外 4 篇故意不照日期排:
// 只「取前三篇」會把本篇算進去,不排序會把順序弄錯。
const currentPost = makePost(500, '2024-06-01T00:00:00Z')
const sameTagPosts = [
  makePost(501, '2024-02-01T00:00:00Z'),
  currentPost,
  makePost(502, '2024-05-01T00:00:00Z'),
  makePost(503, '2024-01-01T00:00:00Z'),
  makePost(504, '2024-04-01T00:00:00Z'),
]

const useShowHandler = (post) => {
  server.use(
    http.get('*/posts/:id', () => HttpResponse.json({ data: post }))
  )
}

const useListHandler = (posts, seen = []) => {
  server.use(
    http.get('*/posts', ({ request }) => {
      seen.push(new URL(request.url))
      return HttpResponse.json({ data: posts, meta: { current_page: 1, last_page: 1, per_page: 10, total: posts.length } })
    })
  )
}

describe('相關文章', () => {
  it('列出恰好 3 篇同標籤文章,由新到舊、不含本篇,每篇連到該篇', async () => {
    useShowHandler(currentPost)
    useListHandler(sameTagPosts)
    renderPost(500)

    const region = await screen.findByRole('region', { name: 'Related posts' })
    const links = await within(region).findAllByRole('link')
    expect(links).toHaveLength(3)
    expect(links.map((link) => link.textContent)).toEqual([
      expect.stringContaining('Post 502'),
      expect.stringContaining('Post 504'),
      expect.stringContaining('Post 501'),
    ])
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/single-post?post_id=502',
      '/single-post?post_id=504',
      '/single-post?post_id=501',
    ])
  })

  it('本篇有多個標籤時一次查全部標籤(後端 tag_ids 是「有一個就算」)', async () => {
    const seen = []
    useShowHandler(makePost(500, '2024-06-01T00:00:00Z', [{ id: 7, tag_name: 'laravel' }, { id: 9, tag_name: 'php' }]))
    useListHandler(sameTagPosts, seen)
    renderPost(500)

    await screen.findByRole('region', { name: 'Related posts' })
    expect(seen).toHaveLength(1)
    expect(seen[0].searchParams.getAll('tag_ids[]')).toEqual(['7', '9'])
  })

  it('不列不公開的文章(登入的人列表會拿到不公開的)', async () => {
    useShowHandler(currentPost)
    useListHandler([...sameTagPosts, makePost(505, '2024-07-01T00:00:00Z', undefined, { is_public: false })])
    renderPost(500)

    const region = await screen.findByRole('region', { name: 'Related posts' })
    const links = await within(region).findAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).not.toContain('/single-post?post_id=505')
  })

  it('本篇沒有標籤時這一區不出現,也不去查列表', async () => {
    const seen = []
    useShowHandler(makePost(500, '2024-06-01T00:00:00Z', []))
    useListHandler(sameTagPosts, seen)
    renderPost(500)

    expect(await screen.findByText('Post 500')).toBeInTheDocument()
    expect(screen.queryByText('Related posts')).not.toBeInTheDocument()
    expect(seen).toHaveLength(0)
  })

  it('沒有其他同標籤文章時這一區不出現', async () => {
    const seen = []
    useShowHandler(currentPost)
    useListHandler([currentPost], seen)
    renderPost(500)

    expect(await screen.findByText('Post 500')).toBeInTheDocument()
    await vi.waitFor(() => expect(seen).toHaveLength(1))
    // 等列表回應被畫上去之後再斷言
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.queryByText('Related posts')).not.toBeInTheDocument()
  })

  it('標題跟著語系:en 與 zh-TW 不同,en 下沒有中文', async () => {
    useShowHandler(currentPost)
    useListHandler(sameTagPosts)
    const { unmount } = renderPost(500, 'en')
    const enHeading = within(await screen.findByRole('region')).getByRole('heading').textContent
    expect(enHeading).not.toMatch(/[一-鿿]/)
    unmount()

    renderPost(500, 'zh-TW')
    const zhHeading = within(await screen.findByRole('region')).getByRole('heading').textContent
    expect(zhHeading).not.toEqual(enHeading)
  })

  it('照本篇的語系查,不照介面語系(本篇的另一語系譯本因此不會被列進來)', async () => {
    const seen = []
    useShowHandler(currentPost) // 本篇 locale: 'en'
    useListHandler(sameTagPosts, seen)
    renderPost(500, 'zh-TW')

    await screen.findByRole('region', { name: zhTW['show_post.related_posts.title'] })
    expect(seen).toHaveLength(1)
    expect(seen[0].searchParams.get('locale')).toBe('en')
  })

  it('文章不存在(找不到頁)時不去查相關文章(票 13 交辦)', async () => {
    const seen = []
    server.use(
      http.get('*/posts/:id', () => new HttpResponse(null, { status: 404 }))
    )
    useListHandler(sameTagPosts, seen)
    renderPost(500)

    expect(await screen.findByText(en['not_found.title'])).toBeInTheDocument()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(seen).toHaveLength(0)
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })
})
