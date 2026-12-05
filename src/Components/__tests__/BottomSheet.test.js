import React, {useState} from 'react'
import {render, screen, fireEvent, waitFor, within} from '@testing-library/react'
import {BrowserRouter, useLocation} from 'react-router'
import {IntlProvider} from 'react-intl'
import en from '../../locales/en.json'
import BottomSheet from '../BottomSheet'
import {isSheetHistoryEntry} from '../../hooks/useBackToClose'
import {mockViewport, resetViewport} from '../../testUtils/mockViewport'

// 票 31vsz 的接口:全站共用的底部面板與「返回鍵只關面板」(決策 23vsz-1 第 3 點①②)
function Harness({onClose = () => {}}) {
    const [open, setOpen] = useState(false)
    const location = useLocation()
    return (
        <>
            <div data-testid="location">{location.pathname + location.search}</div>
            <button type="button" onClick={() => setOpen(true)}>open sheet</button>
            <BottomSheet open={open} onClose={() => { onClose(); setOpen(false) }} title="Sheet title">
                <p>sheet content</p>
            </BottomSheet>
        </>
    )
}

const renderHarness = (props) => render(
    <IntlProvider locale="en" messages={en}>
        <BrowserRouter>
            <Harness {...props}/>
        </BrowserRouter>
    </IntlProvider>
)

// Headless UI 判斷「點在面板外」時會讀 clientX,觸控事件兩個座標都給
const touchAt = (clientY) => ({touches: [{clientX: 10, clientY}], changedTouches: [{clientX: 10, clientY}]})
const touchEndAt = () => ({touches: [], changedTouches: [{clientX: 10, clientY: 0}]})

const openSheet = async () => {
    fireEvent.click(screen.getByText('open sheet'))
    return screen.findByTestId('bottom-sheet')
}

beforeEach(() => {
    window.history.replaceState(null, '', '/some-page?x=1')
})

afterEach(() => {
    resetViewport()
})

describe('返回鍵只關面板', () => {
    beforeEach(() => mockViewport('mobile'))

    it('面板開著時按瀏覽器返回:面板關掉、網址不變', async () => {
        renderHarness()
        await openSheet()
        expect(isSheetHistoryEntry()).toBe(true)

        window.history.back()

        await waitFor(() => expect(screen.queryByTestId('bottom-sheet')).toBeNull())
        expect(screen.getByTestId('location')).toHaveTextContent('/some-page?x=1')
        expect(window.location.pathname + window.location.search).toBe('/some-page?x=1')
    })

    it('用面板自己的關閉鈕關掉:替使用者退掉面板那一筆,不留下多餘的上一頁', async () => {
        renderHarness()
        await openSheet()
        expect(isSheetHistoryEntry()).toBe(true)

        fireEvent.click(screen.getByRole('button', {name: en['sheet.close']}))

        await waitFor(() => expect(screen.queryByTestId('bottom-sheet')).toBeNull())
        await waitFor(() => expect(isSheetHistoryEntry()).toBe(false))
        expect(screen.getByTestId('location')).toHaveTextContent('/some-page?x=1')
    })
})

function StepBackHarness() {
    const [step, setStep] = useState(0)
    const location = useLocation()
    return (
        <>
            <div data-testid="location">{location.pathname + location.search}</div>
            <button type="button" onClick={() => setStep(2)}>open two steps</button>
            <BottomSheet open={step > 0} onClose={() => setStep((s) => s - 1)} title="Steps">
                <p>{`step ${step}`}</p>
            </BottomSheet>
        </>
    )
}

describe('返回鍵只關面板:頁面在面板內退一步', () => {
    beforeEach(() => mockViewport('mobile'))

    it('第一次返回退一步、面板還開著且那一筆補回來;第二次返回才關面板,網址不變', async () => {
        render(
            <IntlProvider locale="en" messages={en}>
                <BrowserRouter>
                    <StepBackHarness/>
                </BrowserRouter>
            </IntlProvider>
        )
        fireEvent.click(screen.getByText('open two steps'))
        await screen.findByText('step 2')

        window.history.back()

        expect(await screen.findByText('step 1')).toBeInTheDocument()
        await waitFor(() => expect(isSheetHistoryEntry()).toBe(true))

        window.history.back()

        await waitFor(() => expect(screen.queryByTestId('bottom-sheet')).toBeNull())
        expect(window.location.pathname + window.location.search).toBe('/some-page?x=1')
    })
})

// 票 37vsz:「我的」面板裡按登入,是關掉一個面板、同一下打開另一個
function SwapHarness() {
    const [which, setWhich] = useState(null)
    return (
        <>
            <button type="button" onClick={() => setWhich('a')}>open a</button>
            <BottomSheet open={which === 'a'} onClose={() => setWhich(null)} title="A" testId="sheet-a">
                <button type="button" onClick={() => setWhich('b')}>swap to b</button>
            </BottomSheet>
            <BottomSheet open={which === 'b'} onClose={() => setWhich(null)} title="B" testId="sheet-b">
                <p>b content</p>
            </BottomSheet>
        </>
    )
}

