// 票 14(決策 17-1 第 7 點):首頁的頁數、分類、排序放在網址上;文章卡片是真連結;資料回來前有佔位外框。
import React from 'react'
import {render, screen, fireEvent, waitFor} from '@testing-library/react'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {IntlProvider} from 'react-intl'
import {MemoryRouter, Routes, Route, useLocation} from 'react-router'
import {http, HttpResponse, delay} from 'msw'
import {server} from '../../../mocks/server'
import en from '../../../locales/en.json'

import Posts from '..'

let lastLocation = null

function LocationProbe() {
    lastLocation = useLocation()
    return null
}

// 記下 MSW 收到的每一個列表請求的查詢參數
let postRequests = []

function recordPostRequests() {
    server.events.on('request:start', ({request}) => {
        const url = new URL(request.url)
        if (/\/posts$/.test(url.pathname)) {
            postRequests.push(url.searchParams)
        }
    })
}

const renderAt = (initialEntry) => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    return render(
        <IntlProvider locale="en" messages={en}>
            <QueryClientProvider client={queryClient}>
                <MemoryRouter initialEntries={[initialEntry]}>
                    <Routes>
                        <Route path="/" element={<><Posts/><LocationProbe/></>}/>
                    </Routes>
                </MemoryRouter>
            </QueryClientProvider>
        </IntlProvider>
    )
}

describe('首頁列表狀態放在網址上', () => {
    beforeEach(() => {
        postRequests = []
        lastLocation = null
        recordPostRequests()
    })

    afterEach(() => {
        server.events.removeAllListeners()
    })

    it('帶頁數、分類、排序的網址直接打開,就以那一頁那個分類那個排序向 API 要資料', async () => {
        renderAt('/?category=2&sort=updated_at&page=2')

        expect(await screen.findByText('MSW Post 3')).toBeInTheDocument()
        const last = postRequests.at(-1)
        expect(last.get('page')).toBe('2')
        expect(last.get('category_id')).toBe('2')
        expect(last.get('sort')).toBe('updated_at')
    })

    it('不帶參數的首頁照舊:第一頁、全部分類、最新排序', async () => {
        renderAt('/')

        expect(await screen.findByText('MSW Post 1')).toBeInTheDocument()
        const last = postRequests.at(-1)
        expect(last.get('page')).toBe('1')
        expect(last.get('category_id')).toBe('1')
        expect(last.get('sort')).toBe('created_at')
    })

    it('換頁後網址跟著更新,分類與排序留著', async () => {
        renderAt('/?category=2&sort=updated_at')

        expect(await screen.findByText('MSW Post 1')).toBeInTheDocument()
        fireEvent.click(screen.getByRole('button', {name: '2'}))

        expect(await screen.findByText('MSW Post 3')).toBeInTheDocument()
        const params = new URLSearchParams(lastLocation.search)
        expect(params.get('page')).toBe('2')
        expect(params.get('category')).toBe('2')
        expect(params.get('sort')).toBe('updated_at')
    })

    it('換排序後網址跟著更新,並回到第一頁', async () => {
        renderAt('/?category=2&page=2')

        expect(await screen.findByText('MSW Post 3')).toBeInTheDocument()
        fireEvent.click(screen.getByRole('button', {name: /Recently Updated/i}))

        await waitFor(() => {
            const params = new URLSearchParams(lastLocation.search)
            expect(params.get('sort')).toBe('updated_at')
            expect(params.get('category')).toBe('2')
            expect(params.get('page')).toBeNull()
        })
    })

    it('網址上的值不合法時當成沒帶(第一頁、全部分類、最新排序)', async () => {
        renderAt('/?category=abc&sort=drop&page=-3')

        expect(await screen.findByText('MSW Post 1')).toBeInTheDocument()
        const last = postRequests.at(-1)
        expect(last.get('page')).toBe('1')
        expect(last.get('category_id')).toBe('1')
        expect(last.get('sort')).toBe('created_at')
    })
})

describe('文章卡片是真連結', () => {
    it('每張卡片有一個指向該篇文章網址的連結', async () => {
        renderAt('/')

        expect(await screen.findByText('MSW Post 1')).toBeInTheDocument()
        expect(screen.getByRole('link', {name: 'MSW Post 1'})).toHaveAttribute('href', '/single-post?post_id=101')
        expect(screen.getByRole('link', {name: 'MSW Post 2'})).toHaveAttribute('href', '/single-post?post_id=102')
    })
})

describe('資料回來前顯示佔位外框', () => {
    it('API 還沒回應時畫面上有佔位外框,回來後換成文章', async () => {
        server.use(
            http.get('*/posts', async () => {
                await delay(150)
                return HttpResponse.json({
                    data: [{id: 9, post_title: 'Slow Post', post_content: 'x', category_id: 1, category: {category_name: 'general'}, tags: [], created_at: '2024-01-01', updated_at: '2024-01-02', is_public: true}],
                    meta: {current_page: 1, last_page: 1, per_page: 10, total: 1},
                })
            })
        )
        renderAt('/')

        expect(screen.getByTestId('post-list-skeleton')).toBeInTheDocument()
        expect(await screen.findByText('Slow Post')).toBeInTheDocument()
        expect(screen.queryByTestId('post-list-skeleton')).not.toBeInTheDocument()
    })
})
