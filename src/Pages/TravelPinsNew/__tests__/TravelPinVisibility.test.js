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
import {useAuthStore} from '../../../stores'

// 標題、日期、可見性收在表單的「更多」裡(決策 24vsz-1 第 3 點,票 39vsz)
const openMore = (sheet, messages) => fireEvent.click(within(sheet).getByRole('button', {name: messages['travel_pins.form.more']}))

const apiPin = (id, visibility) => ({
    id, title: `Pin ${id}`, note: 'nice', visited_at: '2024-04-01', latitude: '34.98', longitude: '135.75',
    photo_url: null, visibility, created_at: '2024-04-01T00:00:00Z', updated_at: '2024-04-01T00:00:00Z',
})
const PUBLIC_PIN = apiPin(7, 'public')
const PRIVATE_PIN = apiPin(8, 'private')
const asFrontendPin = (p) => ({...p, coordinates: [Number(p.longitude), Number(p.latitude)]})

const NEW_KEYS = [
    'travel_pins.visibility.label',
    'travel_pins.visibility.private',
    'travel_pins.visibility.public',
    'travel_pins.visibility.private_hint',
    'travel_pins.visibility.public_hint',
    'travel_pins.not_found',
    'travel_pins.not_found_dismiss',
]

let writes
let listRequests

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

const openSheetAt = async (type, data) => {
    act(() => useModalStore.getState().openModal(type, data))
    return screen.findByTestId('pin-sheet')
}

beforeEach(() => {
    writes = []
    listRequests = 0
    window.history.replaceState(null, '', '/travel-pins-new')
    server.use(
        http.get('*/travel-pins', () => {
            listRequests += 1
            return HttpResponse.json({data: [PUBLIC_PIN, PRIVATE_PIN]})
        }),
        http.post('*/travel-pins', async ({request}) => {
            writes.push({method: 'POST', body: await request.json()})
            return HttpResponse.json({data: apiPin(9, 'public')}, {status: 201})
        }),
        http.put('*/travel-pins/:id', async ({request}) => {
            writes.push({method: 'PUT', body: await request.json()})
            return HttpResponse.json({data: PUBLIC_PIN})
        }),
    )
    useAuthStore.setState({isLoggedIn: true})
    useModalStore.setState({activeModal: null, modalData: null})
    mockViewport('mobile')
})

afterEach(() => {
    act(() => useModalStore.getState().closeModal())
    resetViewport()
})

describe('表單的可見性開關(決策 24vsz-1 第 17 點)', () => {
    it('新增表單預設「只有自己看」;切成公開後儲存,送出的請求帶公開', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {draft: {coordinates: [121.5, 25.0]}})
        openMore(sheet, zh)

        const onlyMe = within(sheet).getByRole('radio', {name: zh['travel_pins.visibility.private']})
        const everyone = within(sheet).getByRole('radio', {name: zh['travel_pins.visibility.public']})
        expect(onlyMe).toBeChecked()
        expect(everyone).not.toBeChecked()
        expect(within(sheet).getByText(zh['travel_pins.visibility.private_hint'])).toBeInTheDocument()

        fireEvent.change(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder']), {target: {value: 'Taipei'}})
        fireEvent.click(everyone)
        expect(everyone).toBeChecked()
        expect(within(sheet).getByText(zh['travel_pins.visibility.public_hint'])).toBeInTheDocument()
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0]).toMatchObject({method: 'POST', body: {title: 'Taipei', visibility: 'public'}})
    })

    it('沒動開關就儲存新點,送出的是只有自己看', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {draft: {coordinates: [121.5, 25.0]}})
        openMore(sheet, zh)

        fireEvent.change(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder']), {target: {value: 'Taipei'}})
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0].body.visibility).toBe('private')
    })

    it('編輯表單顯示那個點現在的值;切換後算改過,儲存時一起送出', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {pin: asFrontendPin(PUBLIC_PIN)})
        openMore(sheet, zh)

        expect(within(sheet).getByRole('radio', {name: zh['travel_pins.visibility.public']})).toBeChecked()

        fireEvent.click(within(sheet).getByRole('radio', {name: zh['travel_pins.visibility.private']}))
        expect(useModalStore.getState().modalData.dirty).toBe(true)
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0]).toMatchObject({method: 'PUT', body: {visibility: 'private'}})
    })
})