describe('返回鍵只關面板:關掉一個面板、同一下打開另一個', () => {
    beforeEach(() => mockViewport('mobile'))

    const renderSwap = () => render(
        <IntlProvider locale="en" messages={en}>
            <BrowserRouter>
                <SwapHarness/>
            </BrowserRouter>
        </IntlProvider>
    )

    // 回傳打開 A 之後的歷史筆數,讓測試比對換成 B 之後沒有多一筆
    const swap = async () => {
        fireEvent.click(screen.getByText('open a'))
        const swapButton = await screen.findByText('swap to b')
        const lengthWithA = window.history.length
        fireEvent.click(swapButton)
        await screen.findByTestId('sheet-b')
        await waitFor(() => expect(screen.queryByTestId('sheet-a')).toBeNull())
        return lengthWithA
    }

    it('新面板接手舊面板那一筆,用關閉鈕關掉後退回打開前那一筆', async () => {
        renderSwap()
        const lengthWithA = await swap()
        expect(window.history.length).toBe(lengthWithA)

        fireEvent.click(within(screen.getByTestId('sheet-b')).getByRole('button', {name: en['sheet.close']}))

        await waitFor(() => expect(screen.queryByTestId('sheet-b')).toBeNull())
        await waitFor(() => expect(isSheetHistoryEntry()).toBe(false))
        expect(window.location.pathname + window.location.search).toBe('/some-page?x=1')
    })

    it('按一次返回就關掉新面板,而且已經回到打開前那一筆', async () => {
        renderSwap()
        await swap()

        window.history.back()

        await waitFor(() => expect(screen.queryByTestId('sheet-b')).toBeNull())
        await waitFor(() => expect(isSheetHistoryEntry()).toBe(false))
        expect(window.location.pathname + window.location.search).toBe('/some-page?x=1')
    })
})

describe('返回鍵只關面板:面板開著時整個被卸下', () => {
    beforeEach(() => mockViewport('mobile'))

    it('不替它退那一筆,緊接著打開的面板不會被那一次退回關掉', async () => {
        const first = renderHarness()
        await openSheet()
        first.unmount()
        // 讓卸下時排的那一拍先跑完,再在 popstate 送到之前打開下一個面板
        await Promise.resolve()
        renderHarness()
        fireEvent.click(screen.getByText('open sheet'))
        await new Promise((resolve) => setTimeout(resolve, 50))

        expect(screen.getByTestId('bottom-sheet')).toBeInTheDocument()
        expect(isSheetHistoryEntry()).toBe(true)
    })
})

describe('手機寬:貼底、往下滑關閉', () => {
    beforeEach(() => mockViewport('mobile'))

    it('面板貼著畫面底部,內容區捲動不帶動後面的頁面', async () => {
        renderHarness()
        const sheet = await openSheet()
        expect(sheet).toHaveAttribute('data-variant', 'sheet')
        expect(sheet.parentElement.className).toContain('bottom-0')
        expect(screen.getByTestId('bottom-sheet-body').className).toContain('overscroll-contain')
    })

    it('拖把手往下超過門檻放手就關', async () => {
        const onClose = vi.fn()
        renderHarness({onClose})
        await openSheet()
        const handle = screen.getByTestId('bottom-sheet-handle')

        fireEvent.touchStart(handle, touchAt(100))
        fireEvent.touchMove(handle, touchAt(250))
        fireEvent.touchEnd(handle, touchEndAt())

        expect(onClose).toHaveBeenCalledTimes(1)
        await waitFor(() => expect(screen.queryByTestId('bottom-sheet')).toBeNull())
    })

    it('只拖一點點放手:面板彈回去、不關', async () => {
        const onClose = vi.fn()
        renderHarness({onClose})
        const sheet = await openSheet()
        const handle = screen.getByTestId('bottom-sheet-handle')

        fireEvent.touchStart(handle, touchAt(100))
        fireEvent.touchMove(handle, touchAt(130))
        fireEvent.touchEnd(handle, touchEndAt())

        expect(onClose).not.toHaveBeenCalled()
        expect(sheet.style.transform).toBe('')
    })
})

describe('電腦寬:置中視窗', () => {
    beforeEach(() => mockViewport('desktop'))

    it('面板在畫面中間,沒有拖拉把手', async () => {
        renderHarness()
        const sheet = await openSheet()
        expect(sheet).toHaveAttribute('data-variant', 'dialog')
        expect(sheet.parentElement.className).toContain('items-center')
        expect(sheet.parentElement.className).toContain('justify-center')
        expect(screen.queryByTestId('bottom-sheet-handle')).toBeNull()
    })

    it('按 Esc 關閉', async () => {
        renderHarness()
        await openSheet()

        fireEvent.keyDown(document.activeElement ?? document.body, {key: 'Escape'})

        await waitFor(() => expect(screen.queryByTestId('bottom-sheet')).toBeNull())
    })
})
