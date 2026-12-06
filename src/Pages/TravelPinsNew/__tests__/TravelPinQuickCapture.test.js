/* eslint-disable import/first */
import React from 'react'
import {act, fireEvent, render, screen, waitFor, within} from '@testing-library/react'
import {BrowserRouter} from 'react-router'
import {IntlProvider} from 'react-intl'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {http, HttpResponse} from 'msw'
import zh from '../../../locales/zh-TW.json'
import en from '../../../locales/en.json'
import {server} from '../../../mocks/server'
import {mockViewport, resetViewport} from '../../../testUtils/mockViewport'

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
import {useAuthStore} from '../../../stores'

// 現場記一筆(決策 24vsz-1 第 2~4、6、7 點,票 39vsz)

const MAP_CENTER = {lng: 135.70, lat: 35.00}
const PHONE_SPOT = {latitude: 34.9949, longitude: 135.7850}

const NEW_KEYS = [
    'travel_pins.form.more',
    'travel_pins.form.title_optional_hint',
    'travel_pins.form.title_near_place',
    'travel_pins.form.location_fallback_hint',
    'travel_pins.form.locating',
    'travel_pins.form.save_failed',
    'travel_pins.form.retry_button',
    'travel_pins.form.saving',
]

const apiPin = (id, extra = {}) => ({
    id, title: `Pin ${id}`, note: 'nice', visited_at: '2026-12-06', latitude: '34.98', longitude: '135.75',
    photo_url: null, visibility: 'private', recorded_at: null,
    created_at: '2026-12-06T00:00:00Z', updated_at: '2026-12-06T00:00:00Z', ...extra,
})

let writes
let failNextWrites
let geocodeRequests

// 地圖點清單畫上地圖、點地圖空白處開表單,都是 SymbolsManager 對地圖實例做的事;這裡給它一個記下事件的假地圖。
const makeFakeMap = () => {
    const handlers = {}
    const canvas = document.createElement('canvas')
    document.body.appendChild(canvas)
    return {
        handlers,
        canvas,
        flyTo: vi.fn(),
        getCenter: () => MAP_CENTER,
        getZoom: () => 10,
        getCanvas: () => canvas,
        isStyleLoaded: () => true,
        // map.on('click', fn) 是整張地圖的點擊;map.on('click', '<圖層>', fn) 是點到某一層,分開記
        on: (event, layerOrFn, fn) => {
            const key = typeof layerOrFn === 'function' ? event : `${event}:${layerOrFn}`;
            (handlers[key] ||= []).push(typeof layerOrFn === 'function' ? layerOrFn : fn)
        },
        off: () => {},
        getSource: () => null,
        addSource: () => {},
        getLayer: () => null,
        addLayer: () => {},
        hasImage: () => false,
        addImage: () => {},
        setLayoutProperty: () => {},
        setFilter: () => {},
        queryRenderedFeatures: () => [],
        project: () => ({x: 0, y: 0}),
        getBounds: () => ({contains: () => true}),
        removeLayer: () => {},
        removeSource: () => {},
    }
}

let fakeMap

const setGeolocation = (impl) => {
    Object.defineProperty(navigator, 'geolocation', {value: impl, configurable: true})
}
const geolocationThatFinds = (coords, delay = 10) => ({
    getCurrentPosition: vi.fn((ok) => setTimeout(() => ok({coords}), delay)),
})
const geolocationThatFails = (code = 1) => ({
    getCurrentPosition: vi.fn((_ok, fail) => setTimeout(() => fail({code, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3}), 10)),
})

const renderPage = ({locale = 'zh-TW'} = {}) => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    return render(
        <QueryClientProvider client={queryClient}>
            <IntlProvider locale={locale} messages={locale === 'en' ? en : zh}>
                <BrowserRouter>
                    <TravelPinsNew/>
                </BrowserRouter>
            </IntlProvider>
        </QueryClientProvider>
    )
}

