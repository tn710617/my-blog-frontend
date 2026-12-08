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
import {useListStore} from '../stores/listStore'
import {TRIP_ROUTE_SOURCE_ID} from '../utils/tripRoute'
import {useAuthStore} from '../../../stores'

// 非公開連結(決策 24vsz-1 第 19、22 點):管理者在只有自己看的點與旅程的顯示區產生 / 複製 / 關掉,
// 拿連結的人打開地圖頁只多看到被分享的那一份。地圖在 jsdom 裡起不來,地圖收到的資料由 fakeMap 記下來。

const TOKEN = 'Ab12Cd34Ef56Gh78Ij90Kl12Mn34Op56Qr78St90Uv12Wx34'
const SHARE_URL = `${window.location.origin}/travel-pins-new?share=${TOKEN}`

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
    photos: [],
    voice_notes: [],
    visibility: 'public',
    travel_trip: null,
    created_at: `2027-04-01T00:00:0${id}Z`,
    updated_at: '2027-04-01T00:00:00Z',
    ...fields,
})
const coordsOf = (id) => [Number(`135.7${id}`), Number(`35.0${id}`)]

const KYOTO = {id: 10, name: '京都', started_on: '2027-04-01', ended_on: '2027-04-03'}
const inKyoto = {travel_trip: {id: 10, name: '京都'}}

const makeFakeMap = () => {
    const sources = new Map()
    const layers = new Set()
    const canvas = document.createElement('canvas')
    document.body.appendChild(canvas)
    return {
        sources,
        layers,
        canvas,
        flyTo: vi.fn(),
        fitBounds: vi.fn(),
        resize: vi.fn(),
        getZoom: () => 3,
        getCenter: () => ({lng: 0, lat: 0}),
        project: ({lng, lat}) => ({x: lng, y: lat}),
        getBounds: () => ({contains: () => true}),
        getCanvas: () => canvas,
        isStyleLoaded: () => true,
        hasImage: () => true,
        addImage: vi.fn(),
        on: vi.fn(),
        off: vi.fn(),
        once: vi.fn(),
        getSource: (id) => (sources.has(id) ? {setData: (data) => sources.set(id, data)} : undefined),
        addSource: vi.fn((id, spec) => sources.set(id, spec.data)),
        removeSource: vi.fn((id) => sources.delete(id)),
        getLayer: (id) => (layers.has(id) ? {id} : undefined),
        addLayer: vi.fn((spec) => layers.add(spec.id)),
        removeLayer: vi.fn((id) => layers.delete(id)),
        setLayoutProperty: vi.fn(),
        setPaintProperty: vi.fn(),
        getStyle: () => ({layers: []}),
    }
}

let fakeMap
let requests
let guestPins
let guestTrips
let sharedResponse
let links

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

beforeEach(() => {
    requests = []
    links = new Map()
    guestPins = [apiPin(1)]
    guestTrips = []
    sharedResponse = null
    fakeMap = makeFakeMap()
    window.history.replaceState(null, '', '/travel-pins-new')
    Element.prototype.scrollBy = vi.fn()
    Element.prototype.scrollIntoView = vi.fn()
    server.use(
        http.get('*/travel-pins', () => HttpResponse.json({data: guestPins})),
        http.get('*/travel-trips', () => HttpResponse.json({data: guestTrips})),
        http.get('*/travel-share-links/:token', ({params}) => {
            requests.push({method: 'GET', url: `travel-share-links/${params.token}`})
            return sharedResponse && params.token === TOKEN
                ? HttpResponse.json({data: sharedResponse})
                : HttpResponse.json({message: ''}, {status: 404})
        }),
        ...['travel-pins', 'travel-trips'].flatMap((kind) => [
            http.get(`*/${kind}/:id/share-link`, ({params}) =>
                HttpResponse.json({data: links.get(`${kind}/${params.id}`) ?? null})),
            http.post(`*/${kind}/:id/share-link`, ({params}) => {
                requests.push({method: 'POST', url: `${kind}/${params.id}/share-link`})
                const link = {token: TOKEN, created_at: '2027-04-05T00:00:00.000000Z'}
                links.set(`${kind}/${params.id}`, link)
                return HttpResponse.json({data: link}, {status: 201})
            }),
            http.delete(`*/${kind}/:id/share-link`, ({params}) => {
                requests.push({method: 'DELETE', url: `${kind}/${params.id}/share-link`})
                links.delete(`${kind}/${params.id}`)
                return new HttpResponse(null, {status: 204})
            }),
        ]),
    )
    useAuthStore.setState({isLoggedIn: false})
    useModalStore.setState({activeModal: null, modalData: null})
    useListStore.getState().reset()
})

