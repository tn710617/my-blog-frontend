/* eslint-disable import/first */
import React from 'react'
import {act, fireEvent, render, screen, waitFor, within} from '@testing-library/react'
import {BrowserRouter} from 'react-router'
import {IntlProvider} from 'react-intl'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {http, HttpResponse} from 'msw'
import zh from '../../../locales/zh-TW.json'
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
// jsdom 沒有畫布,縮小照片本身由 shrinkPhoto.test.js 守;這裡只換掉它,看照片欄與送出
vi.mock('../utils/shrinkPhoto', async (importOriginal) => ({
    ...(await importOriginal()),
    shrinkPhoto: vi.fn(),
}))

import TravelPinsNew from '..'
import {useModalStore} from '../stores/modalStore'
import {useAuthStore} from '../../../stores'
import {PhotoUnreadableError, shrinkPhoto} from '../utils/shrinkPhoto'

// 標題、日期、可見性收在表單的「更多」裡(決策 24vsz-1 第 3 點,票 39vsz)
const openMore = (sheet, messages) => fireEvent.click(within(sheet).getByRole('button', {name: messages['travel_pins.form.more']}))

const PIN = {id: 7, title: 'Kyoto Station', note: 'nice', visited_at: '2024-04-01', coordinates: [135.75, 34.98], photo_url: 'https://api.test/storage/travel-pin-photos/old.jpg'}
const API_PIN = {id: 7, title: 'Kyoto Station', note: 'nice', visited_at: '2024-04-01', latitude: '34.98', longitude: '135.75', photo_url: PIN.photo_url, created_at: '2024-04-01T00:00:00Z', updated_at: '2024-04-01T00:00:00Z'}
const SHRUNK = new File(['jpeg-bytes'], 'IMG_0001.jpg', {type: 'image/jpeg'})

let writes

// 送出的是縮好的那個檔。檔名不比:jsdom 的 XHR 把表單編碼時把檔名換成 blob,真的瀏覽器照 append 給的名字送。
const expectShrunkPhoto = (photo) => {
    expect(photo).toMatchObject({type: 'image/jpeg', size: SHRUNK.size})
}

const renderPage = () => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    return render(
        <QueryClientProvider client={queryClient}>
            <IntlProvider locale="zh-TW" messages={zh}>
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

const pickPhoto = (sheet, file = new File(['raw'], 'IMG_0001.HEIC', {type: 'image/heic'})) => {
    fireEvent.change(within(sheet).getByTestId('photo-file-input'), {target: {files: [file]}})
}

// 照實記下後端收到的每一個寫入請求(方法、路徑、內容)
const recordWrite = async (request) => {
    const type = request.headers.get('content-type') || ''
    const body = type.includes('multipart/form-data') ? Object.fromEntries((await request.formData()).entries()) : await request.json()
    writes.push({method: request.method, path: new URL(request.url).pathname, type, body})
}

beforeEach(() => {
    writes = []
    window.history.replaceState(null, '', '/travel-pins-new')
    URL.createObjectURL = vi.fn(() => 'blob:shrunk-photo')
    URL.revokeObjectURL = vi.fn()
    shrinkPhoto.mockReset()
    shrinkPhoto.mockResolvedValue(SHRUNK)
    server.use(
        http.get('*/travel-pins', () => HttpResponse.json({data: [API_PIN]})),
        http.post('*/travel-pins', async ({request}) => {
            await recordWrite(request)
            return HttpResponse.json({data: {...API_PIN, id: 8}}, {status: 201})
        }),
        http.post('*/travel-pins/:id', async ({request}) => {
            await recordWrite(request)
            return HttpResponse.json({data: API_PIN})
        }),
        http.put('*/travel-pins/:id', async ({request}) => {
            await recordWrite(request)
            return HttpResponse.json({data: API_PIN})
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

describe('照片欄:加照片、或貼網址、換掉、移除(決策 23vsz-1 第 9 點)', () => {
    it('沒有照片時只看到「加照片」與「或貼網址」,網址欄沒展開', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {draft: {coordinates: [121.5, 25.0]}})

        expect(within(sheet).getByRole('button', {name: '加照片'})).toBeInTheDocument()
        expect(within(sheet).getByRole('button', {name: '或貼網址'})).toBeInTheDocument()
        expect(within(sheet).queryByRole('textbox', {name: '照片網址'})).toBeNull()
        expect(within(sheet).queryByTestId('photo-thumbnail')).toBeNull()
        expect(within(sheet).getByTestId('photo-file-input')).toHaveAttribute('accept', 'image/*')
    })

    it('選一張圖:先縮小,出現縮圖與「換掉」「移除」;改貼網址後縮圖換成那個網址', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {draft: {coordinates: [121.5, 25.0]}})
        const raw = new File(['raw'], 'IMG_0001.HEIC', {type: 'image/heic'})

        pickPhoto(sheet, raw)

        expect(await within(sheet).findByTestId('photo-thumbnail')).toHaveAttribute('src', 'blob:shrunk-photo')
        expect(shrinkPhoto).toHaveBeenCalledWith(raw)
        expect(URL.createObjectURL).toHaveBeenCalledWith(SHRUNK)
        expect(within(sheet).getByRole('button', {name: '換掉'})).toBeInTheDocument()
        expect(within(sheet).getByRole('button', {name: '移除'})).toBeInTheDocument()
        expect(within(sheet).queryByRole('button', {name: '加照片'})).toBeNull()

        fireEvent.click(within(sheet).getByRole('button', {name: '或貼網址'}))
        fireEvent.change(within(sheet).getByRole('textbox', {name: '照片網址'}), {target: {value: 'https://example.com/a.jpg'}})

        expect(within(sheet).getByTestId('photo-thumbnail')).toHaveAttribute('src', 'https://example.com/a.jpg')
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:shrunk-photo')
    })

    it('已有照片的地圖點:顯示原本的縮圖,「移除」之後回到「加照片」', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {pin: PIN})

        expect(within(sheet).getByTestId('photo-thumbnail')).toHaveAttribute('src', PIN.photo_url)

        fireEvent.click(within(sheet).getByRole('button', {name: '移除'}))

        expect(within(sheet).queryByTestId('photo-thumbnail')).toBeNull()
        expect(within(sheet).getByRole('button', {name: '加照片'})).toBeInTheDocument()
    })

    it('這台瀏覽器讀不了的照片(例如 HEIC):顯示看得懂的錯誤,不靜默', async () => {
        shrinkPhoto.mockRejectedValue(new PhotoUnreadableError())
        renderPage()
        const sheet = await openSheetAt('form', {draft: {coordinates: [121.5, 25.0]}})

        pickPhoto(sheet)

        expect(await within(sheet).findByRole('alert')).toHaveTextContent(zh['travel_pins.photo.unreadable'])
        expect(within(sheet).getByRole('button', {name: '加照片'})).toBeInTheDocument()
    })
})

