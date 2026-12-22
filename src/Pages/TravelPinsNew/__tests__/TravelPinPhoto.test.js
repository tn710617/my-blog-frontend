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
import {isSheetHistoryEntry} from '../../../hooks/useBackToClose'
import {jpegWithExif} from '../../../testUtils/jpegWithExif'

vi.mock('mapbox-gl', () => {
    class FakeMap {
        on() { return this }
        off() { return this }
        remove() {}
    }
    return {default: {Map: FakeMap, accessToken: ''}}
})
vi.mock('mapbox-gl/dist/mapbox-gl.css', () => ({}))
// jsdom 沒有畫布,縮小照片本身由 shrinkPhoto.test.js 守;這裡換成「照原樣重新包一份、再拿掉拍攝資訊區段」,
// 看照片欄與送出的是不是經過它的那一份
vi.mock('../utils/shrinkPhoto', async (importOriginal) => ({
    ...(await importOriginal()),
    shrinkPhoto: vi.fn(),
}))
// 地名反查要打 Mapbox;照片的位置不准拿去反查,測試斷言它沒被叫
vi.mock('../utils/placeTitle', async (importOriginal) => ({
    ...(await importOriginal()),
    reversePlaceName: vi.fn(),
}))

import TravelPinsNew from '..'
import {useModalStore} from '../stores/modalStore'
import {useAuthStore} from '../../../stores'
import {PhotoUnreadableError, readBytes, shrinkPhoto, stripJpegMetadata} from '../utils/shrinkPhoto'
import {reversePlaceName} from '../utils/placeTitle'

const openMore = (sheet, messages = zh) => fireEvent.click(within(sheet).getByRole('button', {name: messages['travel_pins.form.more']}))

const photoUrl = (n) => `https://api.test/storage/travel-pin-photos/${n}.jpg`
const PHOTOS = [{id: 11, url: photoUrl('a')}, {id: 12, url: photoUrl('b')}, {id: 13, url: photoUrl('c')}]
const PIN = {id: 7, title: 'Kyoto Station', note: 'nice', visited_at: '2024-04-01', coordinates: [135.75, 34.98], photo_url: PHOTOS[0].url, photos: PHOTOS}
const API_PIN = {id: 7, title: 'Kyoto Station', note: 'nice', visited_at: '2024-04-01', latitude: '34.98', longitude: '135.75', photo_url: PHOTOS[0].url, photos: PHOTOS, created_at: '2024-04-01T00:00:00Z', updated_at: '2024-04-01T00:00:00Z'}

let writes

const plainJpeg = (name = 'IMG_0002.jpg') => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2, 1, 2, 3])], name, {type: 'image/jpeg'})