afterEach(() => {
    act(() => useModalStore.getState().closeModal())
    fakeMap.canvas.remove()
    resetViewport()
})

const openPin = (pin) => act(() => useModalStore.getState().openModal('display', {pin, pinId: pin.id}))
const transformed = (fields) => ({...apiPin(fields.id, fields), coordinates: coordsOf(fields.id)})

describe('管理者在只有自己看的點上管理分享連結(決策 24vsz-1 第 19 點)', () => {
    it('按產生後出現網址與複製、關掉兩顆,看得出目前有一個分享連結;按關掉後回到只有產生鈕', async () => {
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        guestPins = [apiPin(3, {visibility: 'private'})]
        renderPage()
        openPin(transformed({id: 3, visibility: 'private'}))

        const section = await screen.findByTestId('share-link-pin-3')
        const create = await within(section).findByRole('button', {name: zh['travel_pins.share.create']})
        expect(within(section).queryByRole('button', {name: zh['travel_pins.share.close']})).toBeNull()

        fireEvent.click(create)

        expect(await within(section).findByRole('textbox', {name: zh['travel_pins.share.url_label']})).toHaveValue(SHARE_URL)
        expect(within(section).getByTestId('share-link-active')).toHaveTextContent(zh['travel_pins.share.active_pin'])
        expect(within(section).getByRole('button', {name: zh['travel_pins.share.copy']})).toBeVisible()
        expect(requests).toContainEqual({method: 'POST', url: 'travel-pins/3/share-link'})
        expect(SHARE_URL).not.toContain('pin=3')

        fireEvent.click(within(section).getByRole('button', {name: zh['travel_pins.share.close']}))

        expect(await within(section).findByRole('button', {name: zh['travel_pins.share.create']})).toBeVisible()
        expect(within(section).queryByRole('textbox')).toBeNull()
        expect(within(section).queryByRole('button', {name: zh['travel_pins.share.close']})).toBeNull()
        expect(requests).toContainEqual({method: 'DELETE', url: 'travel-pins/3/share-link'})
    })

    it('已經有連結的點,一打開就看得出它正被分享', async () => {
        useAuthStore.setState({isLoggedIn: true})
        links.set('travel-pins/3', {token: TOKEN, created_at: '2027-04-05T00:00:00.000000Z'})
        renderPage()
        openPin(transformed({id: 3, visibility: 'private'}))

        expect(await screen.findByTestId('share-link-active')).toHaveTextContent(zh['travel_pins.share.active_pin'])
        expect(screen.getByRole('textbox', {name: zh['travel_pins.share.url_label']})).toHaveValue(SHARE_URL)
    })

    it('複製把分享網址放進剪貼簿', async () => {
        useAuthStore.setState({isLoggedIn: true})
        links.set('travel-pins/3', {token: TOKEN, created_at: '2027-04-05T00:00:00.000000Z'})
        const writeText = vi.fn().mockResolvedValue(undefined)
        Object.defineProperty(navigator, 'clipboard', {value: {writeText}, configurable: true})
        renderPage()
        openPin(transformed({id: 3, visibility: 'private'}))

        fireEvent.click(await screen.findByRole('button', {name: zh['travel_pins.share.copy']}))

        await waitFor(() => expect(writeText).toHaveBeenCalledWith(SHARE_URL))
        expect(await screen.findByRole('button', {name: zh['travel_pins.share.copied']})).toBeVisible()
    })

    it('公開的點沒有這組按鈕;未登入也沒有', async () => {
        useAuthStore.setState({isLoggedIn: true})
        renderPage()
        openPin(transformed({id: 1}))
        expect(await screen.findByRole('button', {name: zh['travel_pins.popup.copy_link']})).toBeVisible()
        expect(screen.queryByTestId('share-link-pin-1')).toBeNull()

        act(() => useAuthStore.setState({isLoggedIn: false}))
        openPin(transformed({id: 3, visibility: 'private'}))
        expect(screen.queryByTestId('share-link-pin-3')).toBeNull()
    })
})

