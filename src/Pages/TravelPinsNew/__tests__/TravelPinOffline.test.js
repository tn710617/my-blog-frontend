import 'fake-indexeddb/auto'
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

const readGate = vi.hoisted(() => ({hold: false, waiters: [], calls: 0}))
vi.mock('../../../offline/travelPinsDb', async (importOriginal) => {
    const actual = await importOriginal()
    return {
        ...actual,
        getQueued: async (...args) => {
            readGate.calls += 1
            if (readGate.hold) await new Promise((resolve) => readGate.waiters.push(resolve))
            return actual.getQueued(...args)
        },
    }
})
const releaseReads = () => {
    readGate.hold = false
    readGate.waiters.splice(0).forEach((resolve) => resolve())
}

import TravelPinsNew from '..'
import {useModalStore} from '../stores/modalStore'
import {useMapStore} from '../stores/mapStore'
import {useListStore} from '../stores/listStore'
import {useAuthStore, useLoginModalStore} from '../../../stores'
import {listQueued, putQueued, resetTravelPinsDb} from '../../../offline/travelPinsDb'
import {buildQueueEntry, STALE_AFTER_DAYS} from '../offline/queueEntry'
import {useOfflineQueueStore} from '../offline/offlineQueueStore'
import {Z_INDEX} from '../utils/zIndex'

// 離線可用:沒網路打得開、記一筆先排隊、有網路時補送(決策 24vsz-1 第 25 點;重送不重複見決策 28vsz)

const PHONE_SPOT = {latitude: 34.9949, longitude: 135.7850}
const DATE_TIME_TITLE = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/

const apiPin = (id, extra = {}) => ({
    id, title: `Pin ${id}`, note: `note of pin ${id}`, visited_at: '2026-12-06', latitude: '34.98', longitude: '135.75',
    photo_url: null, photos: [], voice_notes: [], videos: [], posts: [], visibility: 'private', recorded_at: null,
    travel_trip: null, day_order: null,
    created_at: '2026-12-06T00:00:00Z', updated_at: '2026-12-06T00:00:00Z', ...extra,
})

const fakeMap = () => {
    const canvas = document.createElement('canvas')
    return {
        canvas,
        flyTo: vi.fn(), getCenter: () => ({lng: 135.7, lat: 35}), getZoom: () => 10, getCanvas: () => canvas,
        isStyleLoaded: () => true, on: () => {}, off: () => {}, getSource: () => null, addSource: () => {},
        getLayer: () => null, addLayer: () => {}, hasImage: () => false, addImage: () => {},
        setLayoutProperty: () => {}, setFilter: () => {}, queryRenderedFeatures: () => [], project: () => ({x: 0, y: 0}),
        getBounds: () => ({contains: () => true}), removeLayer: () => {}, removeSource: () => {}, resize: () => {},
        fitBounds: () => {},
    }
}

// 後端:記下每一個新增請求;同一個 client_ref 只建一個點(決策 28vsz-2 的後端那一半由後端測試守,這裡照它的契約回)
let backend

const freshBackend = () => ({
    pins: [],
    creates: [],
    renames: [],
    nextId: 100,
    failCreate: null,
})

const readCreate = async (request) => {
    const type = request.headers.get('content-type') || ''
    if (!type.includes('multipart/form-data')) return {...(await request.json()), multipart: false}
    const form = await request.formData()
    const body = {multipart: true, photoFiles: [], voiceFiles: []}
    for (const [key, value] of form.entries()) {
        if (/^photos\[\d+]\[file]$/.test(key)) body.photoFiles.push(value)
        else if (/^voice_notes\[\d+]\[file]$/.test(key)) body.voiceFiles.push(value)
        else body[key] = value
    }
    return body
}

const setOnline = (online) => {
    Object.defineProperty(navigator, 'onLine', {value: online, configurable: true})
    window.dispatchEvent(new Event(online ? 'online' : 'offline'))
}

const useBackend = () => server.use(
    http.get('*/travel-pins', () => HttpResponse.json({data: backend.pins})),
    http.get('*/travel-trips', () => HttpResponse.json({data: []})),
    http.post('*/travel-pins', async ({request}) => {
        const body = await readCreate(request)
        backend.creates.push(body)
        const outcome = backend.failCreate?.(body, backend.creates.length)
        if (outcome === 'error-before-save') return HttpResponse.json({message: 'Server Error'}, {status: 500})
        if (outcome === 'unauthenticated') return HttpResponse.json({message: 'Unauthenticated.'}, {status: 401})
        const existing = body.client_ref && backend.pins.find((pin) => pin.client_ref === body.client_ref)
        if (existing) return HttpResponse.json({data: existing}, {status: 200})
        const pin = apiPin(backend.nextId++, {
            title: body.title, note: body.note, client_ref: body.client_ref,
            photos: (body.photoFiles || []).map((_, index) => ({id: index + 1, url: `https://cdn.test/p${index}.jpg`})),
        })
        backend.pins.push(pin)
        if (outcome === 'lost-response') return HttpResponse.error()
        return HttpResponse.json({data: pin}, {status: 201})
    }),
    http.put('*/travel-pins/:id', async ({request, params}) => {
        const body = await request.json()
        backend.renames.push({id: Number(params.id), ...body})
        const pin = backend.pins.find((item) => item.id === Number(params.id))
        Object.assign(pin, body)
        return HttpResponse.json({data: pin})
    }),
    http.get('https://api.mapbox.com/geocoding/*', () => HttpResponse.json({features: [{id: 'poi.1', text: '清水寺'}]})),
)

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

const jpeg = (name, bytes) => new File([new Uint8Array(bytes)], name, {type: 'image/jpeg'})
const audio = (name, bytes) => new File([new Uint8Array(bytes)], name, {type: 'audio/mp4'})
const bytesOf = (buffer) => Array.from(new Uint8Array(buffer))

const queue = async (overrides = {}) => {
    const entry = await buildQueueEntry({
        id: overrides.id || `00000000-0000-4000-8000-00000000000${overrides.n ?? 1}`,
        queuedAt: overrides.queuedAt || new Date().toISOString(),
        titleIsAuto: overrides.titleIsAuto ?? false,
        fields: {
            title: 'Queued', note: 'queued note', visited_at: '2026-12-14', visibility: 'private',
            travel_trip_id: null, trip_new_name: null, video_urls: [], post_ids: [], post_links: [],
            coordinates: [135.78, 34.99], ...overrides.fields,
        },
        photos: overrides.photos || [],
        voiceNotes: overrides.voiceNotes || [],
    })
    await putQueued(entry)
    return entry
}

