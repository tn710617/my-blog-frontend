/* eslint-disable import/first */
import React from 'react'
import {act, fireEvent, render, screen, waitFor, within} from '@testing-library/react'
import {BrowserRouter, useLocation} from 'react-router'
import {IntlProvider} from 'react-intl'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {http, HttpResponse} from 'msw'
import en from '../../../locales/en.json'
import {server} from '../../../mocks/server'
import {mockViewport, resetViewport} from '../../../testUtils/mockViewport'
import {isSheetHistoryEntry} from '../../../hooks/useBackToClose'

vi.mock('mapbox-gl', () => {
    class FakeMap {
        on() { return this }
        off() { return this }
        remove() {}
    }
    return {default: {Map: FakeMap, accessToken: ''}}
})
vi.mock('mapbox-gl/dist/mapbox-gl.css', () => ({}))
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
    usePostPicker: () => ({data: [], isFetching: false, isSuccess: false}),
}))
vi.mock('../../../Components/Nav/SearchBoxComponent', () => ({
    default: () => null,
}))

import Nav from '../../../Components/Nav'
import TravelPinsNew from '..'
import {useModalStore} from '../stores/modalStore'
import {useMapStore} from '../stores/mapStore'
import {useAuthStore} from '../../../stores'

// 標題、日期、可見性收在表單的「更多」裡(決策 24vsz-1 第 3 點,票 39vsz)
const openMore = (sheet, messages) => fireEvent.click(within(sheet).getByRole('button', {name: messages['travel_pins.form.more']}))

const PIN = {id: 7, title: 'Kyoto Station', note: 'nice', visited_at: '2024-04-01', coordinates: [135.75, 34.98]}

function CurrentPath() {
    const location = useLocation()
    return <div data-testid="location">{location.pathname}</div>
}

const renderPage = () => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    return render(
        <QueryClientProvider client={queryClient}>
            <IntlProvider locale="en" messages={en}>
                <BrowserRouter>
                    <CurrentPath/>
                    <Nav/>
                    <TravelPinsNew/>
                </BrowserRouter>
            </IntlProvider>
        </QueryClientProvider>
    )
}

const openSheetAt = async (type, data) => {
    act(() => useModalStore.getState().openModal(type, data))
    return screen.findByTestId('pin-sheet')
}

beforeEach(() => {
    window.history.replaceState(null, '', '/travel-pins-new')
    server.use(http.get('*/travel-pins', () => HttpResponse.json({data: []})))
    useAuthStore.setState({isLoggedIn: true})
    useModalStore.setState({activeModal: null, modalData: null})
})

afterEach(() => {
    act(() => useModalStore.getState().closeModal())
    useMapStore.setState({mapInstance: null})
    resetViewport()
})

describe.each(['mobile', 'desktop'])('搜尋框在地圖頁裡、不在頁首(%s)', (viewport) => {
    beforeEach(() => mockViewport(viewport))

    it('搜尋框在地圖區塊內,頁首裡沒有它', () => {
        renderPage()
        const input = document.getElementById('location-search-input')
        expect(input).not.toBeNull()
        expect(screen.getByTestId('travel-pins-map-area')).toContainElement(input)
        expect(screen.getByTestId('site-header')).not.toContainElement(input)
        expect(document.querySelectorAll('#location-search-input')).toHaveLength(1)
    })

    it('打座標照舊列出結果,選了地圖飛過去', async () => {
        const flyTo = vi.fn()
        useMapStore.setState({mapInstance: {flyTo, getZoom: () => 2}})
        renderPage()
        const input = document.getElementById('location-search-input')

        fireEvent.change(input, {target: {value: '25.0330, 121.5654'}})

        const results = await screen.findAllByText('25.0330, 121.5654')
        fireEvent.click(results[0].closest('button'))
        expect(flyTo).toHaveBeenCalledWith(expect.objectContaining({center: [121.5654, 25.033]}))
    })

    it('打地名照舊向 Mapbox 查、列出地點', async () => {
        server.use(http.get('https://api.mapbox.com/geocoding/*', () => HttpResponse.json({
            features: [{id: 'place.1', text: 'Tokyo', place_name: 'Tokyo, Japan', center: [139.69, 35.68], place_type: ['place']}],
        })))
        renderPage()

        fireEvent.change(document.getElementById('location-search-input'), {target: {value: 'Tok'}})

        expect(await screen.findByText('Tokyo, Japan')).toBeInTheDocument()
    })
})

