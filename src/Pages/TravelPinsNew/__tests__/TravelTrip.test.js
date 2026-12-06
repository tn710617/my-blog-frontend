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
import {useAuthStore} from '../../../stores'
import {TRIP_CARRY_OVER_DAYS, carryOverTripId} from '../utils/tripCarryOver'

// 測試裡的「今天」釘在 2027-04-10,十四天的邊界才算得準。
const TODAY = '2027-04-10'
const daysBefore = (n) => {
    const d = new Date(`${TODAY}T12:00:00Z`)
    d.setUTCDate(d.getUTCDate() - n)
    return d.toISOString().slice(0, 10)
}

const KYOTO = {id: 4, name: '2027 春 京都', started_on: '2027-04-01', ended_on: '2027-04-07'}
const OSAKA = {id: 5, name: '大阪', started_on: null, ended_on: null}

const apiPin = (id, {trip = null, visited_at = '2027-04-01', created_at = '2027-04-01T00:00:00Z'} = {}) => ({
    id, title: `Pin ${id}`, note: 'nice', visited_at, latitude: '34.98', longitude: '135.75',
    photo_url: null, visibility: 'public', travel_trip: trip ? {id: trip.id, name: trip.name} : null,
    created_at, updated_at: created_at,
})
const asFrontendPin = (p) => ({...p, coordinates: [Number(p.longitude), Number(p.latitude)]})

const NEW_KEYS = [
    'travel_pins.trip.label',
    'travel_pins.trip.none',
    'travel_pins.trip.search_placeholder',
    'travel_pins.trip.create_option',
    'travel_pins.trip.new_badge',
    'travel_pins.trip.carried_over',
    'travel_pins.trip.rename',
    'travel_pins.trip.rename_save',
    'travel_pins.trip.rename_cancel',
    'travel_pins.trip.delete',
    'travel_pins.trip.no_dates',
    'travel_pins.trip.delete_title',
    'travel_pins.trip.delete_subtitle',
    'travel_pins.trip.delete_pins_stay',
    'travel_pins.trip.delete_cancel',
    'travel_pins.trip.delete_confirm',
    'travel_pins.trip.toast_create_error',
    'travel_pins.trip.toast_rename_error',
    'travel_pins.trip.toast_delete_error',
    'travel_pins.trip.toast_deleted',
]

let pins
let trips
let writes

