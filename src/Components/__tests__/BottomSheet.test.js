import React, {useState} from 'react'
import {render, screen, fireEvent, waitFor} from '@testing-library/react'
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

// 票 32vsz:頁面在 onClose 裡不關面板、而是在面板內退一步(例如旅遊地圖頁改過的編輯表單先問要不要放棄)時,
// 返回鍵用掉的那一筆要補回來,否則下一次返回就離開頁面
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