const renderPage = (locale = 'zh-TW', messages = zh) => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    return render(
        <QueryClientProvider client={queryClient}>
            <IntlProvider locale={locale} messages={messages}>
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

const openNewForm = () => openSheetAt('form', {draft: {coordinates: [121.5, 25.0], visited_at: '2026-12-07'}})

const pickPhotos = (sheet, files) => {
    fireEvent.change(within(sheet).getByTestId('photo-file-input'), {target: {files}})
}

const thumbnails = (sheet) => within(sheet).queryAllByTestId('photo-thumbnail')

const pasteUrl = (sheet, url) => {
    const open = within(sheet).queryByRole('button', {name: zh['travel_pins.photo.paste_url']})
    if (open) fireEvent.click(open)
    fireEvent.change(within(sheet).getByRole('textbox', {name: zh['travel_pins.photo.url_label']}), {target: {value: url}})
    fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.photo.add_url']}))
}

// 照實記下後端收到的每一個寫入請求(方法、路徑、內容);multipart 的照片檔另外讀出位元組
const recordWrite = async (request) => {
    const type = request.headers.get('content-type') || ''
    let body
    if (type.includes('multipart/form-data')) {
        body = {}
        for (const [key, value] of (await request.formData()).entries()) {
            body[key] = typeof value === 'string' ? value : {type: value.type, size: value.size, bytes: new Uint8Array(await value.arrayBuffer())}
        }
    } else {
        body = await request.json()
    }
    writes.push({method: request.method, path: new URL(request.url).pathname, type, body})
}

// 照片檔裡找不找得到 Exif 區段(APP1 標記 + "Exif")
const hasExifSegment = (bytes) => {
    for (let i = 0; i + 9 < bytes.length; i += 1) {
        if (bytes[i] === 0xff && bytes[i + 1] === 0xe1 && String.fromCharCode(...bytes.subarray(i + 4, i + 8)) === 'Exif') return true
    }
    return false
}

// jsdom 沒有 PointerEvent,fireEvent 會丟掉座標與 pointerType;自己造一個帶這幾樣的事件
const pointer = (target, type, {x = 10, y = 10, id = 1, kind = 'touch'} = {}) => {
    const event = new MouseEvent(type, {bubbles: true, cancelable: true, clientX: x, clientY: y})
    Object.defineProperties(event, {pointerId: {value: id}, pointerType: {value: kind}})
    act(() => { target.dispatchEvent(event) })
}

beforeEach(() => {
    writes = []
    window.history.replaceState(null, '', '/travel-pins-new')
    let blobs = 0
    URL.createObjectURL = vi.fn(() => `blob:shrunk-${blobs += 1}`)
    URL.revokeObjectURL = vi.fn()
    shrinkPhoto.mockReset()
    shrinkPhoto.mockImplementation(async (file) => new File([stripJpegMetadata(await readBytes(file))], file.name, {type: 'image/jpeg'}))
    reversePlaceName.mockReset()
    reversePlaceName.mockResolvedValue('清水寺')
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
    delete document.elementFromPoint
})

describe('照片欄:最多十張,三種來源照舊(決策 24vsz-1 第 8 點、決策 23vsz-1 第 9 點)', () => {
    it('沒有照片時看到「加照片」、它旁邊的相簿提醒與「或貼網址」,網址欄沒展開;選檔可以一次選多張', async () => {
        renderPage()
        const sheet = await openNewForm()

        const add = within(sheet).getByRole('button', {name: '加照片'})
        expect(add).toBeEnabled()
        expect(add).toHaveAccessibleDescription(zh['travel_pins.photo.camera_roll_hint'])
        expect(within(sheet).getByText(zh['travel_pins.photo.camera_roll_hint'])).toBeVisible()
        expect(zh['travel_pins.photo.camera_roll_hint']).toContain('不會存進手機相簿')
        expect(within(sheet).getByRole('button', {name: '或貼網址'})).toBeInTheDocument()
        expect(within(sheet).queryByRole('textbox', {name: '照片網址'})).toBeNull()
        expect(thumbnails(sheet)).toHaveLength(0)
        const input = within(sheet).getByTestId('photo-file-input')
        expect(input).toHaveAttribute('accept', 'image/*')
        expect(input).toHaveAttribute('multiple')
    })

    it('選兩張圖再貼一個網址:三個縮圖,每張都有「移除」,第一張標「封面」', async () => {
        renderPage()
        const sheet = await openNewForm()

        pickPhotos(sheet, [plainJpeg('1.jpg'), plainJpeg('2.jpg')])
        await waitFor(() => expect(thumbnails(sheet)).toHaveLength(2))
        expect(shrinkPhoto).toHaveBeenCalledTimes(2)
        pasteUrl(sheet, 'https://example.com/c.jpg')

        const shown = thumbnails(sheet)
        expect(shown).toHaveLength(3)
        expect(shown.map((img) => img.getAttribute('src'))).toEqual(['blob:shrunk-1', 'blob:shrunk-2', 'https://example.com/c.jpg'])
        expect(within(sheet).getAllByRole('button', {name: /^移除第 \d 張$/})).toHaveLength(3)
        const tiles = within(sheet).getAllByTestId('photo-tile')
        expect(within(tiles[0]).getByTestId('photo-cover-badge')).toHaveTextContent('封面')
        expect(within(tiles[1]).queryByTestId('photo-cover-badge')).toBeNull()
        expect(within(sheet).getByTestId('photo-count')).toHaveTextContent('3 / 10')
    })

    it('已有十張時「加照片」與「或貼網址」都不能按,看得到上限說明', async () => {
        const ten = Array.from({length: 10}, (_, i) => ({id: 100 + i, url: photoUrl(`p${i}`)}))
        renderPage()
        const sheet = await openSheetAt('form', {pin: {...PIN, photos: ten}})

        expect(thumbnails(sheet)).toHaveLength(10)
        expect(within(sheet).getByRole('button', {name: '加照片'})).toBeDisabled()
        expect(within(sheet).getByRole('button', {name: '或貼網址'})).toBeDisabled()
        expect(within(sheet).getByTestId('photo-limit-note')).toHaveTextContent(zh['travel_pins.photo.limit_reached'].replace('{max}', '10'))
    })

    it('一次選的超過剩下的空位:只加到十張,講清楚只加了幾張', async () => {
        const eight = Array.from({length: 8}, (_, i) => ({id: 100 + i, url: photoUrl(`p${i}`)}))
        renderPage()
        const sheet = await openSheetAt('form', {pin: {...PIN, photos: eight}})

        pickPhotos(sheet, [plainJpeg('1.jpg'), plainJpeg('2.jpg'), plainJpeg('3.jpg')])

        await waitFor(() => expect(thumbnails(sheet)).toHaveLength(10))
        expect(shrinkPhoto).toHaveBeenCalledTimes(2)
        expect(within(sheet).getByRole('alert')).toHaveTextContent('只加了前 2 張')
        expect(within(sheet).getByRole('button', {name: '加照片'})).toBeDisabled()
    })

    it('這台瀏覽器讀不了的照片(例如 HEIC):顯示看得懂的錯誤,其他張照樣加上', async () => {
        shrinkPhoto.mockImplementationOnce(async () => { throw new PhotoUnreadableError() })
        renderPage()
        const sheet = await openNewForm()

        pickPhotos(sheet, [new File(['raw'], 'IMG_0001.HEIC', {type: 'image/heic'}), plainJpeg()])

        expect(await within(sheet).findByRole('alert')).toHaveTextContent(zh['travel_pins.photo.unreadable'])
        await waitFor(() => expect(thumbnails(sheet)).toHaveLength(1))
    })
})

describe('照片欄的順序:拖曳換位置,第一張是封面(決策 24vsz-1 第 8 點)', () => {
    it('把第二張拖到第一位後儲存:送出的順序第一張是原本的第二張,「封面」標在它身上', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {pin: PIN})
        const tiles = within(sheet).getAllByTestId('photo-tile')
        document.elementFromPoint = vi.fn(() => tiles[0])

        const handle = within(tiles[1]).getByTestId('photo-drag-handle')
        pointer(handle, 'pointerdown', {x: 200})
        pointer(handle, 'pointermove', {x: 20})
        pointer(handle, 'pointerup', {x: 20})

        expect(thumbnails(sheet).map((img) => img.getAttribute('src'))).toEqual([PHOTOS[1].url, PHOTOS[0].url, PHOTOS[2].url])
        expect(within(within(sheet).getAllByTestId('photo-tile')[0]).getByTestId('photo-cover-badge')).toBeInTheDocument()
        expect(within(sheet).getAllByTestId('photo-cover-badge')).toHaveLength(1)

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0]).toMatchObject({method: 'PUT', body: {photos: [{id: 12}, {id: 11}, {id: 13}]}})
    })

    it('鍵盤:Tab 到把手按左右鍵也能換位置', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {pin: PIN})

        fireEvent.keyDown(within(within(sheet).getAllByTestId('photo-tile')[2]).getByTestId('photo-drag-handle'), {key: 'ArrowLeft'})

        expect(thumbnails(sheet).map((img) => img.getAttribute('src'))).toEqual([PHOTOS[0].url, PHOTOS[2].url, PHOTOS[1].url])
    })
})

