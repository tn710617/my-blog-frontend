import React from 'react'
import {render, screen, fireEvent, waitFor} from '@testing-library/react'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {IntlProvider} from 'react-intl'
import {BrowserRouter, useLocation} from 'react-router'
import {vi} from 'vitest'
import DeleteButton from '../DeleteButton'
import en from '../../../locales/en.json'
import {isSheetHistoryEntry} from '../../../hooks/useBackToClose'
import {mockViewport, resetViewport} from '../../../testUtils/mockViewport'

// 票 34vsz:文章頁的刪除確認改用骨架的底部面板與「返回鍵只關面板」(決策 23vsz-1 第 3 點①②,31vsz 的接口)
const mockMutateAsync = vi.fn()
vi.mock('../../../APIs/posts', () => ({
    useDeletePost: () => ({mutateAsync: mockMutateAsync, isPending: false})
}))
vi.mock('react-hot-toast', () => ({default: {success: vi.fn()}}))

function Location() {
    const location = useLocation()
    return <div data-testid="location">{location.pathname + location.search}</div>
}

const renderDeleteButton = () => render(
    <IntlProvider locale="en" messages={en}>
        <QueryClientProvider client={new QueryClient()}>
            <BrowserRouter>
                <Location/>
                <DeleteButton postId={7}/>
            </BrowserRouter>
        </QueryClientProvider>
    </IntlProvider>
)

const openDeleteSheet = async () => {
    fireEvent.click(screen.getByRole('button', {name: en['show_post.delete_button']}))
    return screen.findByTestId('bottom-sheet')
}

beforeEach(() => {
    vi.clearAllMocks()
    window.history.replaceState(null, '', '/single-post?post_id=7')
})

afterEach(() => {
    resetViewport()
})

describe('手機寬:刪除確認是骨架的底部面板', () => {
    beforeEach(() => mockViewport('mobile'))

    it('按刪除打開的是貼底的底部面板,裡面有確認與取消', async () => {
        renderDeleteButton()
        const sheet = await openDeleteSheet()

        expect(sheet).toHaveAttribute('data-variant', 'sheet')
        expect(sheet).toHaveTextContent(en['show_post.delete_post_confirm_modal.title'])
        expect(sheet).toHaveTextContent(en['show_post.delete_post_confirm_modal.body'])
        expect(screen.getByRole('button', {name: en['show_post.delete_post_confirm_modal.confirm']})).toBeInTheDocument()
        expect(screen.getByRole('button', {name: en['show_post.delete_post_confirm_modal.cancel']})).toBeInTheDocument()
    })

    it('面板開著時按瀏覽器返回:面板關掉、仍停在同一篇文章', async () => {
        renderDeleteButton()
        await openDeleteSheet()
        expect(isSheetHistoryEntry()).toBe(true)

        window.history.back()

        await waitFor(() => expect(screen.queryByTestId('bottom-sheet')).toBeNull())
        expect(screen.getByTestId('location')).toHaveTextContent('/single-post?post_id=7')
        expect(window.location.pathname + window.location.search).toBe('/single-post?post_id=7')
        expect(mockMutateAsync).not.toHaveBeenCalled()
    })

    it('按取消:面板關掉、不刪,也不留下多餘的上一頁', async () => {
        renderDeleteButton()
        await openDeleteSheet()

        fireEvent.click(screen.getByRole('button', {name: en['show_post.delete_post_confirm_modal.cancel']}))

        await waitFor(() => expect(screen.queryByTestId('bottom-sheet')).toBeNull())
        await waitFor(() => expect(isSheetHistoryEntry()).toBe(false))
        expect(mockMutateAsync).not.toHaveBeenCalled()
    })

    it('按確定刪除:刪掉後回首頁,首頁取代面板那一筆紀錄', async () => {
        mockMutateAsync.mockImplementation(async (id, {onSuccess}) => onSuccess())
        renderDeleteButton()
        await openDeleteSheet()

        fireEvent.click(screen.getByRole('button', {name: en['show_post.delete_post_confirm_modal.confirm']}))

        await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/))
        expect(mockMutateAsync).toHaveBeenCalledWith(7, expect.any(Object))
        expect(isSheetHistoryEntry()).toBe(false)
    })
})

describe('電腦寬:刪除確認是置中視窗', () => {
    beforeEach(() => mockViewport('desktop'))

    it('打開的是置中視窗,按 Esc 關閉', async () => {
        renderDeleteButton()
        const sheet = await openDeleteSheet()
        expect(sheet).toHaveAttribute('data-variant', 'dialog')

        fireEvent.keyDown(sheet, {key: 'Escape'})

        await waitFor(() => expect(screen.queryByTestId('bottom-sheet')).toBeNull())
        expect(mockMutateAsync).not.toHaveBeenCalled()
    })
})
