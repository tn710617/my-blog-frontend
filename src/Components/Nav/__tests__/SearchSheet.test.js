import React from 'react'
import {render, screen, fireEvent, waitFor, within} from '@testing-library/react'
import {BrowserRouter} from 'react-router'
import {IntlProvider} from 'react-intl'
import {vi} from 'vitest'
import Nav from '..'
import {useAuthStore} from '../../../stores'
import {isSheetHistoryEntry} from '../../../hooks/useBackToClose'
import {mockViewport, resetViewport} from '../../../testUtils/mockViewport'
import en from '../../../locales/en.json'

// 票 37vsz:文章搜尋框改用共用底部面板(決策 23vsz-1 第 3 點②、第 6 點)。
// 這裡用真的 Nav 與搜尋框,只把打 API 的 hooks 換掉。
const searchResults = {
    isSuccess: true,
    isFetching: false,
    hasNextPage: false,
    data: {pages: [{data: [{id: 42, category_id: 1, post_title: 'Found post', post_content: 'body'}]}]},
}

vi.mock('../../../APIs/categories', () => ({
    useCategories: () => ({isSuccess: true, data: []}),
}))
vi.mock('../../../APIs/auth', () => ({
    useLoginWithMetaMask: () => ({mutateAsync: vi.fn(), isPending: false}),
    useLogout: () => ({mutateAsync: vi.fn(), isPending: false}),
}))
vi.mock('../../../APIs/posts', () => ({
    useDrafts: () => ({isSuccess: true, data: []}),
    useRevisionsTotal: () => 0,
    useInfinitePosts: () => searchResults,
    useSemanticSearchPosts: () => ({isSuccess: false, isFetching: false}),
}))

const renderNav = () => render(
    <IntlProvider locale="en" messages={en}>
        <BrowserRouter>
            <Nav/>
        </BrowserRouter>
    </IntlProvider>
)

const openSearch = async () => {
    fireEvent.click(screen.getByRole('button', {name: en['nav.search_button']}))
    return screen.findByTestId('search-sheet')
}

beforeEach(() => {
    window.history.replaceState(null, '', '/timeline?y=2')
    useAuthStore.setState({isLoggedIn: false})
})

afterEach(() => {
    resetViewport()
    document.body.style.overflow = ''
})

describe('手機寬:文章搜尋在共用底部面板裡', () => {
    beforeEach(() => mockViewport('mobile'))

    it('按頁首放大鏡,搜尋從底部滑上,輸入框在面板裡', async () => {
        renderNav()
        const sheet = await openSearch()

        expect(sheet).toHaveAttribute('data-variant', 'sheet')
        expect(sheet.parentElement.className).toContain('bottom-0')
        expect(within(sheet).getByTestId('bottom-sheet-handle')).toBeInTheDocument()
        const input = within(sheet).getByRole('textbox')
        expect(input).toHaveAttribute('inputmode', 'search')
    })

    it('按瀏覽器返回:搜尋關掉、網址不變', async () => {
        renderNav()
        await openSearch()
        expect(isSheetHistoryEntry()).toBe(true)

        window.history.back()

        await waitFor(() => expect(screen.queryByTestId('search-sheet')).toBeNull())
        expect(window.location.pathname + window.location.search).toBe('/timeline?y=2')
    })

    it('往下滑關閉', async () => {
        renderNav()
        await openSearch()
        const handle = screen.getByTestId('bottom-sheet-handle')

        fireEvent.touchStart(handle, {touches: [{clientX: 10, clientY: 100}]})
        fireEvent.touchMove(handle, {touches: [{clientX: 10, clientY: 260}]})
        fireEvent.touchEnd(handle, {touches: [], changedTouches: [{clientX: 10, clientY: 260}]})

        await waitFor(() => expect(screen.queryByTestId('search-sheet')).toBeNull())
    })

    it('點搜尋結果換到那篇文章:面板關掉,上一頁直接回到搜尋前那一頁', async () => {
        renderNav()
        const sheet = await openSearch()
        fireEvent.change(within(sheet).getByRole('textbox'), {target: {value: 'Found'}})
        const result = await within(sheet).findByText('Found post', {}, {timeout: 2500})

        fireEvent.click(result.closest('.group').querySelector('[id="42"]'))

        await waitFor(() => expect(screen.queryByTestId('search-sheet')).toBeNull())
        expect(window.location.pathname + window.location.search).toBe('/single-post?post_id=42')
        await waitFor(() => expect(isSheetHistoryEntry()).toBe(false))

        window.history.back()

        await waitFor(() => expect(window.location.pathname + window.location.search).toBe('/timeline?y=2'))
        expect(isSheetHistoryEntry()).toBe(false)
    })
})

describe('電腦寬:文章搜尋是置中視窗', () => {
    beforeEach(() => mockViewport('desktop'))

    it('置中、沒有拖拉把手,按 Esc 關閉', async () => {
        renderNav()
        const sheet = await openSearch()

        expect(sheet).toHaveAttribute('data-variant', 'dialog')
        expect(sheet.parentElement.className).toContain('items-center')
        expect(sheet.parentElement.className).toContain('justify-center')
        expect(within(sheet).queryByTestId('bottom-sheet-handle')).toBeNull()

        fireEvent.keyDown(document.activeElement ?? document.body, {key: 'Escape'})

        await waitFor(() => expect(screen.queryByTestId('search-sheet')).toBeNull())
    })
})