describe('照片在按「儲存」之後才進主機(決策 23vsz-1 第 11、12 點)', () => {
    it('選兩張照片後按取消:沒有送出任何請求', async () => {
        renderPage()
        const sheet = await openNewForm()
        pickPhotos(sheet, [jpegWithExif(), plainJpeg()])
        await waitFor(() => expect(thumbnails(sheet)).toHaveLength(2))

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.cancel_button']}))
        fireEvent.click(await screen.findByText(zh['travel_pins.unsaved_modal.discard_button']))

        await waitFor(() => expect(screen.queryByTestId('pin-sheet')).toBeNull())
        expect(writes).toEqual([])
    })

    it('選兩張後按儲存:一個請求帶兩張照片,送出的檔裡找不到拍攝資訊區段', async () => {
        renderPage()
        const sheet = await openNewForm()
        const withExif = jpegWithExif()
        expect(hasExifSegment(await readBytes(withExif))).toBe(true)
        pickPhotos(sheet, [withExif, jpegWithExif({offset: null})])
        await waitFor(() => expect(thumbnails(sheet)).toHaveLength(2))
        expect(writes).toEqual([])

        await waitFor(() => expect(within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']})).toBeEnabled())
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        const [write] = writes
        expect(write).toMatchObject({method: 'POST', path: expect.stringMatching(/\/travel-pins$/)})
        expect(write.type).toContain('multipart/form-data')
        const sent = [write.body['photos[0][file]'], write.body['photos[1][file]']]
        sent.forEach((file) => {
            expect(file.type).toBe('image/jpeg')
            expect(file.bytes[0]).toBe(0xff)
            expect(hasExifSegment(file.bytes)).toBe(false)
        })
        expect(write.body).not.toHaveProperty('photo')
        expect(write.body).not.toHaveProperty('photo_url')
    })

    it('修改時沒動照片:不帶照片清單,原有的照片不動', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {pin: PIN})
        openMore(sheet)
        fireEvent.change(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder']), {target: {value: 'Kyoto Tower'}})

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0]).toMatchObject({method: 'PUT', body: {title: 'Kyoto Tower'}})
        expect(writes[0].body).not.toHaveProperty('photos')
    })

    it('修改時移除一張、再加一張新的:以 POST + _method=PUT 送排好的整份清單', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {pin: PIN})
        fireEvent.click(within(sheet).getByRole('button', {name: '移除第 1 張'}))
        pickPhotos(sheet, [plainJpeg()])
        await waitFor(() => expect(thumbnails(sheet)).toHaveLength(3))

        await waitFor(() => expect(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']})).toBeEnabled())
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0]).toMatchObject({method: 'POST', path: expect.stringMatching(/\/travel-pins\/7$/)})
        expect(writes[0].body).toMatchObject({_method: 'PUT', 'photos[0][id]': '12', 'photos[1][id]': '13'})
        expect(writes[0].body['photos[2][file]'].type).toBe('image/jpeg')
        expect(URL.revokeObjectURL).not.toHaveBeenCalled()
    })

    it('修改時全部移除:送空的照片清單,讓後端刪掉那幾個檔', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {pin: PIN})
        for (let i = 0; i < 3; i += 1) fireEvent.click(within(sheet).getByRole('button', {name: '移除第 1 張'}))

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0]).toMatchObject({method: 'PUT', body: {photos: []}})
    })
})