const pendingBar = () => screen.findByTestId('pending-queue-bar')
const sheet = () => screen.findByTestId('pin-sheet')
const sendNowButton = (container = document.body) => within(container).getByRole('button', {name: zh['travel_pins.offline.send_now']})

beforeEach(async () => {
    await resetTravelPinsDb()
    backend = freshBackend()
    useBackend()
    setOnline(true)
    window.localStorage.clear()
    window.history.replaceState(null, '', '/travel-pins-new')
    useAuthStore.setState({isLoggedIn: true})
    useLoginModalStore.setState({showLoginModal: false})
    useModalStore.setState({activeModal: null, modalData: null})
    useOfflineQueueStore.setState({entries: [], loaded: false, sending: false, authNeeded: false})
    useListStore.getState().reset()
    useMapStore.setState({mapInstance: fakeMap(), isMapReady: true, mapError: null})
    Object.defineProperty(navigator, 'geolocation', {
        value: {getCurrentPosition: vi.fn((ok) => setTimeout(() => ok({coords: PHONE_SPOT}), 5))},
        configurable: true,
    })
    URL.createObjectURL = vi.fn(() => 'blob:preview')
    URL.revokeObjectURL = vi.fn()
    mockViewport('mobile')
})

afterEach(() => {
    act(() => useModalStore.getState().closeModal())
    useMapStore.setState({mapInstance: null, isMapReady: false, mapError: null})
    delete navigator.standalone
    resetViewport()
    Object.defineProperty(navigator, 'onLine', {value: true, configurable: true})
})

describe('沒有網路時頁面照常可用(驗收第 1 條)', () => {
    it('地圖底圖載入失敗且離線:看得到一行離線說明、不是整頁錯誤,貓掌鈕可以按', async () => {
        useMapStore.setState({mapInstance: null, isMapReady: false, mapError: 'Failed to fetch'})
        setOnline(false)
        renderPage()

        expect(await screen.findByTestId('offline-map-notice')).toHaveTextContent(zh['travel_pins.offline.map_notice'])
        expect(screen.queryByText('Map Load Error')).toBeNull()
        const paw = screen.getByRole('button', {name: zh['travel_pins.place_pin_here']})
        expect(paw).toBeEnabled()

        fireEvent.click(paw)
        await sheet()
        expect(useModalStore.getState().modalData.draft.coordinates).toEqual([PHONE_SPOT.longitude, PHONE_SPOT.latitude])
    })

    it('離線說明排在搜尋框與搜尋結果底下,不蓋住結果', async () => {
        setOnline(false)
        renderPage()
        const notice = await screen.findByTestId('offline-map-notice')
        expect(Number(notice.parentElement.style.zIndex)).toBeLessThan(Z_INDEX.SEARCH)
        expect(Number(notice.parentElement.style.zIndex)).toBeGreaterThan(Z_INDEX.GPS_BUTTON)
    })

    it('有網路時沒有離線說明', async () => {
        renderPage()
        await screen.findByTestId('travel-pins-page')
        expect(screen.queryByTestId('offline-map-notice')).toBeNull()
    })
})

describe('離線時新增一個點:整筆存進這台裝置(驗收第 3、4 條)', () => {
    const openFormWith = (draft) => act(() => useModalStore.getState().openModal('form', {draft}))

    it('兩張照片與一段錄音:沒有對後端的請求,裝置多一筆、讀得回兩張照片與一段錄音,畫面看得到那句話', async () => {
        setOnline(false)
        renderPage()
        openFormWith({
            coordinates: [PHONE_SPOT.longitude, PHONE_SPOT.latitude],
            recorded_at: '2026-12-14T09:30:00.000Z',
            photos: [
                {key: 'a', url: '', file: jpeg('a.jpg', [1, 2, 3]), preview: 'blob:a'},
                {key: 'b', url: '', file: jpeg('b.jpg', [4, 5]), preview: 'blob:b'},
            ],
            photosChanged: true,
            voiceNotes: [{key: 'v', file: audio('v.m4a', [9, 8, 7, 6]), duration: 12.5}],
            voiceNotesChanged: true,
        })
        const form = await sheet()
        fireEvent.change(within(form).getByRole('textbox', {name: zh['travel_pins.form.travel_notes_label']}), {target: {value: '山上沒訊號'}})
        fireEvent.click(within(form).getByRole('button', {name: zh['travel_pins.form.save_button']}))

        const bar = await pendingBar()
        expect(bar).toHaveTextContent(zh['travel_pins.offline.saved_on_device'])
        expect(bar).toHaveTextContent('還有 1 筆沒送出')
        expect(backend.creates).toHaveLength(0)

        const [entry] = await listQueued()
        expect(entry.fields).toEqual(expect.objectContaining({
            note: '山上沒訊號',
            coordinates: [PHONE_SPOT.longitude, PHONE_SPOT.latitude],
            recorded_at: '2026-12-14T09:30:00.000Z',
            visibility: 'private',
            visited_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        }))
        expect(entry.photos.map((photo) => [photo.name, bytesOf(photo.data)])).toEqual([['a.jpg', [1, 2, 3]], ['b.jpg', [4, 5]]])
        expect(entry.voiceNotes.map((note) => [note.name, note.duration, bytesOf(note.data)])).toEqual([['v.m4a', 12.5, [9, 8, 7, 6]]])
        expect(useModalStore.getState().activeModal).toBeNull()
    })

    it('標題沒填:排隊的那一筆標題是日期時間字串,不查地名', async () => {
        const geocode = vi.fn()
        server.use(http.get('https://api.mapbox.com/geocoding/*', () => {
            geocode()
            return HttpResponse.json({features: []})
        }))
        setOnline(false)
        renderPage()
        fireEvent.click(screen.getByRole('button', {name: zh['travel_pins.place_pin_here']}))
        const form = await sheet()
        fireEvent.click(within(form).getByRole('button', {name: zh['travel_pins.form.save_button']}))

        await pendingBar()
        const [entry] = await listQueued()
        expect(entry.fields.title).toMatch(DATE_TIME_TITLE)
        expect(entry.titleIsAuto).toBe(true)
        expect(entry.fields.coordinates).toEqual([PHONE_SPOT.longitude, PHONE_SPOT.latitude])
        expect(geocode).not.toHaveBeenCalled()
    })

    it('送出時才發現沒有網路:不顯示失敗,改存進裝置,識別碼與剛才送出的那一次相同', async () => {
        server.use(http.post('*/travel-pins', async ({request}) => {
            backend.creates.push(await readCreate(request))
            return HttpResponse.error()
        }))
        renderPage()
        act(() => useModalStore.getState().openModal('form', {draft: {coordinates: [135.7, 35]}}))
        const form = await sheet()
        fireEvent.change(within(form).getByRole('textbox', {name: zh['travel_pins.form.travel_notes_label']}), {target: {value: '訊號斷了'}})
        fireEvent.click(within(form).getByRole('button', {name: zh['travel_pins.form.save_button']}))

        await pendingBar()
        expect(screen.queryByText(zh['travel_pins.form.save_failed'])).toBeNull()
        const [entry] = await listQueued()
        expect(backend.creates).toHaveLength(1)
        expect(backend.creates[0].client_ref).toBe(entry.id)
        expect(entry.fields.note).toBe('訊號斷了')
    })
})