describe('地圖點內容上的「只有自己看」標示(決策 24vsz-1 第 17、18 點)', () => {
    it('只有自己看的點有標示', async () => {
        renderPage()
        const sheet = await openSheetAt('display', {pinId: PRIVATE_PIN.id, pin: asFrontendPin(PRIVATE_PIN)})

        expect(await within(sheet).findByTestId('pin-private-badge')).toHaveTextContent(zh['travel_pins.visibility.private'])
    })

    it('公開的點沒有標示', async () => {
        renderPage()
        const sheet = await openSheetAt('display', {pinId: PUBLIC_PIN.id, pin: asFrontendPin(PUBLIC_PIN)})

        expect(await within(sheet).findByText(zh['travel_pins.popup.fly_to'])).toBeInTheDocument()
        expect(within(sheet).queryByTestId('pin-private-badge')).toBeNull()
    })
})

describe('拿私人點的網址打開地圖頁(決策 24vsz-1 第 18 點)', () => {
    it('後端回 404:不打開任何點,顯示一行「找不到這個地圖點」,可以關掉', async () => {
        useAuthStore.setState({isLoggedIn: false})
        server.use(
            http.get('*/travel-pins', () => HttpResponse.json({data: [PUBLIC_PIN]})),
            http.get('*/travel-pins/:id', () => HttpResponse.json({message: 'No query results for model [App\\Models\\TravelPin] 8'}, {status: 404})),
        )
        window.history.replaceState(null, '', `/travel-pins-new?pin=${PRIVATE_PIN.id}`)
        renderPage()

        const notice = await screen.findByText(zh['travel_pins.not_found'])
        expect(notice.closest('[role="status"]')).not.toBeNull()
        expect(screen.queryByTestId('pin-sheet')).toBeNull()
        expect(useModalStore.getState().activeModal).toBeNull()

        fireEvent.click(screen.getByRole('button', {name: zh['travel_pins.not_found_dismiss']}))
        expect(screen.queryByText(zh['travel_pins.not_found'])).toBeNull()
    })

    it('點讀得到時不顯示那一行', async () => {
        server.use(http.get('*/travel-pins/:id', () => HttpResponse.json({data: PUBLIC_PIN})))
        window.history.replaceState(null, '', `/travel-pins-new?pin=${PUBLIC_PIN.id}`)
        renderPage()

        await waitFor(() => expect(listRequests).toBeGreaterThan(0))
        await new Promise((r) => setTimeout(r, 50))
        expect(screen.queryByText(zh['travel_pins.not_found'])).toBeNull()
    })
})

describe('登入狀態一變,地圖點清單重抓', () => {
    it('登出後重新向後端要清單,不留著管理者看得到的私人點', async () => {
        renderPage()
        await waitFor(() => expect(listRequests).toBe(1))

        act(() => useAuthStore.setState({isLoggedIn: false}))

        await waitFor(() => expect(listRequests).toBe(2))
    })

    it('登出時開著的私人點內容面板一起關掉', async () => {
        renderPage()
        const sheet = await openSheetAt('display', {pinId: PRIVATE_PIN.id, pin: asFrontendPin(PRIVATE_PIN)})
        expect(await within(sheet).findByText(PRIVATE_PIN.note)).toBeInTheDocument()
        await waitFor(() => expect(listRequests).toBe(1))

        act(() => useAuthStore.setState({isLoggedIn: false}))

        await waitFor(() => expect(screen.queryByTestId('pin-sheet')).toBeNull())
        expect(screen.queryByText(PRIVATE_PIN.note)).toBeNull()
        await waitFor(() => expect(listRequests).toBe(2))
    })
})

describe('中英文翻譯', () => {
    it('這張票新增的每一個字串鍵在兩份翻譯檔都有', () => {
        NEW_KEYS.forEach((key) => {
            expect(zh[key], key).toEqual(expect.any(String))
            expect(en[key], key).toEqual(expect.any(String))
        })
    })

    it('英文介面的表單、地圖點內容與找不到那一行都沒有未翻譯的鍵名', async () => {
        server.use(http.get('*/travel-pins/:id', () => HttpResponse.json({message: 'nope'}, {status: 404})))
        window.history.replaceState(null, '', '/travel-pins-new?pin=99')
        renderPage({locale: 'en'})
        await screen.findByText(en['travel_pins.not_found'])

        let sheet = await openSheetAt('form', {draft: {coordinates: [121.5, 25.0]}})
        openMore(sheet, en)
        expect(within(sheet).getByRole('radio', {name: en['travel_pins.visibility.private']})).toBeChecked()
        expect(document.body.textContent).not.toMatch(/travel_pins\./)

        sheet = await openSheetAt('display', {pinId: PRIVATE_PIN.id, pin: asFrontendPin(PRIVATE_PIN)})
        await within(sheet).findByTestId('pin-private-badge')
        expect(document.body.textContent).not.toMatch(/travel_pins\./)
    })
})
