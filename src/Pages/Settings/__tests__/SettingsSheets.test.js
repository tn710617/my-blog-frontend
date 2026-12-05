/* eslint-disable import/first */
import React from 'react'
import {render, screen, fireEvent, waitFor, within} from '@testing-library/react'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {IntlProvider} from 'react-intl'
import {BrowserRouter, useLocation} from 'react-router'
import {http, HttpResponse} from 'msw'
import {vi} from 'vitest'
import {server} from '../../../mocks/server'
import en from '../../../locales/en.json'
import {isSheetHistoryEntry} from '../../../hooks/useBackToClose'
import {mockViewport, resetViewport} from '../../../testUtils/mockViewport'

const mockDeletePasskey = vi.fn()
vi.mock('../../../APIs/passkeys', () => ({
    usePasskeys: () => ({
        isLoading: false, isError: false, isSuccess: true,
        data: [{id: 1, name: 'Phone', created_at: '2026-11-01T08:00:00+00:00', last_used_at: null, is_current: true}],
    }),
    useRegisterPasskey: () => ({mutateAsync: vi.fn(), isPending: false}),
    useRenamePasskey: () => ({mutateAsync: vi.fn(), isPending: false}),
    useDeletePasskey: () => ({mutateAsync: mockDeletePasskey, isPending: false}),
}))

import Settings from '..'

// 票 36vsz(決策 23vsz-1 第 3 點①②、第 6 點④⑤):設定頁上三個確認(刪標籤、撤銷 AI 鑰匙、刪 passkey)
// 改用骨架的底部面板 —— 手機寬貼底、電腦寬置中;返回鍵只關面板、不離開設定頁;Esc 關閉。
let deleted

beforeEach(() => {
    deleted = []
    mockDeletePasskey.mockReset()
    window.history.replaceState(null, '', '/settings')
    server.use(
        http.get('*/tags', () => HttpResponse.json({data: [{id: 2, tag_name: 'Laravel', is_private: false, post_count: 2}]})),
        http.get('*/tags/:id/post-count', () => HttpResponse.json({data: {post_count: 2}})),
        http.delete('*/tags/:id', ({params}) => {
            deleted.push(['tag', Number(params.id)])
            return new HttpResponse(null, {status: 204})
        }),
        http.get('*/ai-keys', () => HttpResponse.json({data: [{id: 5, name: 'old key', created_at: '2026-11-01T08:00:00+00:00', last_used_at: null}]})),
        http.delete('*/ai-keys/:id', ({params}) => {
            deleted.push(['ai-key', Number(params.id)])
            return new HttpResponse(null, {status: 204})
        }),
        http.get('*/posts/drafts', () => HttpResponse.json({data: []})),
    )
})

afterEach(() => resetViewport())

function Location() {
    const location = useLocation()
    return <div data-testid="location">{location.pathname}</div>
}

const renderSettings = () => render(
    <IntlProvider locale="en" messages={en}>
        <QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}>
            <BrowserRouter>
                <Location/>
                <Settings/>
            </BrowserRouter>
        </QueryClientProvider>
    </IntlProvider>
)

// 每一個確認:怎麼打開它、面板裡按哪一顆是「確定」
const CONFIRMS = [
    {
        name: '刪標籤',
        open: async () => fireEvent.click(await screen.findByRole('button', {name: en['settings.tags.delete_label'].replace('{name}', 'Laravel')})),
        confirmName: en['settings.tags.delete_button'],
    },
    {
        name: '撤銷 AI 鑰匙',
        open: async () => {
            const row = (await screen.findByText('old key')).closest('li')
            fireEvent.click(within(row).getByRole('button', {name: en['settings.ai_keys.revoke_button']}))
        },
        confirmName: en['settings.ai_keys.revoke_button'],
    },
    {
        name: '刪這次登入用的 passkey',
        open: async () => {
            const row = screen.getByText('Phone').closest('li')
            fireEvent.click(within(row).getByRole('button', {name: en['passkeys.delete_button']}))
        },
        confirmName: en['passkeys.confirm_delete.confirm_button'],
    },
]

describe.each(CONFIRMS)('設定頁的確認:$name', ({open, confirmName}) => {
    it('手機寬:打開的是骨架的底部面板,裡面有確定與取消', async () => {
        mockViewport('mobile')
        renderSettings()
        await open()

        const sheet = await screen.findByTestId('bottom-sheet')
        expect(sheet).toHaveAttribute('data-variant', 'sheet')
        // 刪標籤要先數完掛了幾篇,確定鈕才顯示字
        expect(await within(sheet).findByRole('button', {name: confirmName})).toBeInTheDocument()
        expect(within(sheet).getByRole('button', {name: en['passkeys.cancel_button']})).toBeInTheDocument()
    })

    it('手機寬:面板開著時按瀏覽器返回,面板關掉、仍停在設定頁、什麼都沒刪', async () => {
        mockViewport('mobile')
        renderSettings()
        await open()
        await screen.findByTestId('bottom-sheet')
        expect(isSheetHistoryEntry()).toBe(true)

        window.history.back()

        await waitFor(() => expect(screen.queryByTestId('bottom-sheet')).toBeNull())
        expect(screen.getByTestId('location')).toHaveTextContent('/settings')
        expect(window.location.pathname).toBe('/settings')
        expect(deleted).toEqual([])
        expect(mockDeletePasskey).not.toHaveBeenCalled()
    })

    it('手機寬:按取消關掉面板,不留下多餘的上一頁', async () => {
        mockViewport('mobile')
        renderSettings()
        await open()
        const sheet = await screen.findByTestId('bottom-sheet')

        fireEvent.click(within(sheet).getByRole('button', {name: en['passkeys.cancel_button']}))

        await waitFor(() => expect(screen.queryByTestId('bottom-sheet')).toBeNull())
        await waitFor(() => expect(isSheetHistoryEntry()).toBe(false))
        expect(deleted).toEqual([])
    })

    it('電腦寬:打開的是置中視窗,按 Esc 關閉', async () => {
        mockViewport('desktop')
        renderSettings()
        await open()
        const sheet = await screen.findByTestId('bottom-sheet')
        expect(sheet).toHaveAttribute('data-variant', 'dialog')

        fireEvent.keyDown(sheet, {key: 'Escape'})

        await waitFor(() => expect(screen.queryByTestId('bottom-sheet')).toBeNull())
        expect(deleted).toEqual([])
    })
})

it('按確定才真的刪(以 AI 鑰匙為例),刪完面板關掉、仍在設定頁', async () => {
    mockViewport('mobile')
    renderSettings()
    await CONFIRMS[1].open()
    const sheet = await screen.findByTestId('bottom-sheet')

    fireEvent.click(within(sheet).getByRole('button', {name: en['settings.ai_keys.revoke_button']}))

    await waitFor(() => expect(deleted).toEqual([['ai-key', 5]]))
    await waitFor(() => expect(screen.queryByTestId('bottom-sheet')).toBeNull())
    await waitFor(() => expect(window.location.pathname).toBe('/settings'))
})