const pawButton = (messages = zh) => screen.getByRole('button', {name: messages['travel_pins.place_pin_here']})
const formSheet = () => screen.findByTestId('pin-sheet')
const noteBox = (sheet, messages = zh) => within(sheet).getByRole('textbox', {name: messages['travel_pins.form.travel_notes_label']})
const saveButton = (sheet, messages = zh) => within(sheet).getByRole('button', {name: messages['travel_pins.form.save_button']})
const draft = () => useModalStore.getState().modalData?.draft

beforeEach(() => {
    writes = []
    failNextWrites = 0
    geocodeRequests = []
    window.history.replaceState(null, '', '/travel-pins-new')
    server.use(
        http.get('*/travel-pins', () => HttpResponse.json({data: []})),
        http.post('*/travel-pins', async ({request}) => {
            const body = await request.json()
            writes.push({method: 'POST', body})
            if (failNextWrites > 0) {
                failNextWrites -= 1
                return HttpResponse.json({message: 'Server Error'}, {status: 500})
            }
            return HttpResponse.json({data: apiPin(9, {title: body.title, note: body.note, recorded_at: body.recorded_at ?? null})}, {status: 201})
        }),
        http.get('https://api.mapbox.com/geocoding/*', ({request}) => {
            geocodeRequests.push(request.url)
            return HttpResponse.json({features: [{id: 'poi.1', text: '清水寺', place_name: '清水寺, 京都'}]})
        }),
    )
    useAuthStore.setState({isLoggedIn: true})
    useModalStore.setState({activeModal: null, modalData: null})
    fakeMap = makeFakeMap()
    useMapStore.setState({mapInstance: fakeMap, isMapReady: true})
    setGeolocation(geolocationThatFinds(PHONE_SPOT))
    mockViewport('mobile')
})

afterEach(() => {
    act(() => useModalStore.getState().closeModal())
    useMapStore.setState({mapInstance: null, isMapReady: false})
    fakeMap.canvas.remove()
    resetViewport()
})

describe('手機寬按貓掌鈕:以手機定位開新增表單(決策 24vsz-1 第 2 點)', () => {
    it('定位成功:表單帶的座標是定位回來的那一組,不是地圖中心;地圖飛過去', async () => {
        renderPage()
        fireEvent.click(pawButton())

        await formSheet()
        expect(navigator.geolocation.getCurrentPosition).toHaveBeenCalledTimes(1)
        expect(draft().coordinates).toEqual([PHONE_SPOT.longitude, PHONE_SPOT.latitude])
        expect(screen.queryByText(zh['travel_pins.form.location_fallback_hint'])).toBeNull()
        expect(fakeMap.flyTo).toHaveBeenCalledWith(expect.objectContaining({center: [PHONE_SPOT.longitude, PHONE_SPOT.latitude]}))
    })

    it('定位被拒絕:退回地圖畫面中心,表單上看得到「位置可能要調」那一行', async () => {
        setGeolocation(geolocationThatFails(1))
        renderPage()
        fireEvent.click(pawButton())

        const sheet = await formSheet()
        expect(draft().coordinates).toEqual([MAP_CENTER.lng, MAP_CENTER.lat])
        expect(within(sheet).getByText(zh['travel_pins.form.location_fallback_hint'])).toBeInTheDocument()
    })

    it('裝置不支援定位:同樣退回地圖中心並提示', async () => {
        setGeolocation(undefined)
        renderPage()
        fireEvent.click(pawButton())

        const sheet = await formSheet()
        expect(draft().coordinates).toEqual([MAP_CENTER.lng, MAP_CENTER.lat])
        expect(within(sheet).getByText(zh['travel_pins.form.location_fallback_hint'])).toBeInTheDocument()
    })

    it('定位中貓掌鈕顯示正在定位、不能連按', async () => {
        setGeolocation(geolocationThatFinds(PHONE_SPOT, 200))
        renderPage()
        fireEvent.click(pawButton())

        const busy = screen.getByRole('button', {name: zh['travel_pins.form.locating']})
        expect(busy).toBeDisabled()
        fireEvent.click(busy)
        await formSheet()
        expect(navigator.geolocation.getCurrentPosition).toHaveBeenCalledTimes(1)
    })

    it('儲存時帶「記下來的時間」= 按下貓掌的那一刻,不是按儲存的那一刻', async () => {
        renderPage()
        const before = Date.now()
        fireEvent.click(pawButton())
        const pressedBy = Date.now()

        const sheet = await formSheet()
        await new Promise((r) => setTimeout(r, 30))
        fireEvent.change(noteBox(sheet), {target: {value: '夕陽'}})
        fireEvent.click(saveButton(sheet))

        await waitFor(() => expect(writes).toHaveLength(1))
        const recorded = Date.parse(writes[0].body.recorded_at)
        expect(recorded).toBeGreaterThanOrEqual(before)
        expect(recorded).toBeLessThanOrEqual(pressedBy)
        expect(writes[0].body).toMatchObject({latitude: PHONE_SPOT.latitude, longitude: PHONE_SPOT.longitude})
    })

    it('定位失敗退回地圖中心的那一筆照樣是現場記的,也帶記下來的時間', async () => {
        setGeolocation(geolocationThatFails(3))
        renderPage()
        fireEvent.click(pawButton())

        const sheet = await formSheet()
        fireEvent.change(noteBox(sheet), {target: {value: '夕陽'}})
        fireEvent.click(saveButton(sheet))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0].body.recorded_at).toEqual(expect.any(String))
    })
})