describe('手機寬:彈出視窗是共用底部面板,返回鍵只關面板', () => {
    beforeEach(() => mockViewport('mobile'))

    it('新增地圖點:從底部滑上的面板;按返回面板關掉、仍在地圖頁', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {draft: {coordinates: [121.5, 25.0]}})
        openMore(sheet, en)
        expect(sheet).toHaveAttribute('data-variant', 'sheet')
        expect(within(sheet).getByPlaceholderText(en['travel_pins.form.title_placeholder'])).toBeInTheDocument()
        expect(isSheetHistoryEntry()).toBe(true)

        act(() => window.history.back())

        await waitFor(() => expect(screen.queryByTestId('pin-sheet')).toBeNull())
        expect(screen.getByTestId('location')).toHaveTextContent('/travel-pins-new')
        expect(window.location.pathname).toBe('/travel-pins-new')
    })

    it('刪除確認:按一次返回整個面板關掉、仍在地圖頁', async () => {
        renderPage()
        const sheet = await openSheetAt('delete', {pin: PIN, pinId: PIN.id})
        expect(sheet).toHaveAttribute('data-variant', 'sheet')
        expect(within(sheet).getByText(en['travel_pins.delete_modal.delete_forever_button'])).toBeInTheDocument()

        act(() => window.history.back())

        await waitFor(() => expect(screen.queryByTestId('pin-sheet')).toBeNull())
        expect(window.location.pathname).toBe('/travel-pins-new')
    })

    it('刪除確認按「取消」:在同一個面板裡退回地圖點資訊', async () => {
        renderPage()
        const sheet = await openSheetAt('delete', {pin: PIN, pinId: PIN.id})

        fireEvent.click(within(sheet).getByText(en['travel_pins.delete_modal.cancel_button']))

        expect(await within(screen.getByTestId('pin-sheet')).findByText(en['travel_pins.popup.edit_button'])).toBeInTheDocument()
        expect(isSheetHistoryEntry()).toBe(true)
    })

    it('改了內容的編輯表單:按返回先問要不要放棄;再按返回回到表單,改過的內容還在', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {pin: PIN})
        openMore(sheet, en)
        const titleInput = within(sheet).getByPlaceholderText(en['travel_pins.form.title_placeholder'])
        fireEvent.change(titleInput, {target: {value: 'Kyoto Tower'}})

        act(() => window.history.back())

        expect(await screen.findByText(en['travel_pins.unsaved_modal.discard_button'])).toBeInTheDocument()
        expect(screen.getByTestId('pin-sheet')).toBeInTheDocument()
        await waitFor(() => expect(isSheetHistoryEntry()).toBe(true))

        act(() => window.history.back())

        expect(await screen.findByDisplayValue('Kyoto Tower')).toBeInTheDocument()
        expect(window.location.pathname).toBe('/travel-pins-new')
    })

    it('離開前確認按「放棄」:面板關掉,不留下多餘的上一頁', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {pin: PIN})
        openMore(sheet, en)
        fireEvent.change(within(sheet).getByPlaceholderText(en['travel_pins.form.title_placeholder']), {target: {value: 'x'}})
        fireEvent.click(within(sheet).getByText(en['travel_pins.form.cancel_button']))

        fireEvent.click(await screen.findByText(en['travel_pins.unsaved_modal.discard_button']))

        await waitFor(() => expect(screen.queryByTestId('pin-sheet')).toBeNull())
        await waitFor(() => expect(isSheetHistoryEntry()).toBe(false))
    })
})

describe('電腦寬:置中視窗,Esc 關閉', () => {
    beforeEach(() => mockViewport('desktop'))

    it.each([
        ['新增地圖點', 'form', {draft: {coordinates: [121.5, 25.0]}}],
        ['地圖點資訊', 'display', {pin: PIN, pinId: PIN.id}],
    ])('%s:置中視窗,按 Esc 關閉', async (_, type, data) => {
        renderPage()
        const sheet = await openSheetAt(type, data)
        expect(sheet).toHaveAttribute('data-variant', 'dialog')

        fireEvent.keyDown(document.activeElement ?? document.body, {key: 'Escape'})

        await waitFor(() => expect(screen.queryByTestId('pin-sheet')).toBeNull())
    })

    it('刪除確認按 Esc:整個面板關掉', async () => {
        renderPage()
        await openSheetAt('delete', {pin: PIN, pinId: PIN.id})

        fireEvent.keyDown(document.activeElement ?? document.body, {key: 'Escape'})

        await waitFor(() => expect(screen.queryByTestId('pin-sheet')).toBeNull())
    })
})

describe('地圖區塊與浮動按鈕', () => {
    it('手機寬:定位鈕與放地圖點鈕在地圖區塊內,不貼著整個畫面(不被底部導覽蓋住)', () => {
        mockViewport('mobile')
        renderPage()
        const area = screen.getByTestId('travel-pins-map-area')
        expect(area).toContainElement(screen.getByTitle(en['travel_pins.location.get_current_location']))
        expect(area.className).not.toContain('h-screen')
    })
})
