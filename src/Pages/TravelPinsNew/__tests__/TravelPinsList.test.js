/* eslint-disable import/first */
import React from 'react'
import fs from 'node:fs'
import path from 'node:path'
import {act, fireEvent, render, screen, waitFor, within} from '@testing-library/react'
import {BrowserRouter} from 'react-router'
import {IntlProvider} from 'react-intl'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {http, HttpResponse} from 'msw'
import zh from '../../../locales/zh-TW.json'
import en from '../../../locales/en.json'
import {server} from '../../../mocks/server'
import {mockViewport, resetViewport} from '../../../testUtils/mockViewport'
import {clickablesMissingAppFeel} from '../../../testUtils/clickableFeel'

vi.mock('mapbox-gl', () => {
    class FakeMap {
        on() { return this }
        off() { return this }
        remove() {}
    }
    return {default: {Map: FakeMap, accessToken: ''}}
})
vi.mock('mapbox-gl/dist/mapbox-gl.css', () => ({}))

import TravelPinsNew from '..'
import {useModalStore} from '../stores/modalStore'
import {useMapStore} from '../stores/mapStore'
import {useListStore, showTrip} from '../stores/listStore'
import {registerTripPanelSection} from '../stores/tripPanelStore'
import {TRIP_ROUTE_SOURCE_ID, TRIP_ROUTE_LAYER_ID} from '../utils/tripRoute'
import {useAuthStore} from '../../../stores'

// 清單與旅程路線(決策 24vsz-1 第 21、22 點)。地圖本身在 jsdom 裡起不來(mapbox-gl 換成空殼),
// 「地圖收到的指令」由 fakeMap 記下來:飛到哪、縮放到哪個範圍、畫了 / 拿掉哪條線。

const KYOTO = {id: 10, name: '京都', started_on: '2027-04-01', ended_on: '2027-04-03'}
const TOKYO = {id: 11, name: '東京', started_on: '2026-10-05', ended_on: '2026-10-06'}

const apiPin = (id, fields = {}) => ({
    id,
    title: `Pin ${id}`,
    note: null,
    latitude: `35.0${id}`,
    longitude: `135.7${id}`,
    visited_at: '2027-04-01',
    recorded_at: null,
    day_order: null,
    photo_url: null,
    visibility: 'public',
    travel_trip: null,
    created_at: `2027-04-01T00:00:${String(id).padStart(2, '0')}Z`,
    updated_at: '2027-04-01T00:00:00Z',
    ...fields,
})
const inKyoto = {travel_trip: {id: 10, name: '京都'}}
const inTokyo = {travel_trip: {id: 11, name: '東京'}}

// 京都三個點(兩天;4/1 有兩個,照記下來的時間 1 在 2 前)、東京一個、不屬於任何一趟的 2026 與 2025 各一個
const PINS = [
    apiPin(1, {...inKyoto, visited_at: '2027-04-01', recorded_at: '2027-04-01T01:00:00Z', photo_url: 'https://example.com/1.jpg',
        note: '**清水寺**的夕陽\n第二行\n第三行\n第四行很長很長'}),
    apiPin(2, {...inKyoto, visited_at: '2027-04-01', recorded_at: '2027-04-01T05:00:00Z'}),
    apiPin(3, {...inKyoto, visited_at: '2027-04-03', visibility: 'private'}),
    apiPin(4, {...inTokyo, visited_at: '2026-10-06'}),
    apiPin(5, {visited_at: '2026-12-25'}),
    apiPin(6, {visited_at: '2025-03-01'}),
]
const coordsOf = (id) => [Number(`135.7${id}`), Number(`35.0${id}`)]

let writes
let pinsForRequest
// 模擬後端記得寫過的欄位:之後的讀取與排序回應都帶著它們
let edited
const serverPin = (id) => {
    const pin = {...pinsForRequest().find((p) => p.id === id), ...edited.get(id)}
    if ('travel_trip_id' in pin) {
        const trip = [KYOTO, TOKYO].find((t) => t.id === pin.travel_trip_id)
        pin.travel_trip = trip ? {id: trip.id, name: trip.name} : null
        delete pin.travel_trip_id
    }
    return pin
}

const makeFakeMap = () => {
    const sources = new Map()
    const layers = new Set()
    return {
        sources,
        layers,
        flyTo: vi.fn(),
        fitBounds: vi.fn(),
        resize: vi.fn(),
        getZoom: () => 3,
        getSource: (id) => (sources.has(id) ? {setData: (data) => sources.set(id, data)} : undefined),
        addSource: vi.fn((id, spec) => sources.set(id, spec.data)),
        removeSource: vi.fn((id) => sources.delete(id)),
        getLayer: (id) => (layers.has(id) ? {id} : undefined),
        addLayer: vi.fn((spec) => layers.add(spec.id)),
        removeLayer: vi.fn((id) => layers.delete(id)),
    }
}

let fakeMap

const renderPage = ({locale = 'zh-TW'} = {}) => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    const result = render(
        <QueryClientProvider client={queryClient}>
            <IntlProvider locale={locale} messages={locale === 'en' ? en : zh}>
                <BrowserRouter>
                    <TravelPinsNew/>
                </BrowserRouter>
            </IntlProvider>
        </QueryClientProvider>
    )
    act(() => useMapStore.setState({mapInstance: fakeMap, isMapReady: true}))
    return result
}

const list = () => screen.getByTestId('travel-pins-list')
const findItem = async (id) => {
    await screen.findByText(`Pin ${id}`)
    return list().querySelector(`[data-pin-id="${id}"]`)
}