describe('從照片讀拍攝地點與時間,問要不要套用(決策 24vsz-1 第 7、10 點)', () => {
    const PROMPT = '這張照片是 4/3 拍的,帶有拍攝位置,要用這個位置和日期嗎?'

    it('加一張帶拍攝資訊的照片:看得到提示;按「用」之後儲存,送出的日期、座標與記下來的時間是照片的', async () => {
        renderPage()
        const sheet = await openNewForm()

        pickPhotos(sheet, [jpegWithExif()])

        const prompt = await within(sheet).findByTestId('photo-info-prompt')
        expect(prompt).toHaveTextContent(PROMPT)

        await waitFor(() => expect(thumbnails(sheet)).toHaveLength(1))
        fireEvent.click(within(prompt).getByRole('button', {name: '用'}))
        expect(within(sheet).queryByTestId('photo-info-prompt')).toBeNull()
        openMore(sheet)
        expect(sheet.querySelector('#pin-visited-at')).toHaveValue('2024-04-03')

        await waitFor(() => expect(within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']})).toBeEnabled())
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0].body.visited_at).toBe('2024-04-03')
        expect(Number(writes[0].body.latitude)).toBeCloseTo(34.9949, 4)
        expect(Number(writes[0].body.longitude)).toBeCloseTo(135.785, 4)
        expect(writes[0].body.recorded_at).toBe('2024-04-03T05:05:00.000Z')
    })

    it('不按「用」:位置與日期維持表單原本的,不帶記下來的時間', async () => {
        renderPage()
        const sheet = await openNewForm()
        pickPhotos(sheet, [jpegWithExif()])
        const prompt = await within(sheet).findByTestId('photo-info-prompt')
        await waitFor(() => expect(thumbnails(sheet)).toHaveLength(1))

        fireEvent.click(within(prompt).getByRole('button', {name: '不用'}))
        await waitFor(() => expect(within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']})).toBeEnabled())
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0].body).toMatchObject({visited_at: '2026-12-07', latitude: '25', longitude: '121.5'})
        expect(writes[0].body).not.toHaveProperty('recorded_at')
    })

    it('編輯既有的點時按「用」:修改的請求也帶照片的拍攝時間與位置', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {pin: PIN})
        pickPhotos(sheet, [jpegWithExif()])
        fireEvent.click(within(await within(sheet).findByTestId('photo-info-prompt')).getByRole('button', {name: '用'}))
        await waitFor(() => expect(thumbnails(sheet)).toHaveLength(4))

        await waitFor(() => expect(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']})).toBeEnabled())
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0].body).toMatchObject({_method: 'PUT', visited_at: '2024-04-03', recorded_at: '2024-04-03T05:05:00.000Z'})
        expect(Number(writes[0].body.latitude)).toBeCloseTo(34.9949, 4)
    })

    it('一次加多張:只用第一張讀得到的', async () => {
        renderPage()
        const sheet = await openNewForm()

        pickPhotos(sheet, [plainJpeg(), jpegWithExif({dateTime: '2024:04:03 14:05:00'}), jpegWithExif({dateTime: '2024:05:20 09:00:00'})])

        const prompt = await within(sheet).findByTestId('photo-info-prompt')
        await waitFor(() => expect(thumbnails(sheet)).toHaveLength(3))
        expect(prompt).toHaveTextContent('4/3')
        expect(prompt).not.toHaveTextContent('5/20')
    })

    it('沒有拍攝資訊的照片:什麼提示都沒有', async () => {
        renderPage()
        const sheet = await openNewForm()

        pickPhotos(sheet, [plainJpeg()])

        await waitFor(() => expect(thumbnails(sheet)).toHaveLength(1))
        expect(within(sheet).queryByTestId('photo-info-prompt')).toBeNull()
    })

    it('照片的位置與日期和表單上的一樣:不問', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {draft: {coordinates: [135.785, 34.9949], visited_at: '2024-04-03'}})

        pickPhotos(sheet, [jpegWithExif()])

        await waitFor(() => expect(thumbnails(sheet)).toHaveLength(1))
        expect(within(sheet).queryByTestId('photo-info-prompt')).toBeNull()
    })

    it('照片的位置不離開這台裝置:提示出現與按「不用」都沒有任何帶著它的請求,也不反查地名', async () => {
        const fetchSpy = vi.spyOn(globalThis, 'fetch')
        renderPage()
        const sheet = await openNewForm()

        pickPhotos(sheet, [jpegWithExif()])
        const prompt = await within(sheet).findByTestId('photo-info-prompt')
        await waitFor(() => expect(thumbnails(sheet)).toHaveLength(1))
        fireEvent.click(within(prompt).getByRole('button', {name: '不用'}))

        const requested = fetchSpy.mock.calls.map(([input]) => String(input?.url ?? input))
        expect(requested.filter((url) => url.includes('135.78') || url.includes('34.99') || url.includes('mapbox'))).toEqual([])
        expect(reversePlaceName).not.toHaveBeenCalled()
        fetchSpy.mockRestore()
    })
})