describe('照片在按「儲存」時才和其他欄位一起送出(決策 23vsz-1 第 12 點)', () => {
    it('選了照片後按取消:不送出任何東西', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {draft: {coordinates: [121.5, 25.0]}})
        openMore(sheet, zh)
        fireEvent.change(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder']), {target: {value: 'Kyoto'}})
        pickPhoto(sheet)
        await within(sheet).findByTestId('photo-thumbnail')

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.cancel_button']}))
        fireEvent.click(await screen.findByText(zh['travel_pins.unsaved_modal.discard_button']))

        await waitFor(() => expect(screen.queryByTestId('pin-sheet')).toBeNull())
        expect(writes).toEqual([])
    })

    it('新增時選了照片後按儲存:只有一個帶照片檔的請求', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {draft: {coordinates: [121.5, 25.0]}})
        openMore(sheet, zh)
        fireEvent.change(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder']), {target: {value: 'Kyoto'}})
        pickPhoto(sheet)
        await within(sheet).findByTestId('photo-thumbnail')
        expect(writes).toEqual([])

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        const [write] = writes
        expect(write).toMatchObject({method: 'POST', path: expect.stringMatching(/\/travel-pins$/)})
        expect(write.type).toContain('multipart/form-data')
        expect(write.body.title).toBe('Kyoto')
        expectShrunkPhoto(write.body.photo)
        expect(write.body).not.toHaveProperty('photo_url')
    })

    it('修改時換照片:以 POST + _method=PUT 送一個帶照片檔的請求', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {pin: PIN})
        fireEvent.click(within(sheet).getByRole('button', {name: '換掉'}))
        pickPhoto(sheet)
        await waitFor(() => expect(within(sheet).getByTestId('photo-thumbnail')).toHaveAttribute('src', 'blob:shrunk-photo'))

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0]).toMatchObject({method: 'POST', path: expect.stringMatching(/\/travel-pins\/7$/)})
        expect(writes[0].body._method).toBe('PUT')
        expectShrunkPhoto(writes[0].body.photo)
    })

    it('修改時沒動照片:不帶任何照片欄位,原本上傳的照片不會被當成外部連結送回去', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {pin: PIN})
        openMore(sheet, zh)
        fireEvent.change(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder']), {target: {value: 'Kyoto Tower'}})

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0]).toMatchObject({method: 'PUT', body: {title: 'Kyoto Tower'}})
        expect(writes[0].body).not.toHaveProperty('photo_url')
        expect(writes[0].body).not.toHaveProperty('photo')
    })

    it('修改時按「移除」:送 photo_url 為空,讓後端刪掉舊檔', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {pin: PIN})
        fireEvent.click(within(sheet).getByRole('button', {name: '移除'}))

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0]).toMatchObject({method: 'PUT', body: {photo_url: null}})
    })
})

const openPhoto = () => openSheetAt('photo', {url: PIN.photo_url, title: PIN.title, pin: PIN, pinId: PIN.id})
const viewerImage = () => within(screen.getByTestId('photo-viewer')).getByRole('img')