beforeEach(() => {
    writes = []
    edited = new Map()
    // 後端照建立時間由新到舊回,與清單的順序相反
    pinsForRequest = () => [...PINS].reverse()
    fakeMap = makeFakeMap()
    window.history.replaceState(null, '', '/travel-pins-new')
    Element.prototype.scrollBy = vi.fn()
    server.use(
        http.get('*/travel-pins', () => HttpResponse.json({data: pinsForRequest().map((pin) => serverPin(pin.id))})),
        http.get('*/travel-trips', () => HttpResponse.json({data: [TOKYO, KYOTO]})),
        http.put('*/travel-pins/day-order', async ({request}) => {
            const body = await request.json()
            writes.push({method: 'PUT', url: 'day-order', body})
            body.pin_ids.forEach((id, i) => edited.set(id, {...edited.get(id), day_order: i + 1}))
            return HttpResponse.json({data: body.pin_ids.map(serverPin)})
        }),
        http.put('*/travel-pins/:id', async ({request, params}) => {
            const body = await request.json()
            writes.push({method: 'PUT', id: Number(params.id), body})
            edited.set(Number(params.id), {...edited.get(Number(params.id)), ...body})
            return HttpResponse.json({data: serverPin(Number(params.id))})
        }),
        http.delete('*/travel-pins/:id', ({params}) => {
            writes.push({method: 'DELETE', id: Number(params.id)})
            return new HttpResponse(null, {status: 204})
        }),
    )
    useAuthStore.setState({isLoggedIn: false})
    useModalStore.setState({activeModal: null, modalData: null})
    useListStore.getState().reset()
})

afterEach(() => {
    act(() => useModalStore.getState().closeModal())
    resetViewport()
    delete document.elementFromPoint
})

describe('清單在兩種寬度的擺法(決策 24vsz-1 第 21 點)', () => {
    it('手機寬:上方有「地圖 / 清單」切換;按「清單」後清單可見、地圖區塊與浮動按鈕不可見', async () => {
        mockViewport('mobile')
        renderPage()
        expect(screen.queryByTestId('travel-pins-list')).toBeNull()
        expect(screen.getByTestId('travel-pins-map-area')).toBeVisible()
        expect(screen.getByRole('tablist')).toBeVisible()
        expect(screen.getByRole('tab', {name: zh['travel_pins.list.view_map']})).toHaveAttribute('aria-selected', 'true')
        expect(screen.getByRole('tab', {name: zh['travel_pins.list.view_list']})).toHaveAttribute('aria-selected', 'false')

        fireEvent.click(screen.getByRole('tab', {name: zh['travel_pins.list.view_list']}))

        expect(list()).toBeVisible()
        expect(await within(list()).findByText('Pin 1')).toBeVisible()
        expect(screen.getByTestId('travel-pins-map-area')).not.toBeVisible()
        expect(screen.getByTitle(zh['travel_pins.location.get_current_location'])).not.toBeVisible()

        fireEvent.click(screen.getByRole('tab', {name: zh['travel_pins.list.view_map']}))
        expect(screen.getByTestId('travel-pins-map-area')).toBeVisible()
        expect(fakeMap.resize).toHaveBeenCalled()
        // 資料回來之後切回地圖:切換列照樣在、可再切到清單
        expect(screen.getByRole('tablist')).toBeVisible()
        expect(screen.getByRole('tab', {name: zh['travel_pins.list.view_map']})).toHaveAttribute('aria-selected', 'true')
        fireEvent.click(screen.getByRole('tab', {name: zh['travel_pins.list.view_list']}))
        expect(list()).toBeVisible()
    })

    it('電腦寬:清單在左欄、地圖在右邊,兩者同時可見,沒有切換', async () => {
        mockViewport('desktop')
        renderPage()

        expect(await within(list()).findByText('Pin 1')).toBeVisible()
        expect(screen.getByTestId('travel-pins-map-area')).toBeVisible()
        expect(screen.queryByRole('tab', {name: zh['travel_pins.list.view_list']})).toBeNull()
    })
})

describe('分段與每一則(決策 24vsz-1 第 21 點)', () => {
    it('段的順序由新到舊、旅程段標題是旅程名與起訖、段內由早到晚、不屬於任何一趟的照年份穿插', async () => {
        mockViewport('desktop')
        renderPage()
        await within(list()).findByText('Pin 1')

        const sections = [...list().querySelectorAll('section[data-section]')]
        expect(sections.map((s) => s.dataset.section)).toEqual(['trip-10', 'year-2026', 'trip-11', 'year-2025'])

        const kyotoTitle = screen.getByTestId('trip-title-10')
        expect(kyotoTitle).toHaveTextContent('京都')
        expect(kyotoTitle).toHaveTextContent('2027/4/1 – 2027/4/3')
        expect(sections[1]).toHaveTextContent(zh['travel_pins.list.year_section'].replace('{year}', '2026'))

        expect([...sections[0].querySelectorAll('[data-pin-id]')].map((li) => li.dataset.pinId)).toEqual(['1', '2', '3'])
    })

    it('一則有照片與長筆記的點:看得到縮圖、標題、日期,筆記去掉 Markdown、截成兩行;沒有照片的是佔位圖', async () => {
        mockViewport('desktop')
        renderPage()
        const item = await findItem(1)

        expect(within(item).getByTestId('pin-list-thumb')).toHaveAttribute('src', 'https://example.com/1.jpg')
        expect(within(item).getByText('Pin 1')).toBeInTheDocument()
        expect(within(item).getByText('2027/4/1')).toBeInTheDocument()
        const note = within(item).getByTestId('pin-list-note')
        expect(note).toHaveClass('line-clamp-2')
        expect(note.textContent).toMatch(/^清水寺的夕陽/)

        expect(within(await findItem(2)).getByTestId('pin-list-thumb-placeholder')).toBeInTheDocument()
    })

    it('只有自己看的點有鎖頭,公開的沒有', async () => {
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        renderPage()

        expect(within(await findItem(3)).getByTestId('pin-list-lock')).toHaveTextContent(zh['travel_pins.visibility.private'])
        expect(within(await findItem(2)).queryByTestId('pin-list-lock')).toBeNull()
    })

    it('有錄音的點,標題那一列(鎖頭旁邊)有一個小圖示並講出幾段;沒有錄音的沒有', async () => {
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        const notes = [{id: 71, url: 'https://example.com/a.m4a', duration: 12}, {id: 72, url: 'https://example.com/b.m4a', duration: 30}]
        server.use(http.get('*/travel-pins', () => HttpResponse.json({data: PINS.map((pin) => (
            pin.id === 3 ? {...pin, voice_notes: notes} : pin.id === 1 ? {...pin, voice_notes: []} : pin))})))
        renderPage()

        const withVoice = await findItem(3)
        const badge = within(withVoice).getByTestId('pin-list-voice')
        expect(badge).toHaveTextContent('有 2 段錄音')
        expect(badge).toHaveAttribute('title', '有 2 段錄音')
        expect(badge.parentElement).toBe(within(withVoice).getByTestId('pin-list-lock').parentElement)
        expect(within(await findItem(1)).queryByTestId('pin-list-voice')).toBeNull()
        expect(within(await findItem(2)).queryByTestId('pin-list-voice')).toBeNull()
    })
})