// 手機觸控雙擊:兩次 pointer 點擊後瀏覽器再補一個 dblclick
const touchDoubleTap = () => {
    const image = viewerImage()
    for (let i = 0; i < 2; i += 1) {
        pointer(image, 'pointerdown')
        pointer(image, 'pointerup')
        fireEvent.click(image, {clientX: 10, clientY: 10})
    }
    fireEvent.doubleClick(image, {clientX: 10, clientY: 10})
}

const openPhoto = (index = 0) => openSheetAt('photo', {photos: PHOTOS, index, title: PIN.title, pin: PIN, pinId: PIN.id})
const viewerImage = () => within(screen.getByTestId('photo-viewer')).getByRole('img')

describe('地圖點內容上的多張照片(決策 24vsz-1 第 8 點)', () => {
    it('三張照片:看得到「1 / 3」,按下一張變「2 / 3」;點照片打開放大畫面,在裡面按下一張顯示第三張', async () => {
        renderPage()
        const sheet = await openSheetAt('display', {pin: PIN, pinId: PIN.id})

        expect(within(sheet).getByTestId('photo-position')).toHaveTextContent('1 / 3')
        fireEvent.click(within(sheet).getByRole('button', {name: '下一張'}))
        expect(within(sheet).getByTestId('photo-position')).toHaveTextContent('2 / 3')

        fireEvent.click(within(sheet).getByRole('button', {name: '看第 2 張照片(共 3 張)'}))
        expect(await screen.findByTestId('photo-viewer')).toBeInTheDocument()
        expect(viewerImage()).toHaveAttribute('src', PHOTOS[1].url)
        expect(screen.getByTestId('photo-viewer-position')).toHaveTextContent('2 / 3')

        fireEvent.click(within(screen.getByTestId('photo-viewer')).getByRole('button', {name: '下一張'}))

        expect(viewerImage()).toHaveAttribute('src', PHOTOS[2].url)
        expect(screen.getByTestId('photo-viewer')).toBeInTheDocument()
        expect(within(screen.getByTestId('photo-viewer')).getByRole('button', {name: '下一張'})).toBeDisabled()
    })

    it('只有一張:沒有位置指示、沒有上一張下一張,與原本一樣', async () => {
        renderPage()
        const sheet = await openSheetAt('display', {pin: {...PIN, photos: [PHOTOS[0]]}, pinId: PIN.id})

        expect(within(sheet).queryByTestId('photo-position')).toBeNull()
        expect(within(sheet).queryByRole('button', {name: '下一張'})).toBeNull()

        fireEvent.click(within(sheet).getByRole('button', {name: '看第 1 張照片(共 1 張)'}))
        expect(await screen.findByTestId('photo-viewer')).toBeInTheDocument()
        expect(screen.queryByTestId('photo-viewer-position')).toBeNull()
        expect(within(screen.getByTestId('photo-viewer')).queryByRole('button', {name: '下一張'})).toBeNull()
    })

    it('放大畫面:沒放大時往左滑換下一張;放大後左右拖是看照片別處、不換張', async () => {
        renderPage()
        await openPhoto(0)
        fireEvent.load(viewerImage())
        const viewer = screen.getByTestId('photo-viewer')

        pointer(viewerImage(), 'pointerdown', {x: 300, y: 200})
        pointer(viewer, 'pointermove', {x: 220, y: 205})
        pointer(viewer, 'pointerup', {x: 200, y: 205})
        expect(viewerImage()).toHaveAttribute('src', PHOTOS[1].url)

        fireEvent.load(viewerImage())
        touchDoubleTap()
        expect(viewerImage().style.transform).toContain('scale(2.5)')
        pointer(viewerImage(), 'pointerdown', {x: 300, y: 200, kind: 'mouse'})
        pointer(viewer, 'pointermove', {x: 200, y: 200, kind: 'mouse'})
        pointer(viewer, 'pointerup', {x: 200, y: 200, kind: 'mouse'})
        expect(viewerImage()).toHaveAttribute('src', PHOTOS[1].url)
    })

    it('放大畫面:往下滑照樣關閉,回到地圖點資訊', async () => {
        renderPage()
        await openPhoto(1)
        fireEvent.load(viewerImage())
        const viewer = screen.getByTestId('photo-viewer')

        pointer(viewerImage(), 'pointerdown', {x: 200, y: 100})
        pointer(viewer, 'pointermove', {x: 205, y: 200})
        pointer(viewer, 'pointerup', {x: 205, y: 250})

        await waitFor(() => expect(screen.queryByTestId('photo-viewer')).toBeNull())
        expect(within(screen.getByTestId('pin-sheet')).getByText('nice')).toBeInTheDocument()
    })

    it('電腦寬:左右鍵換張,點上一張下一張鈕不會被當成點黑色區域而關掉', async () => {
        mockViewport('desktop')
        renderPage()
        await openPhoto(0)

        fireEvent.keyDown(window, {key: 'ArrowRight'})
        expect(viewerImage()).toHaveAttribute('src', PHOTOS[1].url)
        fireEvent.keyDown(window, {key: 'ArrowLeft'})
        expect(viewerImage()).toHaveAttribute('src', PHOTOS[0].url)

        const next = within(screen.getByTestId('photo-viewer')).getByRole('button', {name: '下一張'})
        fireEvent.pointerDown(next, {pointerId: 1})
        fireEvent.click(next)
        expect(screen.getByTestId('photo-viewer')).toBeInTheDocument()
        expect(viewerImage()).toHaveAttribute('src', PHOTOS[1].url)
    })
})