describe('照片放大畫面(決策 23vsz-1 第 3、14 點)', () => {
    it('從地圖點資訊點照片打開;手機寬是蓋滿畫面的面板', async () => {
        renderPage()
        const sheet = await openSheetAt('display', {pin: PIN, pinId: PIN.id})

        fireEvent.click(within(sheet).getByRole('button', {name: 'View photo'}))

        expect(await screen.findByTestId('photo-viewer')).toBeInTheDocument()
        expect(screen.getByTestId('pin-sheet')).toHaveAttribute('data-variant', 'fullscreen')
    })

    it('載入完成前看得到載入提示,載入完就收起來', async () => {
        renderPage()
        await openPhoto()

        expect(screen.getByRole('status')).toHaveTextContent('照片載入中…')

        fireEvent.load(viewerImage())

        expect(screen.queryByRole('status')).toBeNull()
    })

    it('照片打不開時顯示「照片無法顯示」,不是破圖', async () => {
        renderPage()
        await openPhoto()

        fireEvent.error(viewerImage())

        expect(await screen.findByRole('alert')).toHaveTextContent('照片無法顯示')
        expect(within(screen.getByTestId('photo-viewer')).queryByRole('img')).toBeNull()
    })

    it('按瀏覽器返回只關照片、回到地圖點資訊,仍在地圖頁', async () => {
        renderPage()
        await openPhoto()

        act(() => window.history.back())

        await waitFor(() => expect(screen.queryByTestId('photo-viewer')).toBeNull())
        expect(within(screen.getByTestId('pin-sheet')).getByText('nice')).toBeInTheDocument()
        expect(window.location.pathname).toBe('/travel-pins-new')
        await waitFor(() => expect(isSheetHistoryEntry()).toBe(true))
    })

    it('手機觸控雙擊(兩次 pointer 點擊後瀏覽器再補一個 dblclick)只切換一次:第一次放大、第二次才回原大小', async () => {
        renderPage()
        await openPhoto()
        fireEvent.load(viewerImage())
        // jsdom 沒有 PointerEvent,fireEvent 會丟掉座標與 pointerType;自己造一個帶這幾樣的事件
        const touchPointer = (target, type) => {
            const event = new MouseEvent(type, {bubbles: true, cancelable: true, clientX: 10, clientY: 10})
            Object.defineProperties(event, {pointerId: {value: 1}, pointerType: {value: 'touch'}})
            act(() => { target.dispatchEvent(event) })
        }
        const touchDoubleTap = () => {
            const image = viewerImage()
            for (let i = 0; i < 2; i += 1) {
                touchPointer(image, 'pointerdown')
                touchPointer(image, 'pointerup')
                fireEvent.click(image, {clientX: 10, clientY: 10})
            }
            fireEvent.doubleClick(image, {clientX: 10, clientY: 10})
        }

        touchDoubleTap()
        expect(viewerImage().style.transform).toContain('scale(2.5)')

        touchDoubleTap()
        expect(viewerImage().style.transform).toContain('scale(1)')
    })

    describe('電腦寬', () => {
        beforeEach(() => mockViewport('desktop'))

        it('按 Esc 關閉照片', async () => {
            renderPage()
            await openPhoto()

            fireEvent.keyDown(document.activeElement ?? document.body, {key: 'Escape'})

            await waitFor(() => expect(screen.queryByTestId('photo-viewer')).toBeNull())
        })

        it('點照片外的黑色區域關閉,點照片本身不關', async () => {
            renderPage()
            await openPhoto()
            fireEvent.load(viewerImage())

            fireEvent.click(viewerImage())
            expect(screen.getByTestId('photo-viewer')).toBeInTheDocument()

            fireEvent.click(screen.getByTestId('photo-viewer'))
            await waitFor(() => expect(screen.queryByTestId('photo-viewer')).toBeNull())
        })

        it('在照片上按下、click 被指標捕捉改發到外框時,照樣不關', async () => {
            renderPage()
            await openPhoto()
            fireEvent.load(viewerImage())

            fireEvent.pointerDown(viewerImage(), {pointerId: 1, clientX: 10, clientY: 10})
            fireEvent.pointerUp(screen.getByTestId('photo-viewer'), {pointerId: 1, clientX: 10, clientY: 10})
            fireEvent.click(screen.getByTestId('photo-viewer'))

            expect(screen.getByTestId('photo-viewer')).toBeInTheDocument()
        })

        it('點兩下放大,再點兩下回原大小', async () => {
            renderPage()
            await openPhoto()
            fireEvent.load(viewerImage())

            fireEvent.doubleClick(viewerImage(), {clientX: 10, clientY: 10})
            expect(viewerImage().style.transform).toContain('scale(2.5)')

            fireEvent.doubleClick(viewerImage(), {clientX: 10, clientY: 10})
            expect(viewerImage().style.transform).toContain('scale(1)')
        })
    })
})