describe('管理者在旅程的顯示區管理分享連結(決策 24vsz-1 第 19 點;45vsz 的接口)', () => {
    it('選了一趟,地圖旁卡片裡按產生:送出的是那一趟的產生請求,之後看得到網址與關掉鈕', async () => {
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: true})
        guestPins = [apiPin(1, inKyoto)]
        guestTrips = [KYOTO]
        renderPage()
        await within(list()).findByText('Pin 1')
        // 清單段標題底下不放(每一趟各查一次太多),只在選了那一趟的卡片裡
        expect(screen.queryByTestId('share-link-trip-10')).toBeNull()

        fireEvent.click(screen.getByTestId('trip-title-10'))
        const card = await screen.findByTestId('selected-trip-card')
        fireEvent.click(await within(card).findByRole('button', {name: zh['travel_pins.share.create']}))

        expect(await within(card).findByRole('textbox', {name: zh['travel_pins.share.url_label']})).toHaveValue(SHARE_URL)
        expect(within(card).getByTestId('share-link-active')).toHaveTextContent(zh['travel_pins.share.active_trip'])
        expect(within(card).getByRole('button', {name: zh['travel_pins.share.close']})).toBeVisible()
        expect(requests.filter((r) => r.method === 'POST')).toEqual([{method: 'POST', url: 'travel-trips/10/share-link'}])
    })

    it('訪客選了一趟,卡片裡沒有分享開關', async () => {
        guestPins = [apiPin(1, inKyoto)]
        guestTrips = [KYOTO]
        mockViewport('desktop')
        renderPage()
        await within(list()).findByText('Pin 1')
        fireEvent.click(screen.getByTestId('trip-title-10'))

        expect(await screen.findByTestId('selected-trip-card')).toBeVisible()
        expect(screen.queryByTestId('share-link-trip-10')).toBeNull()
    })
})