describe('電腦寬照舊(決策 24vsz-1 第 2 點)', () => {
    beforeEach(() => mockViewport('desktop'))

    it('貓掌鈕以地圖畫面中心開表單、不呼叫定位;儲存時不帶記下來的時間', async () => {
        renderPage()
        fireEvent.click(pawButton())

        const sheet = await formSheet()
        expect(navigator.geolocation.getCurrentPosition).not.toHaveBeenCalled()
        expect(draft().coordinates).toEqual([MAP_CENTER.lng, MAP_CENTER.lat])
        expect(within(sheet).queryByText(zh['travel_pins.form.location_fallback_hint'])).toBeNull()

        fireEvent.change(noteBox(sheet), {target: {value: '補記'}})
        fireEvent.click(saveButton(sheet))
        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0].body).not.toHaveProperty('recorded_at')
    })
})

describe('點地圖空白處新增(兩種寬度都照舊)', () => {
    it('以點到的位置開表單;儲存時不帶記下來的時間', async () => {
        renderPage()
        await waitFor(() => expect(fakeMap.handlers.click?.length).toBeGreaterThan(0))

        act(() => fakeMap.handlers.click.forEach((fn) => fn({point: {x: 1, y: 1}, lngLat: {lng: 139.7, lat: 35.68}})))

        const sheet = await formSheet()
        expect(draft().coordinates).toEqual([139.7, 35.68])
        expect(navigator.geolocation.getCurrentPosition).not.toHaveBeenCalled()

        fireEvent.change(noteBox(sheet), {target: {value: '東京'}})
        fireEvent.click(saveButton(sheet))
        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0].body).not.toHaveProperty('recorded_at')
    })
})

