import React from 'react'
import {renderHook, waitFor, act} from '@testing-library/react'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {IntlProvider} from 'react-intl'
import {MemoryRouter} from 'react-router'
import {http, HttpResponse} from 'msw'
import {server} from '../../mocks/server'
import en from '../../locales/en.json'
import {useDrafts, useStorePost, useUpdatePost} from '../posts'

// 票 18 review round 4:新增 / 編輯文章後,導覽列與待審區用的草稿清單要重抓,篇數才跟得上
let drafts
beforeEach(() => {
    drafts = []
    server.use(
        http.get('*/posts/drafts', () => HttpResponse.json({data: drafts})),
        http.post('*/posts', () => {
            drafts = [{id: 1, post_title: 'new draft', is_draft: true}]
            return HttpResponse.json({data: drafts[0]}, {status: 201})
        }),
        http.put('*/posts/:id', () => {
            drafts = []
            return new HttpResponse(null, {status: 204})
        }),
    )
})

const wrapper = (queryClient) => ({children}) => (
    <IntlProvider locale="en" messages={en}>
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>{children}</MemoryRouter>
        </QueryClientProvider>
    </IntlProvider>
)

const setup = () => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false, staleTime: Infinity}}})
    return renderHook(() => ({drafts: useDrafts(), store: useStorePost(), update: useUpdatePost()}), {wrapper: wrapper(queryClient)})
}

describe('draft list stays current after create / update', () => {
    it('refetches drafts after creating a post', async () => {
        const {result} = setup()
        await waitFor(() => expect(result.current.drafts.data).toEqual([]))

        await act(() => result.current.store.mutateAsync({post_title: 'new draft', is_draft: true}))

        await waitFor(() => expect(result.current.drafts.data).toHaveLength(1))
    })

    it('refetches drafts after updating a post (a draft turned public leaves the list)', async () => {
        drafts = [{id: 1, post_title: 'old draft', is_draft: true}]
        const {result} = setup()
        await waitFor(() => expect(result.current.drafts.data).toHaveLength(1))

        await act(() => result.current.update.mutateAsync({postId: 1, is_draft: false, is_public: true}))

        await waitFor(() => expect(result.current.drafts.data).toEqual([]))
    })
})
