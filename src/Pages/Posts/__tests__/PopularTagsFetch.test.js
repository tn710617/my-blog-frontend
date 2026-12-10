// 首頁熱門標籤區先只要前 10 個、按「更多」才抓全部標籤(決策 25vsz-1 第 3 點)
import React from 'react'
import {render, screen, fireEvent, waitFor, within} from '@testing-library/react'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {IntlProvider} from 'react-intl'
import {MemoryRouter, Routes, Route, useLocation} from 'react-router'
import {http, HttpResponse} from 'msw'
import {server} from '../../../mocks/server'
import {useAuthStore} from '../../../stores'
import en from '../../../locales/en.json'

import Posts from '..'

const POPULAR = Array.from({length: 10}, (_, i) => ({id: 100 + i, tag_name: `Hot${i + 1}`, is_private: false}))
const ALL = [
    ...POPULAR,
    {id: 300, tag_name: 'Rare', is_private: false},
    {id: 301, tag_name: 'Secret', is_private: true},
]

let lastLocation = null

function LocationProbe() {
    lastLocation = useLocation()
    return null
}

let tagRequests = []

const allTagsRequests = () => tagRequests.filter((path) => /\/tags$/.test(path))
const popularRequests = () => tagRequests.filter((path) => /\/popular-tags$/.test(path))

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

const tagArea = () => screen.getByTestId('popular-tags')
const tagButtonNames = () => within(tagArea()).getAllByRole('button')
    .filter((button) => button.value)
    .map((button) => button.textContent)

describe('首頁熱門標籤區的抓法', () => {
    beforeEach(() => {
        tagRequests = []
        lastLocation = null
        useAuthStore.setState({isLoggedIn: false})
        server.use(
            http.get('*/popular-tags', () => HttpResponse.json({data: POPULAR})),
            http.get('*/tags', () => HttpResponse.json({data: ALL})),
            http.get('*/tags/:id', ({params}) => {
                const tag = ALL.find(({id}) => id === Number(params.id))
                return tag ? HttpResponse.json({data: tag}) : new HttpResponse(null, {status: 404})
            }),
        )
        server.events.on('request:start', ({request}) => {
            const {pathname} = new URL(request.url)
            if (/tags/.test(pathname)) tagRequests.push(pathname)
        })
    })

    afterEach(() => {
        server.events.removeAllListeners()
        useAuthStore.setState({isLoggedIn: false})
    })

    it('一打開只要熱門標籤、不要全部標籤,照回應的順序列出那 10 個', async () => {
        renderAt('/')

        await within(tagArea()).findByText('Hot10')
        expect(tagButtonNames()).toEqual(POPULAR.map(({tag_name}) => tag_name))
        await screen.findByText('MSW Post 1')
        expect(popularRequests().length).toBeGreaterThan(0)
        expect(allTagsRequests()).toEqual([])
    })

    it('按「更多」才抓全部標籤並列出,再按一次回到前 10 個', async () => {
        renderAt('/')
        await within(tagArea()).findByText('Hot10')

        fireEvent.click(within(tagArea()).getByRole('button', {name: 'show more tags ...'}))

        await within(tagArea()).findByText('Rare')
        expect(allTagsRequests().length).toBeGreaterThan(0)
        expect(tagButtonNames()).toEqual(ALL.map(({tag_name}) => tag_name))

        fireEvent.click(within(tagArea()).getByRole('button', {name: 'show less tags ...'}))

        await waitFor(() => expect(within(tagArea()).queryByText('Rare')).not.toBeInTheDocument())
        expect(tagButtonNames()).toEqual(POPULAR.map(({tag_name}) => tag_name))
    })

    it('網址上選了不在前 10 個裡的標籤:沒按更多也排第一、是已選樣子、點掉就從網址拿掉,全程不抓全部標籤', async () => {
        renderAt('/?tags=300')

        const rare = await within(tagArea()).findByRole('button', {name: 'Rare'})
        await within(tagArea()).findByText('Hot10')
        expect(tagButtonNames()[0]).toBe('Rare')
        expect(rare.className).toContain('bg-slate-400')
        expect(rare.className).not.toContain('hover:bg-slate-400')

        fireEvent.click(rare)

        await waitFor(() => expect(lastLocation.search).not.toContain('tags'))
        expect(allTagsRequests()).toEqual([])
    })

    it('已選而且在前 10 個裡的標籤排到最前面,不另外查那一個', async () => {
        renderAt('/?tags=105')

        await within(tagArea()).findByText('Hot10')
        expect(tagButtonNames()[0]).toBe('Hot6')
        expect(tagButtonNames()).toHaveLength(10)
        expect(tagRequests.filter((path) => /\/tags\/\d+$/.test(path))).toEqual([])
    })

    it('登入後一樣只打熱門標籤、列它回的 10 個;按更多才出現含私人標籤的全部', async () => {
        useAuthStore.setState({isLoggedIn: true})
        renderAt('/')

        await within(tagArea()).findByText('Hot10')
        await screen.findByText('MSW Post 1')
        expect(tagButtonNames()).toEqual(POPULAR.map(({tag_name}) => tag_name))
        expect(within(tagArea()).queryByText('Secret')).not.toBeInTheDocument()
        expect(allTagsRequests()).toEqual([])

        fireEvent.click(within(tagArea()).getByRole('button', {name: 'show more tags ...'}))

        expect(await within(tagArea()).findByText('Secret')).toBeInTheDocument()
        expect(tagButtonNames()).toEqual(ALL.map(({tag_name}) => tag_name))
    })
})