describe('拿連結的人打開分享網址(決策 24vsz-1 第 19、22 點)', () => {
    it('地圖點的連結:打開那個點的內容;地圖與清單只有公開點加上被分享的那一個', async () => {
        mockViewport('desktop')
        guestPins = [apiPin(1)]
        sharedResponse = {type: 'pin', pin: apiPin(7, {visibility: 'private', title: 'Secret garden'})}
        window.history.replaceState(null, '', `/travel-pins-new?share=${TOKEN}`)
        renderPage()

        const sheet = await screen.findByRole('dialog')
        expect(await within(sheet).findByText('Secret garden')).toBeVisible()
        expect(within(sheet).getByTestId('pin-private-badge')).toBeVisible()
        expect(useModalStore.getState().modalData.pinId).toBe(7)
        await waitFor(() => expect(fakeMap.flyTo).toHaveBeenCalledWith(expect.objectContaining({center: coordsOf(7)})))

        await waitFor(() => expect(fakeMap.sources.get('travel-pins-source')?.features).toHaveLength(2))
        const mapCoords = fakeMap.sources.get('travel-pins-source').features.map((f) => f.geometry.coordinates)
        expect(mapCoords).toEqual(expect.arrayContaining([coordsOf(1), coordsOf(7)]))
        const listIds = [...list().querySelectorAll('[data-pin-id]')].map((el) => el.getAttribute('data-pin-id')).sort()
        expect(listIds).toEqual(['1', '7'])
        expect(requests).toContainEqual({method: 'GET', url: `travel-share-links/${TOKEN}`})
    })

    it('拿連結的人複製這個私人點時,拿到的是分享網址,不是帶點編號的網址', async () => {
        sharedResponse = {type: 'pin', pin: apiPin(7, {visibility: 'private'})}
        const writeText = vi.fn().mockResolvedValue(undefined)
        Object.defineProperty(navigator, 'clipboard', {value: {writeText}, configurable: true})
        window.history.replaceState(null, '', `/travel-pins-new?share=${TOKEN}`)
        renderPage()

        const sheet = await screen.findByRole('dialog')
        fireEvent.click(await within(sheet).findByRole('button', {name: zh['travel_pins.popup.copy_link']}))

        await waitFor(() => expect(writeText).toHaveBeenCalledWith(SHARE_URL))
    })

    it('旅程的連結:顯示那一趟,畫出經過三個點(含只有自己看的)的線,清單那一段有三則', async () => {
        mockViewport('desktop')
        guestPins = [apiPin(1, inKyoto)]
        guestTrips = [{...KYOTO, ended_on: '2027-04-01'}]
        sharedResponse = {
            type: 'trip',
            trip: KYOTO,
            pins: [
                apiPin(1, {...inKyoto, visited_at: '2027-04-01'}),
                apiPin(2, {...inKyoto, visited_at: '2027-04-02', visibility: 'private'}),
                apiPin(3, {...inKyoto, visited_at: '2027-04-03'}),
            ],
        }
        window.history.replaceState(null, '', `/travel-pins-new?share=${TOKEN}`)
        renderPage()

        await waitFor(() => expect(useListStore.getState().shownTripId).toBe(10))
        await waitFor(() => expect(fakeMap.sources.get(TRIP_ROUTE_SOURCE_ID)?.geometry).toEqual({
            type: 'LineString', coordinates: [coordsOf(1), coordsOf(2), coordsOf(3)],
        }))
        expect(fakeMap.fitBounds).toHaveBeenCalled()

        const section = screen.getByTestId('trip-title-10').closest('section')
        expect(section.querySelectorAll('[data-pin-id]')).toHaveLength(3)
        expect(within(screen.getByTestId('selected-trip-card')).getByText(/2027/)).toBeVisible()
    })

    // 47vsz 交辦:影片與文章照一般訪客那樣顯示(後端只給公開、不是草稿的文章),看的人沒有任何編輯鈕
    const VIDEO = {url: 'https://youtu.be/dQw4w9WgXcQ', youtube_id: 'dQw4w9WgXcQ'}
    const POST = {id: 31, title: 'Kyoto diary', locale: 'en', is_unpublished: false}

    it('地圖點的連結:看得到那個點的影片與文章,沒有編輯、刪除鈕', async () => {
        mockViewport('desktop')
        guestPins = []
        sharedResponse = {type: 'pin', pin: apiPin(7, {visibility: 'private', videos: [VIDEO], posts: [POST]})}
        window.history.replaceState(null, '', `/travel-pins-new?share=${TOKEN}`)
        renderPage()

        const sheet = await screen.findByRole('dialog')
        expect(await within(sheet).findByTestId('travel-videos')).toBeVisible()
        expect(within(sheet).getByText('Kyoto diary')).toBeVisible()
        expect(within(sheet).queryByRole('button', {name: zh['travel_pins.popup.edit_button']})).not.toBeInTheDocument()
        expect(within(sheet).queryByRole('button', {name: zh['travel_pins.popup.delete_button']})).not.toBeInTheDocument()
    })

    it('旅程的連結:那一趟的影片與文章在卡片裡,沒有「編輯影片與文章」', async () => {
        mockViewport('desktop')
        guestPins = []
        guestTrips = []
        sharedResponse = {
            type: 'trip',
            trip: {...KYOTO, videos: [VIDEO], posts: [POST]},
            pins: [apiPin(2, {...inKyoto, visibility: 'private'})],
        }
        window.history.replaceState(null, '', `/travel-pins-new?share=${TOKEN}`)
        renderPage()

        const card = await screen.findByTestId('selected-trip-card')
        expect(await within(card).findByTestId('travel-videos')).toBeVisible()
        expect(within(card).getByText('Kyoto diary')).toBeVisible()
        expect(screen.queryByRole('button', {name: zh['travel_pins.links.trip_edit']})).not.toBeInTheDocument()
    })

    it('連結無效(不存在或已關掉):顯示一行失效說明,地圖頁其餘照一般訪客', async () => {
        mockViewport('desktop')
        window.history.replaceState(null, '', '/travel-pins-new?share=gone0000000000000000000000000000')
        renderPage()

        expect(await screen.findByText(zh['travel_pins.share.invalid'])).toBeVisible()
        expect(await within(list()).findByText('Pin 1')).toBeVisible()
        expect(useModalStore.getState().activeModal).toBe(null)
        expect(screen.getByTestId('travel-pins-map-area')).toBeVisible()

        fireEvent.click(screen.getByRole('button', {name: zh['travel_pins.share.invalid_dismiss']}))
        expect(screen.queryByText(zh['travel_pins.share.invalid'])).toBeNull()
    })

    it('分享頁帶不收錄的標記、往外只送網域;筆記裡的外部連結不帶來源;離開後拿掉', async () => {
        sharedResponse = {type: 'pin', pin: apiPin(7, {visibility: 'private', note: '[map](https://example.com/where)'})}
        window.history.replaceState(null, '', `/travel-pins-new?share=${TOKEN}`)
        const {unmount} = renderPage()

        expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')
        expect(document.head.querySelector('meta[name="referrer"]')).toHaveAttribute('content', 'strict-origin')

        const sheet = await screen.findByRole('dialog')
        const external = await within(sheet).findByRole('link', {name: 'map'})
        expect(external.getAttribute('rel')).toContain('noreferrer')

        unmount()
        expect(document.head.querySelector('meta[name="robots"]')).toBeNull()
        expect(document.head.querySelector('meta[name="referrer"]')).toBeNull()
    })

    it('一般網址(沒有 share)不帶不收錄的標記、不打連結端點', async () => {
        mockViewport('desktop')
        renderPage()
        await within(list()).findByText('Pin 1')

        expect(document.head.querySelector('meta[name="robots"]')).toBeNull()
        expect(requests.filter((r) => r.url.startsWith('travel-share-links'))).toEqual([])
    })
})