describe('待送出清單:看、改、刪(驗收第 5 條)', () => {
    it('兩筆排隊:看得到 2;打開清單兩筆;改一筆的筆記後裝置是新的;刪一筆確認後剩一筆', async () => {
        setOnline(false)
        await queue({n: 1, fields: {title: '第一筆', note: '舊筆記'}, queuedAt: '2026-12-14T01:00:00.000Z'})
        await queue({n: 2, fields: {title: '第二筆'}, queuedAt: '2026-12-14T02:00:00.000Z'})
        renderPage()

        const bar = await pendingBar()
        expect(bar).toHaveTextContent('還有 2 筆沒送出')
        fireEvent.click(within(bar).getByRole('button', {name: /還有 2 筆沒送出/}))

        let panel = await sheet()
        let rows = within(panel).getAllByTestId('pending-entry')
        expect(rows.map((row) => within(row).getByText(/第.筆/).textContent)).toEqual(['第一筆', '第二筆'])

        fireEvent.click(within(rows[0]).getByRole('button', {name: zh['travel_pins.offline.edit_entry']}))
        panel = await screen.findByRole('dialog', {name: zh['travel_pins.offline.edit_queued_title']})
        const noteBox = within(panel).getByRole('textbox', {name: zh['travel_pins.form.travel_notes_label']})
        expect(noteBox).toHaveValue('舊筆記')
        fireEvent.change(noteBox, {target: {value: '新筆記'}})
        fireEvent.click(within(panel).getByRole('button', {name: zh['travel_pins.form.save_button']}))

        await waitFor(async () => expect((await listQueued())[0].fields.note).toBe('新筆記'))
        expect((await listQueued())[0].fields.title).toBe('第一筆')
        panel = await screen.findByRole('dialog', {name: zh['travel_pins.offline.queue_title']})
        rows = within(panel).getAllByTestId('pending-entry')

        fireEvent.click(within(rows[1]).getByRole('button', {name: zh['travel_pins.offline.delete_entry']}))
        panel = await screen.findByRole('dialog', {name: zh['travel_pins.offline.delete_title']})
        expect(panel).toHaveTextContent('第二筆')
        fireEvent.click(within(panel).getByRole('button', {name: zh['travel_pins.offline.delete_confirm']}))

        await waitFor(async () => expect(await listQueued()).toHaveLength(1))
        expect((await listQueued())[0].fields.title).toBe('第一筆')
        expect(await pendingBar()).toHaveTextContent('還有 1 筆沒送出')
        expect(backend.creates).toHaveLength(0)
    })

    it('刪除前的確認按取消:回到清單,那一筆還在', async () => {
        setOnline(false)
        await queue({n: 1})
        renderPage()
        fireEvent.click(within(await pendingBar()).getByRole('button', {name: /還有 1 筆沒送出/}))
        const panel = await sheet()
        fireEvent.click(within(panel).getByRole('button', {name: zh['travel_pins.offline.delete_entry']}))
        fireEvent.click(within(await screen.findByRole('dialog', {name: zh['travel_pins.offline.delete_title']}))
            .getByRole('button', {name: zh['travel_pins.offline.delete_cancel']}))

        expect(await screen.findByRole('dialog', {name: zh['travel_pins.offline.queue_title']})).toBeInTheDocument()
        expect(await listQueued()).toHaveLength(1)
    })

    it('沒有排隊的東西時不顯示', async () => {
        renderPage()
        await screen.findByTestId('travel-pins-page')
        await waitFor(() => expect(useOfflineQueueStore.getState().loaded).toBe(true))
        expect(screen.queryByTestId('pending-queue-bar')).toBeNull()
    })
})