describe('清單與地圖連動(決策 24vsz-1 第 21 點)', () => {
    it('手機寬點清單的一則:切回地圖、地圖飛到那個座標、那個點的內容面板打開', async () => {
        mockViewport('mobile')
        renderPage()
        fireEvent.click(screen.getByRole('tab', {name: zh['travel_pins.list.view_list']}))
        const item = await findItem(4)

        fireEvent.click(within(item).getByRole('button', {name: /Pin 4/}))

        expect(screen.queryByTestId('travel-pins-list')).toBeNull()
        expect(screen.getByTestId('travel-pins-map-area')).toBeVisible()
        expect(fakeMap.flyTo).toHaveBeenCalledWith(expect.objectContaining({center: coordsOf(4)}))
        const sheet = await screen.findByTestId('pin-sheet')
        expect(within(sheet).getAllByText('Pin 4').length).toBeGreaterThan(0)
    })

    it('電腦寬點地圖上的一個點(打開它的內容)時,左欄捲到那一則並標示它', async () => {
        mockViewport('desktop')
        renderPage()
        const item = await findItem(6)
        expect(item).not.toHaveAttribute('aria-current')
        screen.getByTestId('pin-list').getBoundingClientRect = () => ({top: 0, bottom: 500})
        item.getBoundingClientRect = () => ({top: 700, bottom: 800})

        // 地圖上的足跡被點到時 SymbolsManager 走 openPinPopup → openModal('display'),這裡直接觸發同一件事
        act(() => useModalStore.getState().openModal('display', {pin: {id: 6, title: 'Pin 6'}, pinId: 6}))

        await waitFor(() => expect(item).toHaveAttribute('aria-current', 'true'))
        expect(item).toHaveClass('bg-indigo-50')
        // 那一則在清單可見範圍下面 300px:清單自己往下捲剛好讓它露出來,不捲整頁
        expect(Element.prototype.scrollBy.mock.contexts).toContain(screen.getByTestId('pin-list'))
        expect(Element.prototype.scrollBy).toHaveBeenLastCalledWith({top: 300, behavior: 'smooth'})
    })

    it('手機寬不做「點地圖 → 清單標示」這個方向', async () => {
        mockViewport('mobile')
        renderPage()
        fireEvent.click(screen.getByRole('tab', {name: zh['travel_pins.list.view_list']}))
        const item = await findItem(6)

        act(() => useModalStore.getState().openModal('display', {pin: {id: 6, title: 'Pin 6'}, pinId: 6}))

        expect(item).not.toHaveAttribute('aria-current')
    })
})