const renderPage = ({locale = 'zh-TW', timeZone} = {}) => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    return render(
        <QueryClientProvider client={queryClient}>
            <IntlProvider locale={locale} timeZone={timeZone} messages={locale === 'en' ? en : zh}>
                <BrowserRouter>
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

const openNewPinForm = async () => {
    renderPage()
    await waitFor(() => expect(writes.listedPins).toBe(true))
    const sheet = await openSheetAt('form', {draft: {coordinates: [121.5, 25.0]}})
    expandMore(sheet)
    await waitFor(() => expect(writes.listedTrips).toBe(true))
    return sheet
}

// 旅程欄跟標題、日期、可見性一起收在表單預設收合的「更多」裡(決策 24vsz-1 第 3 點)
const expandMore = (sheet) => fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.more']}))

const tripToggle = (sheet) => within(sheet).getByTestId('trip-field-toggle')

beforeEach(() => {
    vi.useFakeTimers({toFake: ['Date'], now: new Date(`${TODAY}T08:00:00Z`)})
    pins = [apiPin(7)]
    trips = [KYOTO, OSAKA]
    writes = {calls: [], listedPins: false, listedTrips: false}
    window.history.replaceState(null, '', '/travel-pins-new')
    server.use(
        http.get('*/travel-pins', () => {
            writes.listedPins = true
            return HttpResponse.json({data: pins})
        }),
        http.get('*/travel-trips', () => {
            writes.listedTrips = true
            return HttpResponse.json({data: trips})
        }),
        http.post('*/travel-trips', async ({request}) => {
            const body = await request.json()
            writes.calls.push({method: 'POST', path: 'travel-trips', body})
            return HttpResponse.json({data: {id: 11, name: body.name, started_on: null, ended_on: null}}, {status: 201})
        }),
        http.patch('*/travel-trips/:id', async ({request, params}) => {
            const body = await request.json()
            writes.calls.push({method: 'PATCH', path: `travel-trips/${params.id}`, body})
            return HttpResponse.json({data: {...trips.find((t) => String(t.id) === params.id), name: body.name}})
        }),
        http.delete('*/travel-trips/:id', ({params}) => {
            writes.calls.push({method: 'DELETE', path: `travel-trips/${params.id}`})
            return new HttpResponse(null, {status: 204})
        }),
        http.post('*/travel-pins', async ({request}) => {
            const body = await request.json()
            writes.calls.push({method: 'POST', path: 'travel-pins', body})
            return HttpResponse.json({data: apiPin(9)}, {status: 201})
        }),
        http.put('*/travel-pins/:id', async ({request, params}) => {
            const body = await request.json()
            writes.calls.push({method: 'PUT', path: `travel-pins/${params.id}`, body})
            return HttpResponse.json({data: apiPin(Number(params.id))})
        }),
    )
    useAuthStore.setState({isLoggedIn: true})
    useModalStore.setState({activeModal: null, modalData: null})
    mockViewport('mobile')
})

afterEach(() => {
    act(() => useModalStore.getState().closeModal())
    resetViewport()
    vi.useRealTimers()
})

describe('表單的旅程欄(決策 24vsz-1 第 16 點)', () => {
    it('旅程欄在「更多」裡:沒展開時不在畫面上', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {draft: {coordinates: [121.5, 25.0]}})
        expect(within(sheet).queryByTestId('trip-field-toggle')).not.toBeInTheDocument()

        expandMore(sheet)
        expect(within(within(sheet).getByRole('button', {name: zh['travel_pins.form.more']}).parentElement).getByTestId('trip-field-toggle')).toBeInTheDocument()
    })

    it('打一個不存在的名字後儲存:先建立旅程,再以那一趟送出地圖點', async () => {
        const sheet = await openNewPinForm()
        fireEvent.change(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder']), {target: {value: 'Kiyomizu'}})

        fireEvent.click(tripToggle(sheet))
        fireEvent.change(within(sheet).getByPlaceholderText(zh['travel_pins.trip.search_placeholder']), {target: {value: '2027 夏 北海道'}})
        fireEvent.click(within(sheet).getByRole('button', {name: /2027 夏 北海道/}))
        expect(tripToggle(sheet)).toHaveTextContent('2027 夏 北海道')

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']}))

        await waitFor(() => expect(writes.calls).toHaveLength(2))
        expect(writes.calls[0]).toEqual({method: 'POST', path: 'travel-trips', body: {name: '2027 夏 北海道'}})
        expect(writes.calls[1]).toMatchObject({method: 'POST', path: 'travel-pins', body: {title: 'Kiyomizu', travel_trip_id: 11}})
    })

    it('旅程建好了而地圖點送出失敗:再按一次儲存,不會再建一趟', async () => {
        let failPinOnce = true
        server.use(http.post('*/travel-pins', async ({request}) => {
            const body = await request.json()
            writes.calls.push({method: 'POST', path: 'travel-pins', body})
            if (failPinOnce) {
                failPinOnce = false
                return HttpResponse.json({message: 'boom'}, {status: 500})
            }
            return HttpResponse.json({data: apiPin(9)}, {status: 201})
        }))
        const sheet = await openNewPinForm()
        fireEvent.change(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder']), {target: {value: 'Otaru'}})
        fireEvent.click(tripToggle(sheet))
        fireEvent.change(within(sheet).getByPlaceholderText(zh['travel_pins.trip.search_placeholder']), {target: {value: '北海道'}})
        fireEvent.click(within(sheet).getByRole('button', {name: /建立「北海道」/}))
        const save = within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']})

        fireEvent.click(save)
        await waitFor(() => expect(writes.calls).toHaveLength(2))
        fireEvent.click(save)
        await waitFor(() => expect(writes.calls).toHaveLength(3))

        expect(writes.calls.map((c) => c.path)).toEqual(['travel-trips', 'travel-pins', 'travel-pins'])
        expect(writes.calls[2].body.travel_trip_id).toBe(11)
    })

    it('選既有的一趟後儲存,送出的點帶那一趟;選「不屬於任何一趟」送出 null', async () => {
        const sheet = await openNewPinForm()
        fireEvent.change(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder']), {target: {value: 'Dotonbori'}})

        fireEvent.click(tripToggle(sheet))
        fireEvent.click(within(sheet).getByRole('button', {name: new RegExp(OSAKA.name)}))
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']}))

        await waitFor(() => expect(writes.calls).toHaveLength(1))
        expect(writes.calls[0]).toMatchObject({method: 'POST', path: 'travel-pins', body: {travel_trip_id: OSAKA.id}})
    })

    it('編輯表單顯示那個點現在的旅程;改成不屬於任何一趟後儲存送出 null', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {pin: asFrontendPin(apiPin(7, {trip: KYOTO}))})
        expandMore(sheet)

        await waitFor(() => expect(tripToggle(sheet)).toHaveTextContent(KYOTO.name))
        fireEvent.click(tripToggle(sheet))
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.trip.none']}))
        expect(useModalStore.getState().modalData.dirty).toBe(true)
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']}))

        await waitFor(() => expect(writes.calls).toHaveLength(1))
        expect(writes.calls[0]).toMatchObject({method: 'PUT', path: 'travel-pins/7', body: {travel_trip_id: null}})
    })
})