describe('補送(驗收第 4、6、7 條)', () => {
    it('由離線變上線:照記下的先後各送出一次新增,帶排隊時產生的識別碼,送成功才清掉', async () => {
        setOnline(false)
        const first = await queue({n: 1, fields: {title: '早'}, queuedAt: '2026-12-14T01:00:00.000Z', photos: [{file: jpeg('a.jpg', [1])}]})
        const second = await queue({n: 2, fields: {title: '晚'}, queuedAt: '2026-12-14T02:00:00.000Z'})
        renderPage()
        await pendingBar()
        expect(backend.creates).toHaveLength(0)

        act(() => setOnline(true))

        await waitFor(() => expect(screen.queryByTestId('pending-queue-bar')).toBeNull())
        expect(backend.creates.map((body) => [body.title, body.client_ref])).toEqual([['早', first.id], ['晚', second.id]])
        expect(backend.creates[0].photoFiles).toHaveLength(1)
        expect(await listQueued()).toEqual([])
    })

    it('有網路時一打開就補送:送出期間「還有 N 筆沒送出」與送出中照樣看得到,每送完一筆數字跟著減', async () => {
        const gates = []
        server.use(http.post('*/travel-pins', async ({request}) => {
            const body = await readCreate(request)
            backend.creates.push(body)
            await new Promise((resolve) => gates.push(resolve))
            return HttpResponse.json({data: apiPin(backend.nextId++, {title: body.title})}, {status: 201})
        }))
        await queue({n: 1, queuedAt: '2026-12-14T01:00:00.000Z'})
        await queue({n: 2, queuedAt: '2026-12-14T02:00:00.000Z'})
        renderPage()

        await waitFor(() => expect(backend.creates).toHaveLength(1))
        const bar = await pendingBar()
        expect(bar).toHaveTextContent('還有 2 筆沒送出')
        expect(within(bar).getByRole('button', {name: zh['travel_pins.offline.sending']})).toHaveAttribute('aria-busy', 'true')

        gates.shift()()
        await waitFor(() => expect(backend.creates).toHaveLength(2))
        await waitFor(async () => expect(await pendingBar()).toHaveTextContent('還有 1 筆沒送出'))
        gates.shift()()
        await waitFor(() => expect(screen.queryByTestId('pending-queue-bar')).toBeNull())
    })

    describe('補送與使用者同時動到同一筆', () => {
        const holdPosts = () => {
            const gates = []
            server.use(http.post('*/travel-pins', async ({request}) => {
                const body = await readCreate(request)
                backend.creates.push(body)
                await new Promise((resolve) => gates.push(resolve))
                const pin = apiPin(backend.nextId++, {title: body.title, note: body.note, client_ref: body.client_ref})
                backend.pins.push(pin)
                return HttpResponse.json({data: pin}, {status: 201})
            }))
            return gates
        }
        const openList = async () => {
            fireEvent.click(within(await pendingBar()).getByRole('button', {name: /筆沒送出/}))
            return screen.findByTestId('pending-queue-list')
        }
        const rowOf = (list, title) => within(list).getAllByTestId('pending-entry').find((row) => row.textContent.includes(title))

        afterEach(() => releaseReads())

        it('補送正從裝置讀那一筆時按它的修改與刪除:表單與刪除確認都不打開,讀完照常送出、只送一次', async () => {
            readGate.hold = true
            readGate.calls = 0
            await queue({n: 1, fields: {title: '讀取中的那筆'}, queuedAt: '2026-12-14T01:00:00.000Z'})
            renderPage()
            await waitFor(() => expect(readGate.calls).toBe(1))

            const row = rowOf(await openList(), '讀取中的那筆')
            fireEvent.click(within(row).getByRole('button', {name: zh['travel_pins.offline.edit_entry']}))
            fireEvent.click(within(row).getByRole('button', {name: zh['travel_pins.offline.delete_entry']}))
            expect(useModalStore.getState().activeModal).toBe('pending')
            expect(useModalStore.getState().modalData?.pendingDelete ?? null).toBeNull()
            expect(screen.queryByRole('dialog', {name: zh['travel_pins.offline.edit_queued_title']})).toBeNull()

            releaseReads()
            await waitFor(() => expect(screen.queryByTestId('pending-queue-bar')).toBeNull())
            expect(backend.creates.map((body) => body.title)).toEqual(['讀取中的那筆'])
        })

        it('補送正從裝置讀那一筆時它的修改表單被打開:讀完不送它;存檔後送出的是改過的內容,只送一次', async () => {
            readGate.hold = true
            readGate.calls = 0
            const entry = await queue({n: 1, fields: {title: '要改的', note: '舊筆記'}, queuedAt: '2026-12-14T01:00:00.000Z'})
            renderPage()
            await waitFor(() => expect(readGate.calls).toBe(1))
            act(() => useModalStore.getState().openModal('form', {queued: entry}))
            const form = await screen.findByRole('dialog', {name: zh['travel_pins.offline.edit_queued_title']})

            releaseReads()
            await waitFor(() => expect(useOfflineQueueStore.getState().sending).toBe(false))
            expect(backend.creates).toEqual([])

            fireEvent.change(within(form).getByRole('textbox', {name: zh['travel_pins.form.travel_notes_label']}), {target: {value: '新筆記'}})
            fireEvent.click(within(form).getByRole('button', {name: zh['travel_pins.form.save_button']}))
            await waitFor(() => expect(backend.creates).toHaveLength(1))
            expect(backend.creates[0]).toEqual(expect.objectContaining({title: '要改的', note: '新筆記', client_ref: entry.id}))
            await waitFor(() => expect(screen.queryByTestId('pending-queue-bar')).toBeNull())
            expect(backend.creates).toHaveLength(1)
        })

        it('補送正從裝置讀那一筆時它的刪除確認被打開:讀完不送它;確認刪掉後永遠不會送出', async () => {
            readGate.hold = true
            readGate.calls = 0
            const entry = await queue({n: 1, fields: {title: '要刪的'}, queuedAt: '2026-12-14T01:00:00.000Z'})
            renderPage()
            await waitFor(() => expect(readGate.calls).toBe(1))
            act(() => useModalStore.getState().openModal('pending', {pendingDelete: entry}))
            await screen.findByRole('dialog', {name: zh['travel_pins.offline.delete_title']})

            releaseReads()
            await waitFor(() => expect(useOfflineQueueStore.getState().sending).toBe(false))
            expect(backend.creates).toEqual([])

            fireEvent.click(screen.getByRole('button', {name: zh['travel_pins.offline.delete_confirm']}))
            await waitFor(async () => expect(await listQueued()).toEqual([]))
            await act(async () => { await useOfflineQueueStore.getState().sendNow() })
            expect(backend.creates).toEqual([])
        })

        it('正在送出的那一筆:清單上標著送出中,修改與刪除按不了;搜尋結果裡也點不開', async () => {
            const gates = holdPosts()
            await queue({n: 1, fields: {title: '送出中的那筆'}, queuedAt: '2026-12-14T01:00:00.000Z'})
            await queue({n: 2, fields: {title: '排在後面的'}, queuedAt: '2026-12-14T02:00:00.000Z'})
            renderPage()
            await waitFor(() => expect(backend.creates).toHaveLength(1))

            const list = await openList()
            const busy = rowOf(list, '送出中的那筆')
            expect(busy).toHaveTextContent(zh['travel_pins.offline.entry_sending'])
            expect(within(busy).getByRole('button', {name: zh['travel_pins.offline.edit_entry']})).toBeDisabled()
            expect(within(busy).getByRole('button', {name: zh['travel_pins.offline.delete_entry']})).toBeDisabled()
            const waiting = rowOf(list, '排在後面的')
            expect(within(waiting).getByRole('button', {name: zh['travel_pins.offline.edit_entry']})).toBeEnabled()
            act(() => useModalStore.getState().closeModal())

            fireEvent.change(screen.getByRole('textbox', {name: zh['travel_pins.search.placeholder']}), {target: {value: '送出中'}})
            expect(within(await screen.findByTestId('search-section-footprints')).getByTestId('search-footprint-queued')).toBeDisabled()

            gates.shift()()
            await waitFor(() => expect(backend.creates).toHaveLength(2))
            gates.shift()()
            await waitFor(() => expect(screen.queryByTestId('pending-queue-bar')).toBeNull())
        })

        it('補送途中打開排在後面那一筆來改:這一輪不送它;存檔後送出的是改過的內容,只送一次', async () => {
            const gates = holdPosts()
            await queue({n: 1, fields: {title: '先送的'}, queuedAt: '2026-12-14T01:00:00.000Z'})
            const later = await queue({n: 2, fields: {title: '後送的', note: '舊筆記'}, queuedAt: '2026-12-14T02:00:00.000Z'})
            renderPage()
            await waitFor(() => expect(backend.creates).toHaveLength(1))

            fireEvent.click(within(rowOf(await openList(), '後送的')).getByRole('button', {name: zh['travel_pins.offline.edit_entry']}))
            const form = await screen.findByRole('dialog', {name: zh['travel_pins.offline.edit_queued_title']})
            gates.shift()()
            await waitFor(() => expect(useOfflineQueueStore.getState().sending).toBe(false))
            expect(backend.creates.map((body) => body.title)).toEqual(['先送的'])

            fireEvent.change(within(form).getByRole('textbox', {name: zh['travel_pins.form.travel_notes_label']}), {target: {value: '新筆記'}})
            fireEvent.click(within(form).getByRole('button', {name: zh['travel_pins.form.save_button']}))
            await waitFor(() => expect(backend.creates).toHaveLength(2))
            expect(backend.creates[1]).toEqual(expect.objectContaining({title: '後送的', note: '新筆記', client_ref: later.id}))
            gates.shift()()
            await waitFor(() => expect(screen.queryByTestId('pending-queue-bar')).toBeNull())
            expect(backend.pins.filter((pin) => pin.client_ref === later.id)).toHaveLength(1)
        })

        it('補送途中對排在後面那一筆按刪除:等確認的時候不送它;確認刪掉後它永遠不會送出', async () => {
            const gates = holdPosts()
            await queue({n: 1, fields: {title: '先送的'}, queuedAt: '2026-12-14T01:00:00.000Z'})
            await queue({n: 2, fields: {title: '要刪的'}, queuedAt: '2026-12-14T02:00:00.000Z'})
            renderPage()
            await waitFor(() => expect(backend.creates).toHaveLength(1))

            fireEvent.click(within(rowOf(await openList(), '要刪的')).getByRole('button', {name: zh['travel_pins.offline.delete_entry']}))
            await screen.findByRole('dialog', {name: zh['travel_pins.offline.delete_title']})
            gates.shift()()
            await waitFor(() => expect(useOfflineQueueStore.getState().sending).toBe(false))
            expect(backend.creates.map((body) => body.title)).toEqual(['先送的'])

            fireEvent.click(screen.getByRole('button', {name: zh['travel_pins.offline.delete_confirm']}))
            await waitFor(async () => expect(await listQueued()).toEqual([]))
            await act(async () => { await useOfflineQueueStore.getState().sendNow() })
            await waitFor(() => expect(useOfflineQueueStore.getState().sending).toBe(false))
            expect(backend.creates.map((body) => body.title)).toEqual(['先送的'])
        })
    })

    it('頁面一打開就送;回到前景也送', async () => {
        await queue({n: 1})
        renderPage()
        await waitFor(() => expect(backend.creates).toHaveLength(1))

        await queue({n: 2})
        act(() => document.dispatchEvent(new Event('visibilitychange')))
        await waitFor(() => expect(backend.creates).toHaveLength(2))
    })

    it('按「現在送出」也會送;送出期間按鈕顯示進行中、不能再按', async () => {
        let release
        const gate = new Promise((resolve) => { release = resolve })
        let attempts = 0
        server.use(http.post('*/travel-pins', async ({request}) => {
            attempts += 1
            if (attempts === 1) return HttpResponse.error()
            backend.creates.push(await readCreate(request))
            await gate
            return HttpResponse.json({data: apiPin(5)}, {status: 201})
        }))
        await queue({n: 1})
        renderPage()
        const bar = await pendingBar()
        await waitFor(() => expect(attempts).toBe(1))
        await waitFor(() => expect(sendNowButton(bar)).toBeEnabled())

        fireEvent.click(sendNowButton(bar))

        const busy = await within(bar).findByRole('button', {name: zh['travel_pins.offline.sending']})
        expect(busy).toBeDisabled()
        expect(busy).toHaveAttribute('aria-busy', 'true')
        release()
        await waitFor(() => expect(screen.queryByTestId('pending-queue-bar')).toBeNull())
        expect(backend.creates).toHaveLength(1)
    })

    it('離線時「現在送出」不能按', async () => {
        setOnline(false)
        await queue({n: 1})
        renderPage()
        expect(sendNowButton(await pendingBar())).toBeDisabled()
    })

    it('標題是自動的日期時間:送成功後查到地名,再送一次把標題換成地名;使用者改過標題的那一筆不換', async () => {
        setOnline(false)
        await queue({n: 1, titleIsAuto: true, fields: {title: '2026-12-14 09:30'}, queuedAt: '2026-12-14T01:00:00.000Z'})
        await queue({n: 2, titleIsAuto: false, fields: {title: '自己取的'}, queuedAt: '2026-12-14T02:00:00.000Z'})
        renderPage()
        await pendingBar()
        act(() => setOnline(true))

        await waitFor(() => expect(backend.renames).toHaveLength(1))
        await waitFor(() => expect(backend.creates.map((body) => body.title)).toEqual(['2026-12-14 09:30', '自己取的']))
        expect(backend.renames[0]).toEqual({id: backend.pins[0].id, title: '清水寺附近'})
        await waitFor(() => expect(screen.queryByTestId('pending-queue-bar')).toBeNull())
        expect(backend.renames).toHaveLength(1)
    })

    it('排隊時改過標題:不再換成地名', async () => {
        setOnline(false)
        await queue({n: 1, titleIsAuto: true, fields: {title: '2026-12-14 09:30'}})
        renderPage()
        fireEvent.click(within(await pendingBar()).getByRole('button', {name: /還有 1 筆沒送出/}))
        fireEvent.click(within(await sheet()).getByRole('button', {name: zh['travel_pins.offline.edit_entry']}))
        const form = await screen.findByRole('dialog', {name: zh['travel_pins.offline.edit_queued_title']})
        fireEvent.click(within(form).getByRole('button', {name: zh['travel_pins.form.more']}))
        fireEvent.change(within(form).getByRole('textbox', {name: zh['travel_pins.form.title_label']}), {target: {value: '我的山'}})
        fireEvent.click(within(form).getByRole('button', {name: zh['travel_pins.form.save_button']}))
        await waitFor(async () => expect((await listQueued())[0].titleIsAuto).toBe(false))

        act(() => setOnline(true))
        await waitFor(() => expect(backend.creates).toHaveLength(1))
        await waitFor(() => expect(screen.queryByTestId('pending-queue-bar')).toBeNull())
        expect(backend.creates[0].title).toBe('我的山')
        expect(backend.renames).toEqual([])
    })

    it('第一筆送照片時失敗:那一筆整筆留著;再次補送成功後後端只有一個那樣的點、裝置清掉', async () => {
        backend.failCreate = (body, attempt) => (attempt === 1 ? 'error-before-save' : null)
        const entry = await queue({n: 1, photos: [{file: jpeg('a.jpg', [1, 2])}, {file: jpeg('b.jpg', [3])}]})
        renderPage()

        await waitFor(() => expect(backend.creates).toHaveLength(1))
        await waitFor(() => expect(useOfflineQueueStore.getState().sending).toBe(false))
        expect(await listQueued()).toHaveLength(1)
        expect(backend.pins).toHaveLength(0)
        expect(await pendingBar()).toHaveTextContent(zh['travel_pins.offline.send_failed'])

        fireEvent.click(sendNowButton(await pendingBar()))
        await waitFor(() => expect(screen.queryByTestId('pending-queue-bar')).toBeNull())
        expect(backend.pins.filter((pin) => pin.client_ref === entry.id)).toHaveLength(1)
        expect(backend.creates[1].photoFiles).toHaveLength(2)
        expect(await listQueued()).toEqual([])
    })

    it('後端已建好但回應沒收到:那一筆留著、帶著同一個識別碼;再次補送送的是同一個識別碼,後端只有一個點,成功後清掉', async () => {
        backend.failCreate = (body, attempt) => (attempt === 1 ? 'lost-response' : null)
        const entry = await queue({n: 1, photos: [{file: jpeg('a.jpg', [7])}]})
        renderPage()

        await waitFor(() => expect(backend.creates).toHaveLength(1))
        await waitFor(() => expect(useOfflineQueueStore.getState().sending).toBe(false))
        const [kept] = await listQueued()
        expect(kept.id).toBe(entry.id)
        expect(backend.pins).toHaveLength(1)

        fireEvent.click(sendNowButton(await pendingBar()))
        await waitFor(() => expect(screen.queryByTestId('pending-queue-bar')).toBeNull())
        expect(backend.creates.map((body) => body.client_ref)).toEqual([entry.id, entry.id])
        expect(backend.pins).toHaveLength(1)
        expect(await listQueued()).toEqual([])
    })
})