describe('顯示一趟旅程(接口;決策 24vsz-1 第 22 點)', () => {
    it('初始沒有線;點一趟三個點的旅程標題,地圖收到照順序經過三個座標的線與涵蓋三點的範圍;再點一次線被移除', async () => {
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        renderPage()
        await within(list()).findByText('Pin 1')
        expect(fakeMap.addSource).not.toHaveBeenCalled()
        expect(fakeMap.layers.has(TRIP_ROUTE_LAYER_ID)).toBe(false)

        fireEvent.click(screen.getByTestId('trip-title-10'))

        await waitFor(() => expect(fakeMap.layers.has(TRIP_ROUTE_LAYER_ID)).toBe(true))
        expect(fakeMap.sources.get(TRIP_ROUTE_SOURCE_ID).geometry).toEqual({
            type: 'LineString', coordinates: [coordsOf(1), coordsOf(2), coordsOf(3)],
        })
        expect(fakeMap.fitBounds).toHaveBeenLastCalledWith(
            [[135.71, 35.01], [135.73, 35.03]],
            expect.anything(),
        )
        expect(screen.getByTestId('trip-title-10')).toHaveAttribute('aria-pressed', 'true')

        fireEvent.click(screen.getByTestId('trip-title-10'))

        await waitFor(() => expect(fakeMap.layers.has(TRIP_ROUTE_LAYER_ID)).toBe(false))
        expect(fakeMap.sources.has(TRIP_ROUTE_SOURCE_ID)).toBe(false)
    })

    it('選別趟時換掉;從接口 showTrip 給一趟也畫,清單捲到那一趟的段落;給 null 拿掉', async () => {
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        renderPage()
        await within(list()).findByText('Pin 1')

        fireEvent.click(screen.getByTestId('trip-title-10'))
        await waitFor(() => expect(fakeMap.layers.has(TRIP_ROUTE_LAYER_ID)).toBe(true))
        screen.getByTestId('pin-list').getBoundingClientRect = () => ({top: 100, bottom: 600})
        list().querySelector('section[data-section="trip-11"]').getBoundingClientRect = () => ({top: 900, bottom: 1000})

        act(() => showTrip(11))
        // 東京只有一個點:沒有線,地圖縮放到那個點
        await waitFor(() => expect(fakeMap.layers.has(TRIP_ROUTE_LAYER_ID)).toBe(false))
        expect(fakeMap.fitBounds).toHaveBeenLastCalledWith([coordsOf(4), coordsOf(4)], expect.anything())
        expect(Element.prototype.scrollBy.mock.contexts).toContain(screen.getByTestId('pin-list'))
        expect(Element.prototype.scrollBy).toHaveBeenLastCalledWith({top: 800, behavior: 'smooth'})

        act(() => showTrip(10))
        await waitFor(() => expect(fakeMap.layers.has(TRIP_ROUTE_LAYER_ID)).toBe(true))
        act(() => showTrip(null))
        await waitFor(() => expect(fakeMap.layers.has(TRIP_ROUTE_LAYER_ID)).toBe(false))
    })

    it('showTrip 比地圖點與旅程先到:資料回來、那一段出現時清單仍捲到那一趟的段落', async () => {
        mockViewport('desktop')
        let release
        const gate = new Promise((resolve) => { release = resolve })
        server.use(
            http.get('*/travel-pins', async () => { await gate; return HttpResponse.json({data: pinsForRequest()}) }),
            http.get('*/travel-trips', async () => { await gate; return HttpResponse.json({data: [TOKYO, KYOTO]}) }),
        )
        const original = Element.prototype.getBoundingClientRect
        Element.prototype.getBoundingClientRect = function rect() {
            if (this.dataset?.testid === 'pin-list') return {top: 100, bottom: 600}
            if (this.dataset?.section === 'trip-11') return {top: 900, bottom: 1000}
            return {top: 0, bottom: 0}
        }
        try {
            renderPage()
            act(() => showTrip(11))
            expect(list().querySelector('section[data-section="trip-11"]')).toBeNull()
            expect(Element.prototype.scrollBy).not.toHaveBeenCalled()

            release()

            await within(list()).findByText('Pin 4')
            await waitFor(() => expect(Element.prototype.scrollBy).toHaveBeenLastCalledWith({top: 800, behavior: 'smooth'}))
            expect(Element.prototype.scrollBy.mock.contexts).toContain(screen.getByTestId('pin-list'))
        } finally {
            Element.prototype.getBoundingClientRect = original
        }
    })
})

describe('旅程的顯示區(接口;決策 24vsz-1 第 13、14、19、21 點)', () => {
    it('每一趟的段落裡有掛載點,沒有內容時是空的;放一個測試用的內容進去,清單段落與選了那一趟時地圖旁的卡片都看得到', async () => {
        mockViewport('desktop')
        renderPage()
        await within(list()).findByText('Pin 1')

        const kyotoPanel = screen.getByTestId('trip-panel-list-10')
        expect(screen.getByTestId('trip-panel-list-11')).toBeInTheDocument()
        expect(kyotoPanel).toBeEmptyDOMElement()
        expect(kyotoPanel).toHaveClass('empty:hidden')

        let unregister
        act(() => {
            unregister = registerTripPanelSection('test', ({trip, where}) => <p>測試內容 {trip.name} {where}</p>)
        })
        expect(within(kyotoPanel).getByText('測試內容 京都 list')).toBeInTheDocument()

        fireEvent.click(screen.getByTestId('trip-title-10'))
        const card = await screen.findByTestId('selected-trip-card')
        expect(within(card).getByText('測試內容 京都 map')).toBeInTheDocument()

        act(() => unregister())
        expect(kyotoPanel).toBeEmptyDOMElement()
    })
})

