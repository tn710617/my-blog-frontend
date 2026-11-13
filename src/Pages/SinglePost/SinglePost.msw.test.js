/* eslint-disable import/first */
import React from 'react'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { IntlProvider } from 'react-intl'
import { MemoryRouter } from 'react-router'
import en from '../../locales/en.json'

// Avoid ESM issues from react-markdown in test
vi.mock('./PostBody', () => ({
  default: () => <div>Body</div>
}))

import SinglePost from '.'

const renderWithProviders = (ui, path = '/single-post?post_id=555') => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <IntlProvider locale="en" messages={en}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[path]}>
          {ui}
        </MemoryRouter>
      </QueryClientProvider>
    </IntlProvider>
  )
}

describe('SinglePost page (MSW)', () => {
  it('loads and renders a single post via API', async () => {
    renderWithProviders(<SinglePost />)

    expect(await screen.findByText('MSW Show Post 555')).toBeInTheDocument()
    expect(screen.getByText('Body')).toBeInTheDocument()
  })
})

// 票 14(決策 17-1 第 7 點):資料回來前顯示佔位外框,不是空白
import { http, HttpResponse, delay } from 'msw'
import { server } from '../../mocks/server'

describe('SinglePost 載入中', () => {
  it('API 還沒回應時畫面上有佔位外框,回來後換成文章', async () => {
    server.use(
      http.get('*/posts/:id', async ({ params }) => {
        await delay(150)
        return HttpResponse.json({ data: { id: params.id, post_title: 'Slow Show Post', post_content: 'Body', category_id: 1, category: { category_name: 'general' }, tags: [], created_at: '2024-01-01', updated_at: '2024-01-02', is_public: true, locale: 'en' } })
      })
    )
    renderWithProviders(<SinglePost />)

    expect(screen.getByTestId('post-skeleton')).toBeInTheDocument()
    expect(await screen.findByText('Slow Show Post')).toBeInTheDocument()
    expect(screen.queryByTestId('post-skeleton')).not.toBeInTheDocument()
  })
})