describe('補送時後端說資料不對', () => {
    it('第一筆回 422:那一筆留著、清單上寫出原因;第二筆照送', async () => {
        server.use(http.post('*/travel-pins', async ({request}) => {
            const body = await readCreate(request)
            backend.creates.push(body)
            if (body.title === '壞的') return HttpResponse.json({message: 'The note field is too long.', errors: {note: ['The note field is too long.']}}, {status: 422})
            const pin = apiPin(backend.nextId++, {title: body.title, client_ref: body.client_ref})
            backend.pins.push(pin)
            return HttpResponse.json({data: pin}, {status: 201})
        }))
        await queue({n: 1, fields: {title: '壞的'}, queuedAt: '2026-12-14T01:00:00.000Z'})
        await queue({n: 2, fields: {title: '好的'}, queuedAt: '2026-12-14T02:00:00.000Z'})
        renderPage()

        await waitFor(() => expect(backend.creates).toHaveLength(2))
        await waitFor(async () => expect((await listQueued()).map((entry) => entry.fields.title)).toEqual(['壞的']))
        expect(backend.pins.map((pin) => pin.title)).toEqual(['好的'])
        fireEvent.click(within(await pendingBar()).getByRole('button', {name: /還有 1 筆沒送出/}))
        expect(within(await sheet()).getByTestId('pending-entry')).toHaveTextContent('The note field is too long.')
    })
})