describe('新增表單第一屏只有加照片、寫一句、儲存與取消(決策 24vsz-1 第 3 點)', () => {
    const moreToggle = (sheet) => within(sheet).getByRole('button', {name: zh['travel_pins.form.more']})

    it('標題、日期、可見性收在預設收合的「更多」裡,點了才展開', async () => {
        renderPage()
        act(() => useModalStore.getState().openModal('form', {draft: {coordinates: [121.5, 25.0]}}))
        const sheet = await formSheet()

        expect(within(sheet).getByTestId('photo-file-input')).toBeInTheDocument()
        expect(noteBox(sheet)).toBeVisible()
        expect(saveButton(sheet)).toBeVisible()
        expect(within(sheet).getByRole('button', {name: zh['travel_pins.form.cancel_button']})).toBeVisible()

        expect(moreToggle(sheet)).toHaveAttribute('aria-expanded', 'false')
        expect(within(sheet).queryByPlaceholderText(zh['travel_pins.form.title_placeholder'])).toBeNull()
        expect(sheet.querySelector('input[type="date"]')).toBeNull()
        expect(within(sheet).queryByRole('radio', {name: zh['travel_pins.visibility.private']})).toBeNull()

        fireEvent.click(moreToggle(sheet))

        expect(moreToggle(sheet)).toHaveAttribute('aria-expanded', 'true')
        expect(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder'])).toBeVisible()
        expect(within(sheet).getByLabelText(zh['travel_pins.form.visit_date_label'], {exact: false})).toHaveAttribute('type', 'date')
        expect(within(sheet).getByRole('radio', {name: zh['travel_pins.visibility.private']})).toBeChecked()
    })

    it('編輯既有的點用同一張表單:標題在「更多」裡', async () => {
        renderPage()
        const pin = {...apiPin(3, {title: '清水寺附近'}), coordinates: [135.785, 34.9949]}
        act(() => useModalStore.getState().openModal('form', {pin}))
        const sheet = await formSheet()

        expect(noteBox(sheet)).toHaveValue('nice')
        expect(within(sheet).queryByPlaceholderText(zh['travel_pins.form.title_placeholder'])).toBeNull()
        fireEvent.click(moreToggle(sheet))
        expect(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder'])).toHaveValue('清水寺附近')
    })

    it('只寫一句就能存(沒有任何欄位擋住儲存)', async () => {
        renderPage()
        act(() => useModalStore.getState().openModal('form', {draft: {coordinates: [121.5, 25.0]}}))
        const sheet = await formSheet()

        fireEvent.change(noteBox(sheet), {target: {value: '只寫一句'}})
        fireEvent.click(saveButton(sheet))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0].body.note).toBe('只寫一句')
    })
})

describe('標題可以不填(決策 24vsz-1 第 4 點)', () => {
    it('沒填標題:以那個位置的地名當標題送出', async () => {
        renderPage()
        act(() => useModalStore.getState().openModal('form', {draft: {coordinates: [135.785, 34.9949]}}))
        const sheet = await formSheet()

        fireEvent.click(saveButton(sheet))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0].body.title).toBe('清水寺附近')
        expect(geocodeRequests).toHaveLength(1)
        expect(geocodeRequests[0]).toContain('135.785,34.9949')
    })

    it('地名查不到:以日期時間當標題,請求照樣送出', async () => {
        server.use(http.get('https://api.mapbox.com/geocoding/*', () => HttpResponse.json({message: 'down'}, {status: 500})))
        renderPage()
        act(() => useModalStore.getState().openModal('form', {draft: {coordinates: [135.785, 34.9949]}}))
        const sheet = await formSheet()

        fireEvent.click(saveButton(sheet))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0].body.title).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/)
    })

    it('查回來沒有任何地名:同樣以日期時間當標題', async () => {
        server.use(http.get('https://api.mapbox.com/geocoding/*', () => HttpResponse.json({features: []})))
        renderPage()
        act(() => useModalStore.getState().openModal('form', {draft: {coordinates: [0, 0]}}))
        const sheet = await formSheet()

        fireEvent.click(saveButton(sheet))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0].body.title).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/)
    })

    it('有填標題就照填的送,不查地名', async () => {
        renderPage()
        act(() => useModalStore.getState().openModal('form', {draft: {coordinates: [135.785, 34.9949]}}))
        const sheet = await formSheet()

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.more']}))
        fireEvent.change(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder']), {target: {value: '  我的標題 '}})
        fireEvent.click(saveButton(sheet))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0].body.title).toBe('我的標題')
        expect(geocodeRequests).toHaveLength(0)
    })
})