describe('選了一趟旅程時的卡片可以收合,線留著(決策 26vsz-1 第 5~7 點)', () => {
    let unregister
    beforeEach(() => {
        unregister = registerTripPanelSection('test', ({trip}) => <p>顯示區 {trip.name}</p>)
    })
    afterEach(() => act(() => unregister()))

    const card = () => screen.getByTestId('selected-trip-card')
    const toggleButton = () => card().querySelector('button[aria-expanded]')
    const closeButton = () => within(card()).getByRole('button', {name: zh['travel_pins.list.close_route']})
    const routeDrawn = () => fakeMap.layers.has(TRIP_ROUTE_LAYER_ID)

    it('收合後只剩旅程名、起訖、箭頭與叉叉,顯示區不在畫面上、線與目前的旅程不變;再展開顯示區回來', async () => {
        mockViewport('desktop')
        renderPage()
        await within(list()).findByText('Pin 1')
        fireEvent.click(screen.getByTestId('trip-title-10'))
        await screen.findByTestId('selected-trip-card')
        await waitFor(() => expect(routeDrawn()).toBe(true))

        fireEvent.click(within(card()).getByRole('button', {name: zh['travel_pins.list.trip_card_collapse']}))
        expect(toggleButton()).toHaveAttribute('aria-expanded', 'false')
        expect(within(card()).getByText('京都')).toBeVisible()
        expect(within(card()).getByText(/2027/)).toBeVisible()
        expect(within(card()).getByText('顯示區 京都')).not.toBeVisible()
        expect(within(card()).getAllByRole('button')).toEqual([toggleButton(), closeButton()])
        expect(useListStore.getState().shownTripId).toBe(10)
        expect(routeDrawn()).toBe(true)

        fireEvent.click(within(card()).getByRole('button', {name: zh['travel_pins.list.trip_card_expand']}))
        expect(toggleButton()).toHaveAttribute('aria-expanded', 'true')
        expect(within(card()).getByText('顯示區 京都')).toBeVisible()
        expect(useListStore.getState().shownTripId).toBe(10)
        expect(routeDrawn()).toBe(true)
    })

    it('手機寬一選旅程卡片是收著的', async () => {
        mockViewport('mobile')
        useListStore.setState({view: 'list'})
        renderPage()
        await within(list()).findByText('Pin 1')
        fireEvent.click(screen.getByTestId('trip-title-10'))

        await screen.findByTestId('selected-trip-card')
        expect(toggleButton()).toHaveAttribute('aria-expanded', 'false')
        expect(within(card()).getByText('顯示區 京都')).not.toBeVisible()
    })

    it('電腦寬一選旅程卡片是開著的,按箭頭收成一條', async () => {
        mockViewport('desktop')
        renderPage()
        await within(list()).findByText('Pin 1')
        fireEvent.click(screen.getByTestId('trip-title-10'))

        await screen.findByTestId('selected-trip-card')
        expect(toggleButton()).toHaveAttribute('aria-expanded', 'true')
        expect(within(card()).getByText('顯示區 京都')).toBeVisible()
        fireEvent.click(toggleButton())
        expect(toggleButton()).toHaveAttribute('aria-expanded', 'false')
    })

    it('電腦寬收合後改選另一趟,仍是收著的', async () => {
        mockViewport('desktop')
        renderPage()
        await within(list()).findByText('Pin 1')
        fireEvent.click(screen.getByTestId('trip-title-10'))
        await screen.findByTestId('selected-trip-card')
        fireEvent.click(toggleButton())

        fireEvent.click(screen.getByTestId('trip-title-11'))
        await waitFor(() => expect(within(card()).getByText('東京')).toBeVisible())
        expect(toggleButton()).toHaveAttribute('aria-expanded', 'false')
        expect(within(card()).getByText('顯示區 東京')).not.toBeVisible()
    })

    it('手機寬展開後改選另一趟,仍是展開的', async () => {
        mockViewport('mobile')
        renderPage()
        act(() => showTrip(10))
        await screen.findByTestId('selected-trip-card')
        fireEvent.click(toggleButton())
        expect(toggleButton()).toHaveAttribute('aria-expanded', 'true')

        act(() => showTrip(11))
        await waitFor(() => expect(within(card()).getByText('東京')).toBeVisible())
        expect(toggleButton()).toHaveAttribute('aria-expanded', 'true')
        expect(within(card()).getByText('顯示區 東京')).toBeVisible()
    })

    it('收著的時候用「關閉路線」找得到叉叉,按下去目前的旅程變成沒有、卡片與線一起消失;畫面上沒有「收起路線」', async () => {
        mockViewport('mobile')
        renderPage()
        act(() => showTrip(10))
        await screen.findByTestId('selected-trip-card')
        await waitFor(() => expect(routeDrawn()).toBe(true))
        expect(toggleButton()).toHaveAttribute('aria-expanded', 'false')
        expect(screen.queryByText('收起路線')).toBeNull()
        expect(document.body.textContent).not.toContain('收起路線')

        fireEvent.click(screen.getByRole('button', {name: '關閉路線'}))
        expect(useListStore.getState().shownTripId).toBeNull()
        expect(screen.queryByTestId('selected-trip-card')).toBeNull()
        await waitFor(() => expect(routeDrawn()).toBe(false))
    })

    it('展開時也有叉叉;兩顆鈕都是只有圖示、有名字,而且有手機 App 手感', async () => {
        mockViewport('desktop')
        renderPage()
        act(() => showTrip(10))
        await screen.findByTestId('selected-trip-card')
        expect(toggleButton()).toHaveAttribute('aria-expanded', 'true')
        expect(closeButton().textContent.trim()).toBe('')
        expect(toggleButton().textContent.trim()).toBe('')
        expect(clickablesMissingAppFeel(card())).toEqual([])

        fireEvent.click(closeButton())
        expect(useListStore.getState().shownTripId).toBeNull()
        expect(screen.queryByTestId('selected-trip-card')).toBeNull()
    })

    it('英文介面:兩顆鈕有英文名字,看不到未翻譯的鍵名', async () => {
        mockViewport('mobile')
        renderPage({locale: 'en'})
        act(() => showTrip(10))
        await screen.findByTestId('selected-trip-card')
        expect(within(card()).getByRole('button', {name: en['travel_pins.list.close_route']})).toBeInTheDocument()
        expect(within(card()).getByRole('button', {name: en['travel_pins.list.trip_card_expand']})).toBeInTheDocument()
        expect(document.body.textContent).not.toMatch(/travel_pins\./)
    })
})

describe('訪客與管理者看到的清單與路線(決策 24vsz-1 第 18、22 點)', () => {
    it('未登入(後端只回公開的點):清單與路線都沒有私人的點;登入(後端回全部):兩者都有', async () => {
        mockViewport('desktop')
        pinsForRequest = () => [...PINS].reverse().filter((p) => p.visibility === 'public')
        const guest = renderPage()
        await within(list()).findByText('Pin 1')
        expect(within(list()).queryByText('Pin 3')).toBeNull()

        fireEvent.click(screen.getByTestId('trip-title-10'))
        await waitFor(() => expect(fakeMap.layers.has(TRIP_ROUTE_LAYER_ID)).toBe(true))
        expect(fakeMap.sources.get(TRIP_ROUTE_SOURCE_ID).geometry.coordinates).toEqual([coordsOf(1), coordsOf(2)])
        guest.unmount()

        fakeMap = makeFakeMap()
        useListStore.getState().reset()
        pinsForRequest = () => [...PINS].reverse()
        useAuthStore.setState({isLoggedIn: true})
        renderPage()
        await within(list()).findByText('Pin 3')
        fireEvent.click(screen.getByTestId('trip-title-10'))
        await waitFor(() => expect(fakeMap.layers.has(TRIP_ROUTE_LAYER_ID)).toBe(true))
        expect(fakeMap.sources.get(TRIP_ROUTE_SOURCE_ID).geometry.coordinates).toEqual([coordsOf(1), coordsOf(2), coordsOf(3)])
    })
})