describe('補送時登入過期(驗收第 8 條)', () => {
    it('後端回 401:筆數不變、看得到重新登入的說明;登入後再觸發會送出', async () => {
        backend.failCreate = (body, attempt) => (attempt === 1 ? 'unauthenticated' : null)
        await putQueued({...(await queue({n: 1})), error: 'server'})
        await queue({n: 2, queuedAt: new Date(Date.now() + 1000).toISOString()})
        renderPage()

        expect(await screen.findByText(zh['travel_pins.offline.login_needed'])).toBeInTheDocument()
        await waitFor(() => expect(useOfflineQueueStore.getState().sending).toBe(false))
        expect(screen.queryByText(zh['travel_pins.offline.send_failed'])).toBeNull()
        expect(await listQueued()).toHaveLength(2)
        expect(backend.creates).toHaveLength(1)
        expect(useAuthStore.getState().isLoggedIn).toBe(false)

        act(() => useAuthStore.setState({isLoggedIn: true}))
        await waitFor(() => expect(screen.queryByTestId('pending-queue-bar')).toBeNull())
        expect(backend.creates).toHaveLength(3)
        expect(await listQueued()).toEqual([])
    })
})

describe('排隊過久的提醒(驗收第 9 條)', () => {
    const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()

    it(`四天前排隊的:看得到提醒(門檻 ${STALE_AFTER_DAYS} 天)`, async () => {
        setOnline(false)
        await queue({n: 1, queuedAt: daysAgo(4)})
        renderPage()
        expect(await screen.findByTestId('pending-stale-warning')).toHaveTextContent('有 1 筆已經放超過 3 天了')
    })

    it('一天前排隊的:沒有提醒', async () => {
        setOnline(false)
        await queue({n: 1, queuedAt: daysAgo(1)})
        renderPage()
        await pendingBar()
        expect(screen.queryByTestId('pending-stale-warning')).toBeNull()
    })
})