describe('儲存失敗要明講(決策 24vsz-1 第 6 點)', () => {
    it('失敗時表單不關、內容還在、顯示沒有送出與「再試一次」;再試成功只多送一個請求並顯示那個點', async () => {
        failNextWrites = 1
        renderPage()
        act(() => useModalStore.getState().openModal('form', {draft: {coordinates: [121.5, 25.0], photo: {url: 'https://example.com/a.jpg', file: null, preview: null, changed: true}}}))
        const sheet = await formSheet()

        fireEvent.change(noteBox(sheet), {target: {value: '訊號很差'}})
        fireEvent.click(saveButton(sheet))

        const alert = await within(sheet).findByRole('alert')
        expect(alert).toHaveTextContent(zh['travel_pins.form.save_failed'])
        expect(writes).toHaveLength(1)
        expect(useModalStore.getState().activeModal).toBe('form')
        expect(noteBox(sheet)).toHaveValue('訊號很差')
        expect(within(sheet).getByRole('img')).toHaveAttribute('src', 'https://example.com/a.jpg')

        fireEvent.click(within(alert).getByRole('button', {name: zh['travel_pins.form.retry_button']}))

        await waitFor(() => expect(useModalStore.getState().activeModal).toBe('display'))
        expect(writes).toHaveLength(2)
        expect(writes[1].body).toMatchObject({note: '訊號很差', photo_url: 'https://example.com/a.jpg'})
        expect(useModalStore.getState().modalData.pinId).toBe(9)
    })

    it('送出中按鈕不能再按,不會送出兩次', async () => {
        server.use(http.post('*/travel-pins', async ({request}) => {
            writes.push({method: 'POST', body: await request.json()})
            await new Promise((r) => setTimeout(r, 100))
            return HttpResponse.json({data: apiPin(9)}, {status: 201})
        }))
        renderPage()
        act(() => useModalStore.getState().openModal('form', {draft: {coordinates: [121.5, 25.0]}}))
        const sheet = await formSheet()

        fireEvent.change(noteBox(sheet), {target: {value: 'x'}})
        fireEvent.click(saveButton(sheet))
        const saving = await within(sheet).findByRole('button', {name: zh['travel_pins.form.saving']})
        expect(saving).toBeDisabled()
        fireEvent.click(saving)

        await waitFor(() => expect(useModalStore.getState().activeModal).toBe('display'))
        expect(writes).toHaveLength(1)
    })
})

describe('翻譯', () => {
    it('這張票新增的每一個字串鍵在中英兩份翻譯檔都有', () => {
        NEW_KEYS.forEach((key) => {
            expect(zh[key], key).toEqual(expect.any(String))
            expect(en[key], key).toEqual(expect.any(String))
        })
    })

    it('英文介面:定位失敗的提示、「更多」與儲存失敗畫面都看不到未翻譯的鍵名', async () => {
        failNextWrites = 1
        setGeolocation(geolocationThatFails(2))
        renderPage({locale: 'en'})
        fireEvent.click(pawButton(en))

        const sheet = await formSheet()
        fireEvent.click(within(sheet).getByRole('button', {name: en['travel_pins.form.more']}))
        fireEvent.change(noteBox(sheet, en), {target: {value: 'x'}})
        fireEvent.click(saveButton(sheet, en))
        await within(sheet).findByRole('alert')

        expect(sheet.textContent).not.toMatch(/travel_pins\./)
        expect(within(sheet).getByText(en['travel_pins.form.location_fallback_hint'])).toBeInTheDocument()
        expect(writes[0].body.title).toBe(en['travel_pins.form.title_near_place'].replace('{place}', '清水寺'))
    })
})
