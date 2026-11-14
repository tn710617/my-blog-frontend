/* eslint-disable import/first */
import React from 'react'
import {render, screen, fireEvent, waitFor} from '@testing-library/react'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {IntlProvider} from 'react-intl'
import {MemoryRouter} from 'react-router'
import {http, HttpResponse} from 'msw'
import {server} from '../../../mocks/server'
import en from '../../../locales/en.json'

vi.mock('../PostBody', () => ({default: () => <div>Body</div>}))

import SinglePost from '..'
import {useAuthStore} from '../../../stores'

// 票 18(決策 18-1 第 2、5 點):草稿顯示「草稿」標記,選單有「發布」,按下後變公開;公開文章沒有「發布」
const post = (overrides) => ({
    id: 42, post_title: 'A post', post_content: 'content', tags: [], category_id: 2,
    category: {id: 2, category_name: 'Coding'}, created_at: '2026-11-14T00:00:00Z', updated_at: '2026-11-14T00:00:00Z',
    locale: 'en', is_public: false, is_draft: true, is_featured: false, ...overrides,
})

const renderPage = () => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    return render(
        <IntlProvider locale="en" messages={en}>
            <QueryClientProvider client={queryClient}>
                <MemoryRouter initialEntries={['/single-post?post_id=42']}>
                    <SinglePost/>
                </MemoryRouter>
            </QueryClientProvider>
        </IntlProvider>
    )
}

describe('publishing a draft from the article page', () => {
    beforeEach(() => useAuthStore.setState({isLoggedIn: true}))

    it('shows the draft badge and a publish button that calls the API and turns the post public', async () => {
        let current = post()
        const publish = vi.fn()
        server.use(
            http.get('*/posts/42', () => HttpResponse.json({data: current})),
            http.post('*/posts/42/publish', () => {
                publish()
                current = post({is_draft: false, is_public: true})
                return HttpResponse.json({data: current})
            }),
            http.get('*/posts', () => HttpResponse.json({data: [], meta: {current_page: 1, last_page: 1}})),
        )
        renderPage()

        expect(await screen.findByTestId('draft-badge')).toHaveTextContent(en['show_post.draft_badge'])
        fireEvent.click(screen.getByRole('button', {name: en['show_post.publish_button']}))

        await waitFor(() => expect(publish).toHaveBeenCalledTimes(1))
        await waitFor(() => expect(screen.queryByTestId('draft-badge')).not.toBeInTheDocument())
        expect(screen.queryByRole('button', {name: en['show_post.publish_button']})).not.toBeInTheDocument()
    })

    it.each([
        ['public', {is_draft: false, is_public: true}],
        ['private', {is_draft: false, is_public: false}],
    ])('a %s post has no publish button and no draft badge', async (_, overrides) => {
        server.use(
            http.get('*/posts/42', () => HttpResponse.json({data: post(overrides)})),
            http.get('*/posts', () => HttpResponse.json({data: [], meta: {current_page: 1, last_page: 1}})),
        )
        renderPage()

        expect(await screen.findByText('A post')).toBeInTheDocument()
        expect(screen.queryByRole('button', {name: en['show_post.publish_button']})).not.toBeInTheDocument()
        expect(screen.queryByTestId('draft-badge')).not.toBeInTheDocument()
    })
})