describe('離線時看得到、搜得到上次載入過的足跡(驗收第 10 條)', () => {
    it('線上載入三個點,離線重新打開:清單仍三則,點開看得到筆記與媒體無法載入的說明;搜得到、沒有地名區', async () => {
        mockViewport('desktop')
        backend.pins = [
            apiPin(1, {title: '金閣寺', photo_url: 'https://cdn.test/1.jpg', photos: [{id: 1, url: 'https://cdn.test/1.jpg'}],
                voice_notes: [{id: 1, url: 'https://cdn.test/1.m4a', duration: 3}], videos: [{url: 'https://youtu.be/abcdefghijk', youtube_id: 'abcdefghijk'}]}),
            apiPin(2, {title: '銀閣寺'}),
            apiPin(3, {title: '伏見稻荷'}),
        ]
        const online = renderPage()
        const listItems = () => document.querySelectorAll('[data-testid="travel-pins-list"] li[data-pin-id]')
        await waitFor(() => expect(listItems()).toHaveLength(3))
        await waitFor(async () => expect(await (await import('../../../offline/travelPinsDb')).loadSnapshot('pins:admin')).toHaveLength(3))
        online.unmount()

        setOnline(false)
        const geocode = vi.fn()
        server.use(
            http.get('*/travel-pins', () => HttpResponse.error()),
            http.get('*/travel-trips', () => HttpResponse.error()),
            http.get('*/travel-pins/:id/share-link', () => HttpResponse.error()),
            http.get('https://api.mapbox.com/geocoding/*', () => {
                geocode()
                return HttpResponse.json({features: [{id: 'place.1', text: '金閣寺町', place_name: '金閣寺町'}]})
            }),
        )
        renderPage()
        await waitFor(() => expect(listItems()).toHaveLength(3))
        expect(document.querySelector('[data-pin-id="1"] [data-testid="pin-list-thumb"]')).toBeNull()

        act(() => useModalStore.getState().openModal('display', {pinId: 1}))
        const panel = await sheet()
        expect(panel).toHaveTextContent('note of pin 1')
        expect(within(panel).getByText(zh['travel_pins.offline.photos_unavailable'])).toBeInTheDocument()
        expect(within(panel).getByText(zh['travel_pins.offline.voice_unavailable'])).toBeInTheDocument()
        expect(within(panel).getByText(zh['travel_pins.offline.videos_unavailable'])).toBeInTheDocument()
        expect(within(panel).queryByRole('img')).toBeNull()
        expect(within(panel).queryByText(zh['travel_pins.share.title'])).toBeNull()
        act(() => useModalStore.getState().closeModal())

        fireEvent.change(screen.getByRole('textbox', {name: zh['travel_pins.search.placeholder']}), {target: {value: '金閣'}})
        expect(await screen.findByTestId('search-section-footprints')).toHaveTextContent('金閣寺')
        await new Promise((resolve) => setTimeout(resolve, 400))
        expect(screen.queryByTestId('search-section-places')).toBeNull()
        expect(geocode).not.toHaveBeenCalled()
    })

    it('離線時還沒送出的那幾筆也搜得到,標著還沒送出;點了打開那一筆', async () => {
        setOnline(false)
        await queue({n: 1, fields: {title: '山頂茶屋', note: '霧很大'}})
        renderPage()
        await pendingBar()

        fireEvent.change(screen.getByRole('textbox', {name: zh['travel_pins.search.placeholder']}), {target: {value: '茶屋'}})
        const section = await screen.findByTestId('search-section-footprints')
        const row = within(section).getByTestId('search-footprint-queued')
        expect(row).toHaveTextContent('山頂茶屋')
        expect(row).toHaveTextContent(zh['travel_pins.offline.search_queued'])
        expect(clickablesMissingAppFeel(section)).toEqual([])

        fireEvent.click(row)
        const form = await screen.findByRole('dialog', {name: zh['travel_pins.offline.edit_queued_title']})
        expect(within(form).getByRole('textbox', {name: zh['travel_pins.form.travel_notes_label']})).toHaveValue('霧很大')
    })

    it('離線時搜尋結果與清單的照片位置不載遠端的圖,寫著離線;有網路時照常是縮圖', async () => {
        mockViewport('desktop')
        backend.pins = [apiPin(1, {title: '金閣寺', photo_url: 'https://cdn.test/1.jpg', photos: [{id: 1, url: 'https://cdn.test/1.jpg'}]})]
        const online = renderPage()
        await waitFor(() => expect(document.querySelector('[data-pin-id="1"] [data-testid="pin-list-thumb"]')).not.toBeNull())
        fireEvent.change(screen.getByRole('textbox', {name: zh['travel_pins.search.placeholder']}), {target: {value: '金閣'}})
        expect(within(await screen.findByTestId('search-section-footprints')).getByTestId('search-footprint-pin').querySelector('img')).not.toBeNull()
        await waitFor(async () => expect(await (await import('../../../offline/travelPinsDb')).loadSnapshot('pins:admin')).toHaveLength(1))
        online.unmount()

        setOnline(false)
        server.use(http.get('*/travel-pins', () => HttpResponse.error()), http.get('*/travel-trips', () => HttpResponse.error()))
        renderPage()
        const item = await waitFor(() => {
            const el = document.querySelector('[data-testid="travel-pins-list"] li[data-pin-id="1"]')
            expect(el).not.toBeNull()
            return el
        })
        expect(item.querySelector('img')).toBeNull()
        expect(within(item).getByTestId('offline-photo-thumb')).toHaveTextContent(zh['travel_pins.offline.photo_offline_short'])
        expect(within(item).getByText(zh['travel_pins.offline.photos_unavailable'])).toBeInTheDocument()

        fireEvent.change(screen.getByRole('textbox', {name: zh['travel_pins.search.placeholder']}), {target: {value: '金閣'}})
        const row = within(await screen.findByTestId('search-section-footprints')).getByTestId('search-footprint-pin')
        expect(row.querySelector('img')).toBeNull()
        expect(within(row).getByTestId('offline-photo-thumb')).toHaveTextContent(zh['travel_pins.offline.photo_offline_short'])
        expect(within(row).getByText(zh['travel_pins.offline.photos_unavailable'])).toBeInTheDocument()
    })

    it('登出後不留管理者那一份:離線的訪客讀不到只有自己看的點', async () => {
        mockViewport('desktop')
        backend.pins = [apiPin(1, {title: '私人的'})]
        renderPage()
        await waitFor(async () => expect(await (await import('../../../offline/travelPinsDb')).loadSnapshot('pins:admin')).toHaveLength(1))
        act(() => useAuthStore.setState({isLoggedIn: false}))
        await waitFor(async () => expect(await (await import('../../../offline/travelPinsDb')).loadSnapshot('pins:admin')).toBeNull())
    })
})

