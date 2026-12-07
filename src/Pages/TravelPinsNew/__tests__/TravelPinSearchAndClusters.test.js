/* eslint-disable import/first */
import React from 'react'
import {act, fireEvent, render, screen, waitFor, within} from '@testing-library/react'
import {BrowserRouter} from 'react-router'
import {IntlProvider} from 'react-intl'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {http, HttpResponse} from 'msw'
import Supercluster from 'supercluster'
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
import {useAuthStore} from '../../../stores'
import {SOURCE_ID, CLUSTER_LAYER_ID} from '../components/SymbolsManager'
import {TRIP_ROUTE_SOURCE_ID} from '../utils/tripRoute'
import {clustersAt, revealZoom} from '../utils/pinClusters'
import {ZOOM_LEVELS} from '../utils'

// 搜尋自己的足跡、地圖縮小時鄰近的點收成一顆(決策 24vsz-1 第 23、24 點)。地圖在 jsdom 裡起不來(mapbox-gl 換成空殼),
// 「地圖收到的指令」由 fakeMap 記下來:加了哪個資料來源與圖層、飛到哪、放大到哪、畫了哪條線。

const NEW_KEYS = [
    'travel_pins.search.footprints',
    'travel_pins.search.places',
    'travel_pins.search.trip',
    'travel_pins.search.keyboard_hint',
]

const COFFEE_TRIP = {id: 10, name: '京都咖啡巡禮', started_on: '2027-04-01', ended_on: '2027-04-03'}
const OTHER_TRIP = {id: 11, name: '東京', started_on: '2026-10-05', ended_on: '2026-10-06'}

const apiPin = (id, fields = {}) => ({
    id,
    title: `Pin ${id}`,
    note: null,
    latitude: '35.0',
    longitude: '135.77',
    visited_at: '2027-04-01',
    recorded_at: null,
    day_order: null,
    photo_url: null,
    visibility: 'public',
    travel_trip: null,
    created_at: `2027-04-01T00:00:0${id}Z`,
    updated_at: '2027-04-01T00:00:00Z',
    ...fields,
})

// 京都三個點彼此相距幾百公尺、東京一個點離它們幾百公里
const KYOTO_1 = apiPin(1, {title: '小川咖啡', latitude: '35.000', longitude: '135.770',
    travel_trip: {id: 10, name: COFFEE_TRIP.name}, note: '拿鐵很好喝'})
const KYOTO_2 = apiPin(2, {title: 'Station', latitude: '35.003', longitude: '135.775', note: 'Best **COFFEE** near the gate',
    visited_at: '2027-04-02', travel_trip: {id: 10, name: COFFEE_TRIP.name}})
const KYOTO_3 = apiPin(3, {title: '清水寺', latitude: '34.998', longitude: '135.772', visited_at: '2027-04-03'})
const TOKYO = apiPin(4, {title: '淺草', latitude: '35.712', longitude: '139.797', visited_at: '2026-10-05',
    travel_trip: {id: 11, name: OTHER_TRIP.name}})
const SECRET = apiPin(5, {title: '秘密基地', visibility: 'private', latitude: '25.03', longitude: '121.56', visited_at: '2026-01-01'})
const coordsOf = (pin) => [Number(pin.longitude), Number(pin.latitude)]
const frontendPins = (list) => list.map((pin) => ({...pin, coordinates: coordsOf(pin)}))

let pinsForRequest
let tripsForRequest