describe('兩種寬度的手感與翻譯', () => {
    it('分享開關與失效說明的按鈕都有按下、移上、焦點框與 44px', async () => {
        mockViewport('mobile')
        useAuthStore.setState({isLoggedIn: true})
        links.set('travel-pins/3', {token: TOKEN, created_at: '2027-04-05T00:00:00.000000Z'})
        renderPage()
        openPin(transformed({id: 3, visibility: 'private'}))
        await screen.findByTestId('share-link-active')
        expect(clickablesMissingAppFeel(screen.getByTestId('share-link-pin-3'))).toEqual([])

        fireEvent.click(screen.getByRole('button', {name: zh['travel_pins.share.close']}))
        await screen.findByRole('button', {name: zh['travel_pins.share.create']})
        expect(clickablesMissingAppFeel(screen.getByTestId('share-link-pin-3'))).toEqual([])
    })

    it('這張票的每一個字串鍵中英兩份都有;英文介面沒有未翻譯的鍵名', async () => {
        const keys = Object.keys(zh).filter((key) => key.startsWith('travel_pins.share.'))
        expect(keys.length).toBeGreaterThan(10)
        keys.forEach((key) => expect(en[key], key).toBeTruthy())
        expect(Object.keys(en).filter((key) => key.startsWith('travel_pins.share.')).sort()).toEqual(keys.sort())

        useAuthStore.setState({isLoggedIn: true})
        renderPage({locale: 'en'})
        openPin(transformed({id: 3, visibility: 'private'}))
        await screen.findByRole('button', {name: en['travel_pins.share.create']})
        expect(document.body.textContent).not.toMatch(/travel_pins\.share\./)
    })
})