describe('離線時修改或刪除已經在網站上的點(驗收第 11 條)', () => {
    const existing = {...apiPin(7, {title: '原本的'}), coordinates: [135.75, 34.98]}

    it('修改後按儲存:顯示需要網路、不排隊、表單內容還在', async () => {
        setOnline(false)
        renderPage()
        act(() => useModalStore.getState().openModal('form', {pin: existing, pinId: 7}))
        const form = await sheet()
        const noteBox = within(form).getByRole('textbox', {name: zh['travel_pins.form.travel_notes_label']})
        fireEvent.change(noteBox, {target: {value: '改過的筆記'}})
        fireEvent.click(within(form).getByRole('button', {name: zh['travel_pins.form.update_button']}))

        expect(await within(form).findByRole('alert')).toHaveTextContent(zh['travel_pins.offline.needs_network_edit'])
        expect(noteBox).toHaveValue('改過的筆記')
        expect(await listQueued()).toEqual([])
        expect(backend.renames).toEqual([])
    })

    it('刪除:顯示需要網路、面板留著', async () => {
        const deletes = vi.fn()
        server.use(http.delete('*/travel-pins/:id', () => {
            deletes()
            return new HttpResponse(null, {status: 204})
        }))
        setOnline(false)
        renderPage()
        act(() => useModalStore.getState().openModal('delete', {pin: existing, pinId: 7}))
        const panel = await sheet()
        fireEvent.click(within(panel).getByRole('button', {name: zh['travel_pins.delete_modal.delete_forever_button']}))

        expect(await within(panel).findByRole('alert')).toHaveTextContent(zh['travel_pins.offline.needs_network_delete'])
        expect(useModalStore.getState().activeModal).toBe('delete')
        expect(deletes).not.toHaveBeenCalled()
    })
})

describe('提醒加到主畫面(驗收第 12 條)', () => {
    it('瀏覽器分頁且登入:看得到;關掉後重新打開不再出現', async () => {
        const first = renderPage()
        const hint = await screen.findByTestId('install-hint')
        expect(hint).toHaveTextContent(zh['travel_pins.offline.install_hint'])
        fireEvent.click(within(hint).getByRole('button', {name: zh['travel_pins.offline.install_hint_dismiss']}))
        expect(screen.queryByTestId('install-hint')).toBeNull()
        first.unmount()

        renderPage()
        await screen.findByTestId('travel-pins-page')
        expect(screen.queryByTestId('install-hint')).toBeNull()
    })

    it('從主畫面打開時不出現', async () => {
        Object.defineProperty(navigator, 'standalone', {value: true, configurable: true})
        renderPage()
        await screen.findByTestId('travel-pins-page')
        expect(screen.queryByTestId('install-hint')).toBeNull()
    })

    it('沒登入時不出現', async () => {
        useAuthStore.setState({isLoggedIn: false})
        renderPage()
        await screen.findByTestId('travel-pins-page')
        expect(screen.queryByTestId('install-hint')).toBeNull()
    })
})

describe('這一塊每顆按鈕的手機 App 手感', () => {
    it('需要重新登入時的待送出那一條、待送出清單、刪除確認:按下、滑鼠移上、Tab 焦點、44px 都有', async () => {
        backend.failCreate = () => 'unauthenticated'
        await queue({n: 1, queuedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()})
        renderPage()
        await screen.findByText(zh['travel_pins.offline.login_needed'])
        expect(clickablesMissingAppFeel(await pendingBar())).toEqual([])

        fireEvent.click(within(await pendingBar()).getByRole('button', {name: /還有 1 筆沒送出/}))
        const panel = await sheet()
        expect(clickablesMissingAppFeel(within(panel).getByTestId('pending-queue-list'))).toEqual([])
        fireEvent.click(within(panel).getByRole('button', {name: zh['travel_pins.offline.delete_entry']}))
        const confirm = await screen.findByRole('dialog', {name: zh['travel_pins.offline.delete_title']})
        expect(clickablesMissingAppFeel(confirm, {skip: (el) => el.getAttribute('aria-label') === zh['common.close']})).toEqual([])
    })

    it('離線時的待送出那一條(現在送出停用)與加到主畫面的提醒', async () => {
        setOnline(false)
        await queue({n: 1})
        renderPage()
        expect(clickablesMissingAppFeel(await pendingBar())).toEqual([])
        expect(clickablesMissingAppFeel(await screen.findByTestId('install-hint'))).toEqual([])
    })
})

describe('中英翻譯(驗收第 15 條)', () => {
    const offlineKeys = Object.keys(zh).filter((key) => key.startsWith('travel_pins.offline.'))

    it('這一塊的每個字串鍵兩份翻譯檔都有', () => {
        expect(offlineKeys.length).toBeGreaterThan(20)
        expect(offlineKeys.filter((key) => !(key in en))).toEqual([])
        expect(Object.keys(en).filter((key) => key.startsWith('travel_pins.offline.') && !(key in zh))).toEqual([])
    })

    it('英文介面離線、有排隊與過久的:畫面上沒有未翻譯的鍵名', async () => {
        setOnline(false)
        await queue({n: 1, queuedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()})
        renderPage({locale: 'en'})
        const bar = await pendingBar()
        expect(bar).toHaveTextContent('1 pin not sent yet')
        fireEvent.click(within(bar).getByRole('button', {name: /not sent yet/}))
        await sheet()
        expect(document.body.textContent).not.toMatch(/travel_pins\.\w+/)
    })
})