describe('新點的旅程自動帶上一個點的那一趟(決策 24vsz-1 第 5 點)', () => {
    it('最近的點屬於一趟且是三天前:新增表單的旅程欄是那一趟,儲存時送出它', async () => {
        pins = [apiPin(1, {visited_at: daysBefore(20)}), apiPin(2, {trip: KYOTO, visited_at: daysBefore(3)})]
        const sheet = await openNewPinForm()

        expect(tripToggle(sheet)).toHaveTextContent(KYOTO.name)
        expect(within(sheet).getByText(zh['travel_pins.trip.carried_over'])).toBeInTheDocument()
        expect(useModalStore.getState().modalData.dirty).toBe(false)

        fireEvent.change(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder']), {target: {value: 'Gion'}})
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']}))
        await waitFor(() => expect(writes.calls).toHaveLength(1))
        expect(writes.calls[0].body.travel_trip_id).toBe(KYOTO.id)
    })

    it('最近的點是三十天前:旅程欄是「不屬於任何一趟」', async () => {
        pins = [apiPin(2, {trip: KYOTO, visited_at: daysBefore(30)})]
        const sheet = await openNewPinForm()

        expect(tripToggle(sheet)).toHaveTextContent(zh['travel_pins.trip.none'])
    })

    it('最近的點不屬於任何一趟:不帶(即使更早的點有旅程)', async () => {
        pins = [apiPin(1, {trip: KYOTO, visited_at: daysBefore(5)}), apiPin(2, {visited_at: daysBefore(1)})]
        const sheet = await openNewPinForm()

        expect(tripToggle(sheet)).toHaveTextContent(zh['travel_pins.trip.none'])
    })

    it('帶上之後可以改掉', async () => {
        pins = [apiPin(2, {trip: KYOTO, visited_at: daysBefore(3)})]
        const sheet = await openNewPinForm()

        fireEvent.click(tripToggle(sheet))
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.trip.none']}))
        fireEvent.change(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder']), {target: {value: 'Home'}})
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']}))

        await waitFor(() => expect(writes.calls).toHaveLength(1))
        expect(writes.calls[0].body.travel_trip_id).toBeNull()
    })

    it('十四天集中在一處:剛好十四天前還帶,十五天前不帶', () => {
        expect(TRIP_CARRY_OVER_DAYS).toBe(14)
        const today = new Date(`${TODAY}T08:00:00Z`)
        const pinOn = (visited_at) => [{id: 1, visited_at, travel_trip: {id: 4, name: 'x'}, created_at: '2027-01-01T00:00:00Z'}]

        expect(carryOverTripId(pinOn(daysBefore(14)), today)).toBe(4)
        expect(carryOverTripId(pinOn(daysBefore(15)), today)).toBeNull()
        expect(carryOverTripId([], today)).toBeNull()
    })

    it('未來的日期同一個算法:十四天後還帶,十五天後與三十天後不帶', () => {
        const today = new Date(`${TODAY}T08:00:00Z`)
        const pinOn = (visited_at) => [{id: 1, visited_at, travel_trip: {id: 4, name: 'x'}, created_at: '2027-01-01T00:00:00Z'}]

        expect(carryOverTripId(pinOn(daysBefore(-14)), today)).toBe(4)
        expect(carryOverTripId(pinOn(daysBefore(-15)), today)).toBeNull()
        expect(carryOverTripId(pinOn(daysBefore(-30)), today)).toBeNull()
    })
})

describe('在旅程欄裡改名、刪除(決策 24vsz-1 第 16 點)', () => {
    it('改名:在清單那一列改,送出新名字', async () => {
        const sheet = await openNewPinForm()
        fireEvent.click(tripToggle(sheet))

        const row = within(sheet).getByTestId(`trip-row-${OSAKA.id}`)
        fireEvent.click(within(row).getByRole('button', {name: zh['travel_pins.trip.rename']}))
        fireEvent.change(within(row).getByDisplayValue(OSAKA.name), {target: {value: '2027 春 大阪'}})
        fireEvent.click(within(row).getByRole('button', {name: zh['travel_pins.trip.rename_save']}))

        await waitFor(() => expect(writes.calls).toHaveLength(1))
        expect(writes.calls[0]).toEqual({method: 'PATCH', path: `travel-trips/${OSAKA.id}`, body: {name: '2027 春 大阪'}})
    })

    it('刪除:先出現確認面板並說明點會留著;按取消回到表單、沒有送出刪除', async () => {
        const sheet = await openNewPinForm()
        fireEvent.change(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder']), {target: {value: 'Keep me'}})
        fireEvent.click(tripToggle(sheet))
        fireEvent.click(within(within(sheet).getByTestId(`trip-row-${KYOTO.id}`)).getByRole('button', {name: zh['travel_pins.trip.delete']}))

        const confirm = await within(sheet).findByTestId('trip-delete-confirm')
        expect(confirm).toHaveTextContent(KYOTO.name)
        expect(confirm).toHaveTextContent(zh['travel_pins.trip.delete_pins_stay'])
        expect(screen.getAllByTestId('pin-sheet')).toHaveLength(1)

        fireEvent.click(within(confirm).getByRole('button', {name: zh['travel_pins.trip.delete_cancel']}))
        expect(within(sheet).queryByTestId('trip-delete-confirm')).not.toBeInTheDocument()
        expect(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder'])).toHaveValue('Keep me')
        expect(writes.calls).toHaveLength(0)
    })

    it('刪除:按確認才送出刪除;表單上選著的那一趟變回不屬於任何一趟', async () => {
        const sheet = await openNewPinForm()
        fireEvent.click(tripToggle(sheet))
        fireEvent.click(within(sheet).getByRole('button', {name: new RegExp(KYOTO.name)}))
        fireEvent.click(tripToggle(sheet))
        fireEvent.click(within(within(sheet).getByTestId(`trip-row-${KYOTO.id}`)).getByRole('button', {name: zh['travel_pins.trip.delete']}))

        const confirm = await within(sheet).findByTestId('trip-delete-confirm')
        trips = [OSAKA]
        fireEvent.click(within(confirm).getByRole('button', {name: zh['travel_pins.trip.delete_confirm']}))

        await waitFor(() => expect(writes.calls).toEqual([{method: 'DELETE', path: `travel-trips/${KYOTO.id}`}]))
        await waitFor(() => expect(within(sheet).queryByTestId('trip-delete-confirm')).not.toBeInTheDocument())
        expect(tripToggle(sheet)).toHaveTextContent(zh['travel_pins.trip.none'])
    })

    it('返回鍵在刪除確認上只退回表單', async () => {
        const sheet = await openNewPinForm()
        fireEvent.click(tripToggle(sheet))
        fireEvent.click(within(within(sheet).getByTestId(`trip-row-${KYOTO.id}`)).getByRole('button', {name: zh['travel_pins.trip.delete']}))
        await within(sheet).findByTestId('trip-delete-confirm')

        act(() => useModalStore.getState().stepBack())

        expect(within(sheet).queryByTestId('trip-delete-confirm')).not.toBeInTheDocument()
        expect(useModalStore.getState().activeModal).toBe('form')
        expect(writes.calls).toHaveLength(0)
    })
})

describe('手機 App 手感(決策 23vsz-1 第 3、6 點)', () => {
    it('旅程欄的每一顆按鈕:44px、按下有變化、滑鼠移上有回饋、Tab 焦點看得見(改名中的那一列也算)', async () => {
        const sheet = await openNewPinForm()
        fireEvent.click(tripToggle(sheet))
        const field = tripToggle(sheet).parentElement
        const search = within(sheet).getByPlaceholderText(zh['travel_pins.trip.search_placeholder'])
        expect(search).toHaveAttribute('inputmode', 'search') // 手機跳搜尋用的鍵盤(手機 App 體驗標準第 10 條)

        fireEvent.change(search, {target: {value: '新的一趟'}})
        expect(within(field).getByRole('button', {name: /新的一趟/})).toBeInTheDocument()
        expect(clickablesMissingAppFeel(field)).toEqual([])

        fireEvent.change(search, {target: {value: ''}})
        fireEvent.click(within(within(sheet).getByTestId(`trip-row-${OSAKA.id}`)).getByRole('button', {name: zh['travel_pins.trip.rename']}))
        expect(within(field).getByRole('button', {name: zh['travel_pins.trip.rename_save']})).toBeInTheDocument()
        expect(clickablesMissingAppFeel(field)).toEqual([])
    })
})

describe('地圖點內容上的旅程標示(決策 24vsz-1 第 15 點)', () => {
    it('屬於某一趟的點:看得到旅程名與起訖日期', async () => {
        pins = [apiPin(7, {trip: KYOTO})]
        renderPage()
        const sheet = await openSheetAt('display', {pinId: 7, pin: asFrontendPin(pins[0])})

        const line = await within(sheet).findByTestId('pin-trip-line')
        expect(line).toHaveTextContent(KYOTO.name)
        await waitFor(() => expect(line).toHaveTextContent('2027/4/1'))
        expect(line).toHaveTextContent('2027/4/7')
    })

    it('UTC 西側的裝置照樣顯示 API 給的那一天,點內容與旅程欄都是', async () => {
        pins = [apiPin(7, {trip: KYOTO})]
        renderPage({timeZone: 'America/Los_Angeles'})
        let sheet = await openSheetAt('display', {pinId: 7, pin: asFrontendPin(pins[0])})

        const line = await within(sheet).findByTestId('pin-trip-line')
        await waitFor(() => expect(line).toHaveTextContent('2027/4/1 – 2027/4/7'))

        sheet = await openSheetAt('form', {draft: {coordinates: [121.5, 25.0]}})
        expandMore(sheet)
        fireEvent.click(tripToggle(sheet))
        expect(within(sheet).getByTestId(`trip-row-${KYOTO.id}`)).toHaveTextContent('2027/4/1 – 2027/4/7')
    })

    it('不屬於任何一趟的點沒有這一行', async () => {
        renderPage()
        await waitFor(() => expect(writes.listedPins).toBe(true))
        const sheet = await openSheetAt('display', {pinId: 7, pin: asFrontendPin(apiPin(7))})

        expect(within(sheet).queryByTestId('pin-trip-line')).not.toBeInTheDocument()
    })

    it('訪客也看得到(那一趟對訪客可見時)', async () => {
        useAuthStore.setState({isLoggedIn: false})
        pins = [apiPin(7, {trip: KYOTO})]
        renderPage()
        const sheet = await openSheetAt('display', {pinId: 7, pin: asFrontendPin(pins[0])})

        expect(await within(sheet).findByTestId('pin-trip-line')).toHaveTextContent(KYOTO.name)
    })
})

describe('翻譯(工作區總覽〈跨專案契約〉多語系)', () => {
    it('兩份翻譯檔都有這張票新增的每一個鍵', () => {
        NEW_KEYS.forEach((key) => {
            expect(zh[key], key).toBeTruthy()
            expect(en[key], key).toBeTruthy()
        })
    })

    it('英文介面的旅程欄、刪除確認與點內容看不到未翻譯的鍵名', async () => {
        pins = [apiPin(7, {trip: KYOTO})]
        renderPage({locale: 'en'})

        let sheet = await openSheetAt('display', {pinId: 7, pin: asFrontendPin(pins[0])})
        await within(sheet).findByTestId('pin-trip-line')
        expect(sheet.textContent).not.toMatch(/travel_pins\.trip\./)

        sheet = await openSheetAt('form', {draft: {coordinates: [121.5, 25.0]}})
        fireEvent.click(within(sheet).getByRole('button', {name: en['travel_pins.form.more']}))
        fireEvent.click(tripToggle(sheet))
        fireEvent.change(within(sheet).getByPlaceholderText(en['travel_pins.trip.search_placeholder']), {target: {value: 'Hokkaido'}})
        expect(sheet.textContent).not.toMatch(/travel_pins\.trip\./)
        fireEvent.change(within(sheet).getByPlaceholderText(en['travel_pins.trip.search_placeholder']), {target: {value: ''}})
        fireEvent.click(within(within(sheet).getByTestId(`trip-row-${OSAKA.id}`)).getByRole('button', {name: en['travel_pins.trip.delete']}))
        const confirm = await within(sheet).findByTestId('trip-delete-confirm')
        expect(confirm.textContent).not.toMatch(/travel_pins\.trip\./)
        expect(sheet.textContent).not.toMatch(/travel_pins\.trip\./)
    })
})