describe('同一天之內的拖曳排序(決策 24vsz-1 第 22 點)', () => {
    const dragOnto = (handle, target) => {
        document.elementFromPoint = () => target
        fireEvent.pointerDown(handle)
        fireEvent.pointerMove(window)
        fireEvent.pointerUp(window)
    }

    it('把同一天的第二則拖到第一則之前,送出那一天的新順序,清單跟著換', async () => {
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        renderPage()
        const first = await findItem(1)
        const second = await findItem(2)

        dragOnto(within(second).getByRole('button', {name: /拖曳/}), first)

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0]).toEqual({method: 'PUT', url: 'day-order', body: {visited_at: '2027-04-01', pin_ids: [2, 1]}})
        await waitFor(() => {
            const order = [...list().querySelectorAll('section[data-section="trip-10"] [data-pin-id]')].map((li) => li.dataset.pinId)
            expect(order).toEqual(['2', '1', '3'])
        })
    })

    it('拖到另一天的位置:順序不變、沒有送出', async () => {
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        renderPage()
        const second = await findItem(2)
        const otherDay = await findItem(3)

        dragOnto(within(second).getByRole('button', {name: /拖曳/}), otherDay)

        await new Promise((resolve) => setTimeout(resolve, 50))
        expect(writes).toEqual([])
        const order = [...list().querySelectorAll('section[data-section="trip-10"] [data-pin-id]')].map((li) => li.dataset.pinId)
        expect(order).toEqual(['1', '2', '3'])
    })

    it('拖到同一天但在別一段的那一則上:彈回,不送順序也不送地圖點修改、清單不變;同一段裡照樣排,各段看得到的先後與送出的一致', async () => {
        // 4/1 分在三段:京都段 1、2,東京段 8,「2027 年」段 7
        const extra = [apiPin(7, {visited_at: '2027-04-01'}), apiPin(8, {...inTokyo, visited_at: '2027-04-01'})]
        pinsForRequest = () => [...PINS, ...extra].reverse()
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        renderPage()
        const second = await findItem(2)
        const loner = await findItem(7)
        const tokyo = await findItem(8)
        expect(new Set([second.dataset.section, loner.dataset.section, tokyo.dataset.section]).size).toBe(3)
        const dayOrderOnScreen = () => [...list().querySelectorAll('[data-day="2027-04-01"]')].map((li) => Number(li.dataset.pinId))
        const before = dayOrderOnScreen()
        const handle = within(second).getByRole('button', {name: /拖曳/})

        dragOnto(handle, loner)
        dragOnto(handle, tokyo)
        await new Promise((resolve) => setTimeout(resolve, 50))
        expect(writes).toEqual([])
        expect(dayOrderOnScreen()).toEqual(before)
        expect(loner.dataset.section).toBe('year-2027')
        expect(tokyo.dataset.section).toBe('trip-11')

        dragOnto(handle, await findItem(1))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0]).toEqual({method: 'PUT', url: 'day-order', body: {visited_at: '2027-04-01', pin_ids: [2, 1, 7, 8]}})
        const kyotoOnScreen = () => [...list().querySelectorAll('section[data-section="trip-10"] [data-day="2027-04-01"]')].map((li) => Number(li.dataset.pinId))
        await waitFor(() => expect(kyotoOnScreen()).toEqual([2, 1]))
        // 重新載入(後端記得順序)仍是同一個先後
        const reloaded = renderPage()
        await waitFor(() => {
            const order = [...reloaded.container.querySelectorAll('section[data-section="trip-10"] [data-day="2027-04-01"]')]
                .map((li) => Number(li.dataset.pinId))
            expect(order).toEqual([2, 1])
        })
    })

    it('上一次的順序還在存:把手停用、再拖或按方向鍵都不送;那一次失敗換回原樣後才能再排,較新的排序不會被舊的失敗蓋掉', async () => {
        // 京都段 4/1 有 1、2、7
        pinsForRequest = () => [...PINS, apiPin(7, {...inKyoto, visited_at: '2027-04-01'})].reverse()
        let release
        const gate = new Promise((resolve) => { release = resolve })
        let calls = 0
        server.use(http.put('*/travel-pins/day-order', async ({request}) => {
            const body = await request.json()
            writes.push({method: 'PUT', url: 'day-order', body})
            calls += 1
            if (calls === 1) {
                await gate
                return HttpResponse.json({message: 'boom'}, {status: 500})
            }
            body.pin_ids.forEach((id, i) => edited.set(id, {...edited.get(id), day_order: i + 1}))
            return HttpResponse.json({data: body.pin_ids.map(serverPin)})
        }))
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        renderPage()
        const kyotoDay = () => [...list().querySelectorAll('section[data-section="trip-10"] [data-day="2027-04-01"]')].map((li) => Number(li.dataset.pinId))
        const handleOf = async (id) => within(await findItem(id)).getByRole('button', {name: /拖曳/})
        await findItem(7)

        dragOnto(await handleOf(2), await findItem(1))
        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0].body.pin_ids).toEqual([2, 1, 7])
        await waitFor(() => expect(kyotoDay()).toEqual([2, 1, 7]))
        await waitFor(async () => expect(await handleOf(7)).toBeDisabled())

        fireEvent.keyDown(await handleOf(7), {key: 'ArrowUp'})
        dragOnto(await handleOf(7), await findItem(2))
        await new Promise((resolve) => setTimeout(resolve, 50))
        expect(writes).toHaveLength(1)

        release()
        await waitFor(() => expect(kyotoDay()).toEqual([1, 2, 7]))
        await waitFor(async () => expect(await handleOf(7)).not.toBeDisabled())

        fireEvent.keyDown(await handleOf(7), {key: 'ArrowUp'})
        await waitFor(() => expect(writes).toHaveLength(2))
        expect(writes[1].body.pin_ids).toEqual([1, 7, 2])
        await waitFor(() => expect(kyotoDay()).toEqual([1, 7, 2]))
    })

    it('順序還在存時用選取模式刪掉一則、把另一則設成公開:那一次排序失敗只換回順序,刪掉的不回來、公開的不變回去', async () => {
        // 京都段 4/1 有 1、2、7;3 是只有自己看的
        pinsForRequest = () => [...PINS, apiPin(7, {...inKyoto, visited_at: '2027-04-01'})].reverse()
        let release
        const gate = new Promise((resolve) => { release = resolve })
        server.use(http.put('*/travel-pins/day-order', async ({request}) => {
            writes.push({method: 'PUT', url: 'day-order', body: await request.json()})
            await gate
            return HttpResponse.json({message: 'boom'}, {status: 500})
        }))
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        renderPage()
        const kyotoDay = () => [...list().querySelectorAll('section[data-section="trip-10"] [data-day="2027-04-01"]')].map((li) => Number(li.dataset.pinId))
        const tick = (id) => fireEvent.click(within(list()).getByRole('checkbox', {name: zh['travel_pins.list.select_pin'].replace('{title}', `Pin ${id}`)}))
        await findItem(7)

        dragOnto(within(await findItem(2)).getByRole('button', {name: /拖曳/}), await findItem(1))
        await waitFor(() => expect(kyotoDay()).toEqual([2, 1, 7]))

        fireEvent.click(within(list()).getByRole('button', {name: zh['travel_pins.list.select']}))
        tick(3)
        fireEvent.click(screen.getByRole('button', {name: zh['travel_pins.list.action_make_public']}))
        await waitFor(() => expect(within(list()).queryByTestId('pin-list-lock')).toBeNull())
        fireEvent.click(screen.getByRole('button', {name: zh['travel_pins.list.clear_selection']}))
        tick(7)
        fireEvent.click(screen.getByRole('button', {name: zh['travel_pins.list.action_delete']}))
        const confirm = await screen.findByRole('dialog')
        fireEvent.click(within(confirm).getByRole('button', {name: zh['travel_pins.list.delete_confirm'].replace('{count}', '1')}))
        await waitFor(() => expect(kyotoDay()).toEqual([2, 1]))
        expect(writes.map((w) => w.method)).toEqual(['PUT', 'PUT', 'DELETE'])

        release()
        await waitFor(() => expect(kyotoDay()).toEqual([1, 2]))
        expect(within(list()).queryByText('Pin 7')).toBeNull()
        expect(within(list()).queryByTestId('pin-list-lock')).toBeNull()
    })

    it('選取模式的修改還沒回來時離開選取、排好同一天的順序:那個修改晚到也不把順序換回去,改的那一格照樣換上', async () => {
        let release
        const gate = new Promise((resolve) => { release = resolve })
        server.use(
            http.put('*/travel-pins/day-order', async ({request}) => {
                const body = await request.json()
                writes.push({method: 'PUT', url: 'day-order', body})
                body.pin_ids.forEach((id, i) => edited.set(id, {...edited.get(id), day_order: i + 1}))
                return HttpResponse.json({data: body.pin_ids.map(serverPin)})
            }),
            http.put('*/travel-pins/:id', async ({request, params}) => {
                const id = Number(params.id)
                const body = await request.json()
                writes.push({method: 'PUT', id, body})
                edited.set(id, {...edited.get(id), ...body})
                const response = serverPin(id)
                await gate
                return HttpResponse.json({data: response})
            }),
        )
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        renderPage()
        const kyotoDay = () => [...list().querySelectorAll('section[data-section="trip-10"] [data-day="2027-04-01"]')].map((li) => Number(li.dataset.pinId))
        const tick = (id) => fireEvent.click(within(list()).getByRole('checkbox', {name: zh['travel_pins.list.select_pin'].replace('{title}', `Pin ${id}`)}))
        await findItem(3)

        fireEvent.click(within(list()).getByRole('button', {name: zh['travel_pins.list.select']}))
        tick(2)
        tick(3)
        fireEvent.click(screen.getByRole('button', {name: zh['travel_pins.list.action_make_public']}))
        await waitFor(() => expect(writes).toHaveLength(2))
        fireEvent.click(within(list()).getByRole('button', {name: zh['travel_pins.list.select_done']}))

        dragOnto(within(await findItem(2)).getByRole('button', {name: /拖曳/}), await findItem(1))
        await waitFor(() => expect(writes).toHaveLength(3))
        expect(writes[2].body.pin_ids).toEqual([2, 1])
        await waitFor(() => expect(kyotoDay()).toEqual([2, 1]))

        release()
        await waitFor(() => expect(within(list()).queryByTestId('pin-list-lock')).toBeNull())
        expect(kyotoDay()).toEqual([2, 1])
    })

    it('方向鍵只在同一段同一天裡移一格,送出那一天全部的點,清單看得到的先後與送出的一致', async () => {
        // 京都段 4/1 有 1、2,年份段 4/1 有 7:按 2 的上鍵只和 1 換,7 留在原位
        const extra = apiPin(7, {visited_at: '2027-04-01'})
        pinsForRequest = () => [...PINS, extra].reverse()
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        renderPage()
        await findItem(7)

        fireEvent.keyDown(within(await findItem(2)).getByRole('button', {name: /拖曳/}), {key: 'ArrowUp'})

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0].body).toEqual({visited_at: '2027-04-01', pin_ids: [2, 1, 7]})
        await waitFor(() => {
            const order = [...list().querySelectorAll('[data-day="2027-04-01"]')].map((li) => Number(li.dataset.pinId))
            expect(order).toEqual([2, 1, 7])
        })
        // 年份段那一天只有 7 一則:沒有把手
        expect(within(await findItem(7)).queryByRole('button', {name: /拖曳/})).toBeNull()
    })

    it('把手也收方向鍵;未登入沒有把手', async () => {
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        const admin = renderPage()
        const first = await findItem(1)

        fireEvent.keyDown(within(first).getByRole('button', {name: /拖曳/}), {key: 'ArrowDown'})
        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0].body).toEqual({visited_at: '2027-04-01', pin_ids: [2, 1]})
        admin.unmount()

        useAuthStore.setState({isLoggedIn: false})
        renderPage()
        expect(within(await findItem(1)).queryByRole('button', {name: /拖曳/})).toBeNull()
    })
})