describe('英文介面看不到漏翻的字', () => {
    const visibleKeys = () => (document.body.textContent.match(/travel_pins\.[\w.]+/g) || [])

    it('照片欄、拍攝資訊提示、多張的地圖點內容與放大畫面都沒有未翻譯的鍵名', async () => {
        renderPage('en', en)
        let sheet = await openNewForm()
        fireEvent.click(within(sheet).getByRole('button', {name: en['travel_pins.photo.paste_url']}))
        pickPhotos(sheet, [jpegWithExif(), plainJpeg()])
        const prompt = await within(sheet).findByTestId('photo-info-prompt')
        expect(prompt).toHaveTextContent(en['travel_pins.photo_info.location_and_date'].replace('{date}', '4/3'))
        await waitFor(() => expect(thumbnails(sheet)).toHaveLength(2))
        expect(visibleKeys()).toEqual([])
        expect(within(sheet).getByText(en['travel_pins.photo.camera_roll_hint'])).toBeInTheDocument()

        act(() => useModalStore.getState().closeModal())
        sheet = await openSheetAt('display', {pin: PIN, pinId: PIN.id})
        expect(within(sheet).getByTestId('photo-position')).toHaveTextContent('1 / 3')
        fireEvent.click(within(sheet).getByRole('button', {name: 'View photo 1 of 3'}))
        expect(await screen.findByRole('button', {name: 'Next photo'})).toBeInTheDocument()
        expect(visibleKeys()).toEqual([])
    })

    it('這張票新增的每一個字串鍵,兩份翻譯檔都有', () => {
        const keys = Object.keys(zh).filter((key) => key.startsWith('travel_pins.photo') || key.startsWith('travel_pins.popup.photo') || key.startsWith('travel_pins.popup.view_photo'))
        expect(keys.length).toBeGreaterThan(20)
        expect(keys.filter((key) => !(key in en))).toEqual([])
        expect(Object.keys(en).filter((key) => key.startsWith('travel_pins.photo') && !(key in zh))).toEqual([])
    })
})

describe('照片放大畫面(決策 23vsz-1 第 3、14 點)', () => {
    it('從地圖點資訊點照片打開;手機寬是蓋滿畫面的面板', async () => {
        renderPage()
        const sheet = await openSheetAt('display', {pin: PIN, pinId: PIN.id})

        fireEvent.click(within(sheet).getByRole('button', {name: '看第 1 張照片(共 3 張)'}))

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