const makeFakeMap = () => {
    const handlers = {}
    const onceHandlers = {}
    const sources = new Map()
    const layers = new Map()
    const canvas = document.createElement('canvas')
    document.body.appendChild(canvas)
    let center = {lng: 0, lat: 0}
    const map = {
        handlers,
        sources,
        layers,
        canvas,
        sourceSpecs: new Map(),
        flyTo: vi.fn(({center: c}) => { if (c) center = {lng: c[0], lat: c[1]} }),
        easeTo: vi.fn(),
        fitBounds: vi.fn(),
        resize: vi.fn(),
        getZoom: () => 4,
        getCenter: () => center,
        getCanvas: () => canvas,
        isStyleLoaded: () => true,
        on: (event, layerOrFn, fn) => {
            const key = typeof layerOrFn === 'function' ? event : `${event}:${layerOrFn}`;
            (handlers[key] ||= []).push(typeof layerOrFn === 'function' ? layerOrFn : fn)
        },
        once: (event, fn) => { (onceHandlers[event] ||= []).push(fn) },
        fireOnce: (event) => {
            const list = onceHandlers[event] || []
            onceHandlers[event] = []
            list.forEach((fn) => fn())
        },
        off: () => {},
        getSource: (id) => (sources.has(id) ? {
            setData: (data) => sources.set(id, data),
            getClusterExpansionZoom: map.getClusterExpansionZoom,
        } : undefined),
        getClusterExpansionZoom: vi.fn((clusterId, cb) => cb(null, 12)),
        addSource: vi.fn((id, spec) => {
            sources.set(id, spec.data)
            map.sourceSpecs.set(id, spec)
        }),
        removeSource: vi.fn((id) => sources.delete(id)),
        getLayer: (id) => layers.get(id),
        addLayer: vi.fn((spec) => layers.set(spec.id, spec)),
        removeLayer: vi.fn((id) => layers.delete(id)),
        hasImage: () => false,
        addImage: () => {},
        setLayoutProperty: () => {},
        setFilter: () => {},
        setFeatureState: vi.fn(),
        queryRenderedFeatures: vi.fn(() => []),
        project: ({lng, lat}) => ({x: lng * 10, y: lat * 10}),
    }
    return map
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

const searchInput = () => document.getElementById('location-search-input')
const typeSearch = (value) => {
    const input = searchInput()
    fireEvent.focus(input)
    fireEvent.change(input, {target: {value}})
}
const results = () => screen.findByTestId('travel-pins-search-results')

beforeEach(() => {
    pinsForRequest = () => [KYOTO_1, KYOTO_2, KYOTO_3, TOKYO, SECRET]
    tripsForRequest = () => [COFFEE_TRIP, OTHER_TRIP]
    fakeMap = makeFakeMap()
    window.history.replaceState(null, '', '/travel-pins-new')
    Element.prototype.scrollBy = vi.fn()
    server.use(
        http.get('*/travel-pins', () => HttpResponse.json({data: pinsForRequest()})),
        http.get('*/travel-pins/:id', ({params}) => {
            const pin = pinsForRequest().find((p) => String(p.id) === params.id)
            return pin ? HttpResponse.json({data: pin}) : HttpResponse.json({message: 'nope'}, {status: 404})
        }),
        http.get('*/travel-trips', () => HttpResponse.json({data: tripsForRequest()})),
        http.get('https://api.mapbox.com/geocoding/*', ({request}) => {
            const query = decodeURIComponent(new URL(request.url).pathname.split('/').pop().replace('.json', ''))
            return HttpResponse.json({features: [
                {id: 'poi.1', text: `${query} 地名`, place_name: `${query} 地名, 日本`, center: [135.0, 34.7], place_type: ['place']},
            ]})
        }),
    )
    useAuthStore.setState({isLoggedIn: true})
    useModalStore.setState({activeModal: null, modalData: null})
    useListStore.getState().reset()
    mockViewport('mobile')
})

afterEach(() => {
    act(() => useModalStore.getState().closeModal())
    useMapStore.setState({mapInstance: null, isMapReady: false})
    resetViewport()
})

describe('搜尋框:上「我的足跡」、下「地名」(決策 24vsz-1 第 23 點)', () => {
    it('打「咖啡」:足跡列出標題或筆記有這兩個字的點與名字有這兩個字的旅程,地名照查', async () => {
        renderPage()
        await waitFor(() => expect(fakeMap.addSource).toHaveBeenCalled())
        typeSearch('咖啡')

        const box = await results()
        const footprints = within(box).getByTestId('search-section-footprints')
        expect(within(footprints).getByText(zh['travel_pins.search.footprints'])).toBeInTheDocument()
        expect(within(footprints).getAllByTestId('search-footprint-pin').map((el) => el.dataset.pinId)).toEqual(['1'])
        expect(within(footprints).getAllByTestId('search-footprint-trip').map((el) => el.dataset.tripId)).toEqual(['10'])
        expect(within(footprints).getByText(COFFEE_TRIP.name)).toBeInTheDocument()

        const places = await within(box).findByTestId('search-section-places')
        expect(within(places).getByText(zh['travel_pins.search.places'])).toBeInTheDocument()
        expect(within(places).getByText('咖啡 地名, 日本')).toBeInTheDocument()
        // 足跡在地名上面
        expect(footprints.compareDocumentPosition(places) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it('比對不分大小寫,筆記裡的字也算', async () => {
        renderPage()
        await waitFor(() => expect(fakeMap.addSource).toHaveBeenCalled())
        typeSearch('coffee')

        const footprints = within(await results()).getByTestId('search-section-footprints')
        expect(within(footprints).getAllByTestId('search-footprint-pin').map((el) => el.dataset.pinId)).toEqual(['2'])
        expect(within(footprints).queryByTestId('search-footprint-trip')).toBeNull()
    })

    it('只符合地名的字:沒有「我的足跡」那一區與它的標題,地名照常列出', async () => {
        renderPage()
        await waitFor(() => expect(fakeMap.addSource).toHaveBeenCalled())
        typeSearch('Osaka')

        const box = await results()
        expect(await within(box).findByText('Osaka 地名, 日本')).toBeInTheDocument()
        expect(within(box).queryByTestId('search-section-footprints')).toBeNull()
        expect(within(box).queryByText(zh['travel_pins.search.footprints'])).toBeNull()
    })

    it('地名查不到東西時沒有「地名」那一區', async () => {
        server.use(http.get('https://api.mapbox.com/geocoding/*', () => HttpResponse.json({features: []})))
        renderPage()
        await waitFor(() => expect(fakeMap.addSource).toHaveBeenCalled())
        typeSearch('清水寺')

        const box = await results()
        expect(within(box).getByTestId('search-section-footprints')).toBeInTheDocument()
        await new Promise((r) => setTimeout(r, 400))
        expect(within(box).queryByTestId('search-section-places')).toBeNull()
        expect(within(box).queryByText(zh['travel_pins.search.places'])).toBeNull()
    })

    it('點足跡裡的點:地圖飛到那個座標、那個點的內容打開', async () => {
        renderPage()
        await waitFor(() => expect(fakeMap.addSource).toHaveBeenCalled())
        typeSearch('淺草')

        const footprints = within(await results()).getByTestId('search-section-footprints')
        fireEvent.click(within(footprints).getByText('淺草').closest('button'))

        expect(fakeMap.flyTo).toHaveBeenCalledWith(expect.objectContaining({center: coordsOf(TOKYO)}))
        const sheet = await screen.findByTestId('pin-sheet')
        expect(useModalStore.getState().activeModal).toBe('display')
        expect(useModalStore.getState().modalData.pinId).toBe(TOKYO.id)
        expect(await within(sheet).findByText('淺草')).toBeInTheDocument()
        expect(screen.queryByTestId('travel-pins-search-results')).toBeNull()
    })

    it('點的那個點在現在的縮放下收在一顆圓裡:飛過去時放大到它分得開的那一層', async () => {
        renderPage()
        await waitFor(() => expect(fakeMap.addSource).toHaveBeenCalled())
        typeSearch('清水寺')

        fireEvent.click(within(await results()).getByText('清水寺').closest('button'))

        const {zoom} = fakeMap.flyTo.mock.calls.at(-1)[0]
        expect(zoom).toBeGreaterThan(ZOOM_LEVELS.CITY)
        const pins = frontendPins(pinsForRequest())
        expect(clustersAt(pins, zoom).some((f) => !f.properties.cluster && f.properties.pin_id === KYOTO_3.id)).toBe(true)
    })

    it('點旅程:顯示那一趟 —— 呼叫 showTrip、地圖真的畫出那一趟的線並縮放到整趟', async () => {
        renderPage()
        await waitFor(() => expect(fakeMap.addSource).toHaveBeenCalled())
        typeSearch('巡禮')

        const footprints = within(await results()).getByTestId('search-section-footprints')
        fireEvent.click(within(footprints).getByText(COFFEE_TRIP.name).closest('button'))

        expect(useListStore.getState().shownTripId).toBe(COFFEE_TRIP.id)
        await waitFor(() => expect(fakeMap.sources.get(TRIP_ROUTE_SOURCE_ID)).toBeDefined())
        expect(fakeMap.sources.get(TRIP_ROUTE_SOURCE_ID).geometry).toEqual({
            type: 'LineString', coordinates: [coordsOf(KYOTO_1), coordsOf(KYOTO_2)],
        })
        expect(fakeMap.fitBounds).toHaveBeenCalled()
        expect(await screen.findByTestId('selected-trip-card')).toHaveTextContent(COFFEE_TRIP.name)
    })

    it('打完字馬上選一則:地名查詢回來之後轉圈也停下來', async () => {
        renderPage()
        await waitFor(() => expect(fakeMap.addSource).toHaveBeenCalled())
        typeSearch('巡禮')
        fireEvent.click(within(await results()).getByText(COFFEE_TRIP.name).closest('button'))

        await new Promise((r) => setTimeout(r, 500))
        expect(screen.queryByTestId('search-spinner')).toBeNull()
    })

    it('打的字與某一則的名字一模一樣、地名查詢還在等時就選了它:那次地名查詢不送出,轉圈不出現', async () => {
        const geocodeRequests = []
        server.use(http.get('https://api.mapbox.com/geocoding/*', ({request}) => {
            geocodeRequests.push(request.url)
            return HttpResponse.json({features: []})
        }))
        renderPage()
        await waitFor(() => expect(fakeMap.addSource).toHaveBeenCalled())
        await waitFor(() => expect(fakeMap.sources.get(SOURCE_ID)?.features?.length).toBe(5))
        typeSearch('淺草')
        fireEvent.click(within(await results()).getByText('淺草').closest('button'))

        await new Promise((r) => setTimeout(r, 500))
        expect(geocodeRequests).toEqual([])
        expect(screen.queryByTestId('search-spinner')).toBeNull()
        expect(searchInput()).toHaveValue('淺草')
    })

    it('鍵盤:上下鍵走過足跡與地名、Enter 選、Esc 收起', async () => {
        renderPage()
        await waitFor(() => expect(fakeMap.addSource).toHaveBeenCalled())
        typeSearch('咖啡')
        const box = await results()
        await within(box).findByTestId('search-section-places')

        fireEvent.keyDown(searchInput(), {key: 'ArrowDown'})
        fireEvent.keyDown(searchInput(), {key: 'ArrowDown'})
        fireEvent.keyDown(searchInput(), {key: 'Enter'})
        expect(useListStore.getState().shownTripId).toBe(COFFEE_TRIP.id)

        typeSearch('咖啡')
        await results()
        fireEvent.keyDown(searchInput(), {key: 'Escape'})
        expect(screen.queryByTestId('travel-pins-search-results')).toBeNull()
    })
})

describe('訪客搜足跡只在拿得到的資料裡找(決策 24vsz-1 第 18、23 點)', () => {
    it('未登入:後端只回公開的點與有公開點的旅程,打私人點的標題「我的足跡」沒有結果', async () => {
        useAuthStore.setState({isLoggedIn: false})
        pinsForRequest = () => [KYOTO_1, KYOTO_2, KYOTO_3, TOKYO]
        tripsForRequest = () => [COFFEE_TRIP, OTHER_TRIP]
        server.use(http.get('https://api.mapbox.com/geocoding/*', () => HttpResponse.json({features: []})))
        renderPage()
        await waitFor(() => expect(fakeMap.addSource).toHaveBeenCalled())

        typeSearch('秘密')
        await new Promise((r) => setTimeout(r, 400))

        expect(screen.queryByTestId('search-section-footprints')).toBeNull()
        expect(screen.queryByText(zh['travel_pins.search.footprints'])).toBeNull()
    })
})

describe('地圖縮小時鄰近的點收成一顆帶數字的圓(決策 24vsz-1 第 24 點)', () => {
    // Mapbox 的 GeoJSON 來源內部用 supercluster,半徑從 512 像素的圖磚換成 8192 單位(同乘 16)。
    // 這裡照它的換法,拿地圖實際收到的資料來源設定與資料,自己算一次那一層會長出哪些圓。
    const clustersFromSource = (spec, zoom) => new Supercluster({
        radius: spec.clusterRadius * 16, extent: 8192, maxZoom: spec.clusterMaxZoom, minPoints: 2,
    }).load(spec.data.features).getClusters([-180, -85, 180, 85], zoom)

    it('資料來源開了收合;縮到看得到整個日本時,京都三個點是一顆 3,東京是單獨一個點', async () => {
        pinsForRequest = () => [KYOTO_1, KYOTO_2, KYOTO_3, TOKYO]
        renderPage()
        await waitFor(() => expect(fakeMap.sourceSpecs.get(SOURCE_ID)?.data.features).toHaveLength(4))
        const spec = fakeMap.sourceSpecs.get(SOURCE_ID)
        expect(spec.cluster).toBe(true)

        const features = clustersFromSource(spec, 5)
        const clusters = features.filter((f) => f.properties.cluster)
        const singles = features.filter((f) => !f.properties.cluster)
        expect(clusters.map((f) => f.properties.point_count)).toEqual([3])
        expect(singles.map((f) => f.properties.pin_id)).toEqual([TOKYO.id])

        // 放大到街道層級就一顆一顆
        expect(clustersFromSource(spec, ZOOM_LEVELS.STREET).filter((f) => f.properties.cluster)).toEqual([])
    })

    it('足跡圖層只畫沒被收起來的點;圓與數字各一層,數字是點數', async () => {
        renderPage()
        await waitFor(() => expect(fakeMap.layers.get(CLUSTER_LAYER_ID)).toBeDefined())
        expect(fakeMap.layers.get('travel-pins-layer').filter).toEqual(['!', ['has', 'point_count']])
        expect(fakeMap.layers.get(CLUSTER_LAYER_ID).filter).toEqual(['has', 'point_count'])
        expect(fakeMap.layers.get('travel-pins-cluster-count').layout['text-field']).toEqual(['to-string', ['get', 'point_count']])
    })

    it('一千個點以上的圓,數字照樣是精確的點數,不縮寫成 1k', async () => {
        // 京都附近 1200 個點,彼此相距不到幾十公尺
        const many = Array.from({length: 1200}, (_, i) => apiPin(100 + i, {
            latitude: (35 + (i % 40) * 0.0001).toFixed(4), longitude: (135.77 + Math.floor(i / 40) * 0.0001).toFixed(4),
        }))
        pinsForRequest = () => many
        renderPage()
        await waitFor(() => expect(fakeMap.sourceSpecs.get(SOURCE_ID)?.data.features).toHaveLength(1200))
        await waitFor(() => expect(fakeMap.layers.get('travel-pins-cluster-count')).toBeDefined())

        const [cluster] = clustersFromSource(fakeMap.sourceSpecs.get(SOURCE_ID), 5).filter((f) => f.properties.cluster)
        // 圖層的 text-field 是 Mapbox 的運算式;這裡只認它用到的 get 與 to-string 兩種,拿圓的屬性算出圓上會寫的字
        const evaluate = (expr, props) => (expr[0] === 'get' ? props[expr[1]] : String(evaluate(expr[1], props)))
        const label = evaluate(fakeMap.layers.get('travel-pins-cluster-count').layout['text-field'], cluster.properties)
        expect(label).toBe('1200')
    })

    it('點那顆圓:地圖放大到那一區(以圓為中心、到它分得開的那一層),不開新增表單', async () => {
        renderPage()
        await waitFor(() => expect(fakeMap.handlers[`click:${CLUSTER_LAYER_ID}`]).toBeDefined())
        fakeMap.queryRenderedFeatures.mockImplementation((_point, {layers} = {}) => (layers?.includes(CLUSTER_LAYER_ID) ? [{id: 77}] : []))

        const cluster = {id: 77, properties: {cluster: true, cluster_id: 77, point_count: 3}, geometry: {type: 'Point', coordinates: [135.772, 35.0]}}
        act(() => {
            fakeMap.handlers[`click:${CLUSTER_LAYER_ID}`].forEach((fn) => fn({features: [cluster]}))
            fakeMap.handlers.click.forEach((fn) => fn({point: {x: 1, y: 1}, lngLat: {lng: 135.772, lat: 35.0}}))
        })

        expect(fakeMap.getClusterExpansionZoom).toHaveBeenCalledWith(77, expect.any(Function))
        expect(fakeMap.easeTo).toHaveBeenCalledWith(expect.objectContaining({center: [135.772, 35.0], zoom: 12}))
        expect(useModalStore.getState().activeModal).toBeNull()
    })

    it.each([['手指', 'touchstart', 'touchend'], ['手指(被取消)', 'touchstart', 'touchcancel'], ['滑鼠', 'mousedown', 'mouseup']])(
        '按住那顆圓:%s按下的當下圓變深色,放開或取消就復原', async (_who, down, up) => {
            renderPage()
            await waitFor(() => expect(fakeMap.handlers[`${down}:${CLUSTER_LAYER_ID}`]).toBeDefined())
            const paint = fakeMap.layers.get(CLUSTER_LAYER_ID).paint
            expect(JSON.stringify(paint['circle-color'])).toContain('"pressed"')

            act(() => fakeMap.handlers[`${down}:${CLUSTER_LAYER_ID}`].forEach((fn) => fn({features: [{id: 77}]})))
            expect(fakeMap.setFeatureState).toHaveBeenLastCalledWith({source: SOURCE_ID, id: 77}, {pressed: true})

            act(() => fakeMap.handlers[up].forEach((fn) => fn({})))
            expect(fakeMap.setFeatureState).toHaveBeenLastCalledWith({source: SOURCE_ID, id: 77}, {pressed: false})
        })

    it('點單獨的點照舊打開它的內容', async () => {
        renderPage()
        await waitFor(() => expect(fakeMap.handlers['click:travel-pins-layer']).toBeDefined())
        await waitFor(() => expect(fakeMap.sources.get(SOURCE_ID)?.features?.length).toBe(5))

        act(() => fakeMap.handlers['click:travel-pins-layer'].forEach((fn) => fn({features: [{id: TOKYO.id, properties: {pin_id: TOKYO.id}}]})))

        expect(useModalStore.getState().activeModal).toBe('display')
        expect(useModalStore.getState().modalData.pinId).toBe(TOKYO.id)
    })

    it('帶地圖點編號的網址:那個點在城市層級屬於一顆圓,地圖先放大到它分得開的那一層,內容照樣打開', async () => {
        window.history.replaceState(null, '', `/travel-pins-new?pin=${KYOTO_2.id}`)
        renderPage()

        await waitFor(() => expect(fakeMap.flyTo).toHaveBeenCalled())
        const pins = frontendPins(pinsForRequest())
        expect(clustersAt(pins, ZOOM_LEVELS.CITY).some((f) => !f.properties.cluster && f.properties.pin_id === KYOTO_2.id)).toBe(false)

        const {center, zoom} = fakeMap.flyTo.mock.calls[0][0]
        expect(center).toEqual(coordsOf(KYOTO_2))
        expect(zoom).toBe(revealZoom(pins, KYOTO_2.id, ZOOM_LEVELS.CITY))
        expect(zoom).toBeGreaterThan(ZOOM_LEVELS.CITY)
        expect(clustersAt(pins, zoom).some((f) => !f.properties.cluster && f.properties.pin_id === KYOTO_2.id)).toBe(true)

        act(() => fakeMap.fireOnce('moveend'))
        await waitFor(() => expect(useModalStore.getState().activeModal).toBe('display'))
        expect(useModalStore.getState().modalData.pinId).toBe(KYOTO_2.id)
    })

    it('帶編號的網址指向單獨的點:照舊停在城市層級', async () => {
        window.history.replaceState(null, '', `/travel-pins-new?pin=${TOKYO.id}`)
        renderPage()

        await waitFor(() => expect(fakeMap.flyTo).toHaveBeenCalled())
        expect(fakeMap.flyTo.mock.calls[0][0]).toMatchObject({center: coordsOf(TOKYO), zoom: ZOOM_LEVELS.CITY})
        act(() => fakeMap.fireOnce('moveend'))
        await waitFor(() => expect(useModalStore.getState().modalData?.pinId).toBe(TOKYO.id))
    })
})

describe('手機 App 手感與翻譯', () => {
    it.each(['mobile', 'desktop'])('搜尋結果的每一列都有按下、滑鼠移上、焦點框與 44px 點擊區(%s)', async (viewport) => {
        mockViewport(viewport)
        renderPage()
        await waitFor(() => expect(fakeMap.addSource).toHaveBeenCalled())
        typeSearch('咖啡')
        const box = await results()
        await within(box).findByTestId('search-section-places')
        expect(clickablesMissingAppFeel(box)).toEqual([])
    })

    it('這張票新增的每一個字串鍵在兩份翻譯檔都有', () => {
        NEW_KEYS.forEach((key) => {
            expect(zh[key], key).toEqual(expect.any(String))
            expect(en[key], key).toEqual(expect.any(String))
        })
    })

    it('英文介面的搜尋結果看不到未翻譯的鍵名', async () => {
        mockViewport('desktop')
        renderPage({locale: 'en'})
        await waitFor(() => expect(fakeMap.addSource).toHaveBeenCalled())
        typeSearch('咖啡')
        const box = await results()
        await within(box).findByTestId('search-section-places')
        expect(within(box).getByText(en['travel_pins.search.footprints'])).toBeInTheDocument()
        expect(within(box).getByText(en['travel_pins.search.places'])).toBeInTheDocument()
        expect(within(box).getByText(en['travel_pins.search.keyboard_hint'])).toBeInTheDocument()
        expect(searchInput()).toHaveAttribute('placeholder', en['travel_pins.search.placeholder'])
        expect(document.body.textContent).not.toMatch(/travel_pins\./)
    })
})