describe('選取模式(決策 24vsz-1 第 16、21 點)', () => {
    const enterSelectMode = async () => {
        await within(list()).findByText('Pin 1')
        fireEvent.click(within(list()).getByRole('button', {name: zh['travel_pins.list.select']}))
    }
    const tick = (id) => fireEvent.click(within(list()).getByRole('checkbox', {name: zh['travel_pins.list.select_pin'].replace('{title}', `Pin ${id}`)}))

    it('勾兩則後選「歸進」某一趟:兩個點都只帶那一趟送出修改', async () => {
        mockViewport('mobile')
        useAuthStore.setState({isLoggedIn: true})
        renderPage()
        fireEvent.click(screen.getByRole('tab', {name: zh['travel_pins.list.view_list']}))
        await enterSelectMode()

        tick(5)
        tick(6)
        fireEvent.click(screen.getByRole('button', {name: zh['travel_pins.list.action_assign_trip']}))
        const sheet = await screen.findByTestId('batch-trip-sheet')
        fireEvent.click(within(sheet).getByRole('button', {name: /京都/}))

        await waitFor(() => expect(writes).toHaveLength(2))
        expect(writes).toEqual(expect.arrayContaining([
            {method: 'PUT', id: 5, body: {travel_trip_id: 10}},
            {method: 'PUT', id: 6, body: {travel_trip_id: 10}},
        ]))
    })

    it('一次切成公開或只有自己看,只送可見性', async () => {
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        renderPage()
        await enterSelectMode()

        tick(1)
        tick(3)
        fireEvent.click(screen.getByRole('button', {name: zh['travel_pins.list.action_make_public']}))

        await waitFor(() => expect(writes).toHaveLength(2))
        expect(writes).toEqual(expect.arrayContaining([
            {method: 'PUT', id: 1, body: {visibility: 'public'}},
            {method: 'PUT', id: 3, body: {visibility: 'public'}},
        ]))
    })

    it('勾兩則按刪除:先出現寫明「2」的確認,確認後送出兩個刪除', async () => {
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        renderPage()
        await enterSelectMode()

        tick(5)
        tick(6)
        fireEvent.click(screen.getByRole('button', {name: zh['travel_pins.list.action_delete']}))

        const confirm = await screen.findByRole('dialog')
        expect(confirm).toHaveTextContent(zh['travel_pins.list.delete_body'].replace('{count}', '2'))
        expect(writes).toEqual([])

        fireEvent.click(within(confirm).getByRole('button', {name: zh['travel_pins.list.delete_confirm'].replace('{count}', '2')}))

        await waitFor(() => expect(writes).toHaveLength(2))
        expect(writes).toEqual(expect.arrayContaining([{method: 'DELETE', id: 5}, {method: 'DELETE', id: 6}]))
    })

    it('沒勾任何一則時動作按不了;未登入沒有選取入口', async () => {
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        const admin = renderPage()
        await enterSelectMode()
        expect(screen.getByRole('button', {name: zh['travel_pins.list.action_delete']})).toBeDisabled()
        admin.unmount()

        useAuthStore.setState({isLoggedIn: false})
        useListStore.getState().reset()
        renderPage()
        await within(list()).findByText('Pin 1')
        expect(within(list()).queryByRole('button', {name: zh['travel_pins.list.select']})).toBeNull()
        expect(within(list()).queryByRole('checkbox')).toBeNull()
    })
})

