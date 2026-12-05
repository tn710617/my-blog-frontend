import React from 'react'
import {render, screen, fireEvent, waitFor, within} from '@testing-library/react'
import {BrowserRouter} from 'react-router'
import {IntlProvider} from 'react-intl'
import {vi} from 'vitest'
import LoginModal from '../LoginModal'
import MePanel from '../Nav/MePanel'
import {useAuthStore, useLoginModalStore} from '../../stores'
import {isSheetHistoryEntry} from '../../hooks/useBackToClose'
import {mockViewport, resetViewport} from '../../testUtils/mockViewport'
import en from '../../locales/en.json'

// 票 37vsz:登入小視窗改用共用底部面板(決策 23vsz-1 第 3 點②、第 6 點),
// passkey 與錢包兩種登入在新外框裡照舊走得完(決策 15)。
const {mockPasskeyLogin, mockWalletLogin} = vi.hoisted(() => ({
    mockPasskeyLogin: vi.fn(),
    mockWalletLogin: vi.fn(),
}))

vi.mock('../../APIs/passkeys', () => ({
    usePasskeyLogin: () => ({mutateAsync: mockPasskeyLogin, isPending: false}),
}))
vi.mock('../../APIs/auth', () => ({
    useLoginWithMetaMask: () => ({mutateAsync: mockWalletLogin, isPending: false}),
    useLogout: () => ({mutateAsync: vi.fn(), isPending: false}),
}))
vi.mock('../../wallet/getProvider', () => ({disconnectWalletSession: vi.fn()}))

const renderLogin = (ui = <LoginModal/>) => render(
    <IntlProvider locale="en" messages={en}>
        <BrowserRouter>{ui}</BrowserRouter>
    </IntlProvider>
)

const openLogin = async () => {
    useLoginModalStore.setState({showLoginModal: true})
    return screen.findByTestId('login-sheet')
}

beforeEach(() => {
    vi.clearAllMocks()
    window.history.replaceState(null, '', '/about?x=1')
    useAuthStore.setState({isLoggedIn: false})
    useLoginModalStore.setState({showLoginModal: false})
})

afterEach(() => {
    resetViewport()
})

describe('手機寬:登入視窗是共用底部面板', () => {
    beforeEach(() => mockViewport('mobile'))

    it('打開時從底部滑上的共用面板,裡面是 passkey 主按鈕與改用錢包', async () => {
        renderLogin()
        const sheet = await openLogin()

        expect(sheet).toHaveAttribute('data-variant', 'sheet')
        expect(sheet.parentElement.className).toContain('bottom-0')
        expect(within(sheet).getByTestId('bottom-sheet-handle')).toBeInTheDocument()
        expect(within(sheet).getByRole('button', {name: en['login_modal.passkey_button']})).toBeInTheDocument()
        expect(within(sheet).getByRole('button', {name: en['login_modal.use_wallet']})).toBeInTheDocument()
    })

    it('按瀏覽器返回:登入視窗關掉、網址不變', async () => {
        renderLogin()
        await openLogin()
        expect(isSheetHistoryEntry()).toBe(true)

        window.history.back()

        await waitFor(() => expect(screen.queryByTestId('login-sheet')).toBeNull())
        expect(useLoginModalStore.getState().showLoginModal).toBe(false)
        expect(window.location.pathname + window.location.search).toBe('/about?x=1')
    })

    it('往下滑關閉', async () => {
        renderLogin()
        await openLogin()
        const handle = screen.getByTestId('bottom-sheet-handle')

        fireEvent.touchStart(handle, {touches: [{clientX: 10, clientY: 100}]})
        fireEvent.touchMove(handle, {touches: [{clientX: 10, clientY: 260}]})
        fireEvent.touchEnd(handle, {touches: [], changedTouches: [{clientX: 10, clientY: 260}]})

        await waitFor(() => expect(screen.queryByTestId('login-sheet')).toBeNull())
        expect(useLoginModalStore.getState().showLoginModal).toBe(false)
    })

    it('從「我的」面板按登入:換成登入視窗,用關閉鈕關掉後不留多餘的上一頁', async () => {
        const Harness = () => {
            const [open, setOpen] = React.useState(true)
            return <>
                <MePanel open={open} onClose={() => setOpen(false)}/>
                <LoginModal/>
            </>
        }
        renderLogin(<Harness/>)
        const mePanel = await screen.findByTestId('me-panel')
        const lengthWithMePanel = window.history.length

        fireEvent.click(within(mePanel).getByRole('button', {name: en['nav.login_button']}))

        const sheet = await screen.findByTestId('login-sheet')
        await waitFor(() => expect(screen.queryByTestId('me-panel')).toBeNull())
        expect(isSheetHistoryEntry()).toBe(true)
        // 登入視窗接手「我的」那一筆,沒有多推一筆
        expect(window.history.length).toBe(lengthWithMePanel)

        fireEvent.click(within(sheet).getByRole('button', {name: en['sheet.close']}))

        await waitFor(() => expect(screen.queryByTestId('login-sheet')).toBeNull())
        // 退回的是打開「我的」之前那一筆,不是「我的」留下的那一筆
        await waitFor(() => expect(isSheetHistoryEntry()).toBe(false))
        expect(window.location.pathname + window.location.search).toBe('/about?x=1')
    })
})

describe('電腦寬:登入視窗置中', () => {
    beforeEach(() => mockViewport('desktop'))

    it('置中、沒有拖拉把手,按 Esc 關閉', async () => {
        renderLogin()
        const sheet = await openLogin()

        expect(sheet).toHaveAttribute('data-variant', 'dialog')
        expect(sheet.parentElement.className).toContain('items-center')
        expect(sheet.parentElement.className).toContain('justify-center')
        expect(within(sheet).queryByTestId('bottom-sheet-handle')).toBeNull()

        fireEvent.keyDown(document.activeElement ?? document.body, {key: 'Escape'})

        await waitFor(() => expect(screen.queryByTestId('login-sheet')).toBeNull())
        expect(useLoginModalStore.getState().showLoginModal).toBe(false)
    })
})

describe.each(['mobile', 'desktop'])('%s:兩種登入在新外框裡照舊走得完', (kind) => {
    beforeEach(() => mockViewport(kind))

    it('passkey 登入成功後登入視窗關閉', async () => {
        mockPasskeyLogin.mockResolvedValue(undefined)
        renderLogin()
        const sheet = await openLogin()

        fireEvent.click(within(sheet).getByRole('button', {name: en['login_modal.passkey_button']}))

        await waitFor(() => expect(screen.queryByTestId('login-sheet')).toBeNull())
        expect(mockPasskeyLogin).toHaveBeenCalledTimes(1)
        expect(mockWalletLogin).not.toHaveBeenCalled()
    })

    it('錢包登入成功後登入視窗關閉', async () => {
        mockWalletLogin.mockResolvedValue(undefined)
        renderLogin()
        const sheet = await openLogin()

        fireEvent.click(within(sheet).getByRole('button', {name: en['login_modal.use_wallet']}))
        fireEvent.click(within(sheet).getByRole('button', {name: en['login_modal.button_text']}))

        await waitFor(() => expect(screen.queryByTestId('login-sheet')).toBeNull())
        expect(mockWalletLogin).toHaveBeenCalledTimes(1)
        expect(mockPasskeyLogin).not.toHaveBeenCalled()
    })
})