describe('手感與翻譯', () => {
    it('清單、選取模式裡每一個可點的東西都有按下、滑鼠移上、Tab 焦點與 44px 點擊區', async () => {
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        renderPage()
        await within(list()).findByText('Pin 1')
        fireEvent.click(within(list()).getByRole('button', {name: zh['travel_pins.list.select']}))
        fireEvent.click(screen.getByTestId('trip-title-10'))

        expect(clickablesMissingAppFeel(list())).toEqual([])
        expect(clickablesMissingAppFeel(await screen.findByTestId('selected-trip-card'))).toEqual([])

        mockViewport('mobile')
    })

    it('手機寬的「地圖 / 清單」切換也有 App 手感', () => {
        mockViewport('mobile')
        renderPage()
        expect(clickablesMissingAppFeel(screen.getByRole('tablist'))).toEqual([])
    })

    it('這張票新增的字串鍵兩份翻譯檔都有;英文介面看不到未翻譯的鍵名', async () => {
        const dir = path.resolve(__dirname, '..')
        const sources = ['components/List/PinList.jsx', 'components/List/PinListItem.jsx', 'components/List/SelectionBar.jsx',
            'components/List/BatchTripSheet.jsx', 'components/ViewToggle.jsx', 'components/SelectedTripCard.jsx', '../../APIs/travel-pins.js']
            .map((file) => fs.readFileSync(path.join(dir, file), 'utf8')).join('\n')
        const keys = [...new Set(sources.match(/travel_pins\.list\.[a-z_]+/g))]
        expect(keys.length).toBeGreaterThan(20)
        keys.forEach((key) => {
            expect(en).toHaveProperty([key])
            expect(zh).toHaveProperty([key])
        })

        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        renderPage({locale: 'en'})
        await within(list()).findByText('Pin 1')
        fireEvent.click(within(list()).getByRole('button', {name: en['travel_pins.list.select']}))
        fireEvent.click(screen.getByTestId('trip-title-10'))
        await screen.findByTestId('selected-trip-card')

        expect(document.body.textContent).not.toMatch(/travel_pins\./)
        expect(within(list()).getByText('6 pins')).toBeInTheDocument()
    })
})
