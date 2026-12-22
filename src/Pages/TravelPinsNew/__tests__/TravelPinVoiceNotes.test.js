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
// jsdom 沒有媒體解碼;讀音檔長度換成假的,這裡看的是錄音欄拿到長度之後怎麼做
vi.mock('../utils/readAudioDuration', async (importOriginal) => ({
    ...(await importOriginal()),
    readAudioDuration: vi.fn(),
}))

import TravelPinsNew from '..'
import {useModalStore} from '../stores/modalStore'
import {useVoicePlayerStore} from '../stores/voicePlayerStore'
import {useAuthStore} from '../../../stores'
import {AudioUnreadableError, readAudioDuration} from '../utils/readAudioDuration'
import {pickRecordingMimeType} from '../utils/voiceNotes'

const photoUrl = (n) => `https://api.test/storage/travel-pin-photos/${n}.jpg`
const voiceUrl = (n) => `https://api.test/storage/travel-pin-voice-notes/${n}.m4a`
const PHOTOS = [{id: 11, url: photoUrl('a')}, {id: 12, url: photoUrl('b')}, {id: 13, url: photoUrl('c')}]
const VOICE_NOTES = [{id: 21, url: voiceUrl('a'), duration: 65}, {id: 22, url: voiceUrl('b'), duration: 12.5}]
const PIN = {id: 7, title: 'Kyoto Station', note: 'nice', visited_at: '2024-04-01', coordinates: [135.75, 34.98], photo_url: PHOTOS[0].url, photos: PHOTOS, voice_notes: VOICE_NOTES, visibility: 'public'}
const API_PIN = {id: 7, title: 'Kyoto Station', note: 'nice', visited_at: '2024-04-01', latitude: '34.98', longitude: '135.75', photo_url: PHOTOS[0].url, photos: PHOTOS, voice_notes: VOICE_NOTES, visibility: 'public', created_at: '2024-04-01T00:00:00Z', updated_at: '2024-04-01T00:00:00Z'}

let writes
let clock
let track

// 模擬的錄音裝置:start 之後 stop 會交出一塊資料,與瀏覽器的 MediaRecorder 同一個介面
class FakeMediaRecorder {
    static instances = []
    static isTypeSupported = vi.fn((type) => type === 'audio/mp4;codecs=mp4a.40.2')

    constructor(stream, options = {}) {
        this.stream = stream
        this.options = options
        this.mimeType = options.mimeType || 'audio/webm'
        this.state = 'inactive'
        FakeMediaRecorder.instances.push(this)
    }

    start() {
        this.state = 'recording'
    }

    stop() {
        this.state = 'inactive'
        this.ondataavailable?.({data: new Blob([new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112])], {type: this.mimeType})})
        this.onstop?.()
    }
}

// 跟 src/main.jsx 一樣包在 StrictMode 裡:開發模式下 effect 會先清一次再掛,錄音 hook 要撐得住,不然會一直停在「等待麥克風」
const renderPage = (locale = 'zh-TW', messages = zh) => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    return render(
        <React.StrictMode>
            <QueryClientProvider client={queryClient}>
                <IntlProvider locale={locale} messages={messages}>
                    <BrowserRouter>
                        <TravelPinsNew/>
                    </BrowserRouter>
                </IntlProvider>
            </QueryClientProvider>
        </React.StrictMode>
    )
}

const openSheetAt = async (type, data) => {
    act(() => useModalStore.getState().openModal(type, data))
    return screen.findByTestId('pin-sheet')
}

const openNewForm = () => openSheetAt('form', {draft: {coordinates: [121.5, 25.0], visited_at: '2026-12-07'}})

const recordButton = (sheet) => within(sheet).getByTestId('voice-record-button')
const uploadButton = (sheet) => within(sheet).getByTestId('voice-upload-button')
const notes = (sheet) => within(sheet).queryAllByTestId('voice-note')

// 錄一段 seconds 秒:按開始、時間往前走、按停止
const recordFor = async (sheet, seconds, messages = zh) => {
    fireEvent.click(recordButton(sheet))
    await within(sheet).findByText(messages['travel_pins.voice.recording'])
    clock += seconds * 1000
    fireEvent.click(within(sheet).getByRole('button', {name: messages['travel_pins.voice.stop']}))
}

const pickAudio = (sheet, file) => {
    fireEvent.change(within(sheet).getByTestId('voice-file-input'), {target: {files: [file]}})
}

const audioFile = (name = 'memo.m4a', bytes = 2048) => new File([new Uint8Array(bytes)], name, {type: 'audio/x-m4a'})

const recordWrite = async (request) => {
    const type = request.headers.get('content-type') || ''
    let body
    if (type.includes('multipart/form-data')) {
        body = {}
        for (const [key, value] of (await request.formData()).entries()) {
            body[key] = typeof value === 'string' ? value : {type: value.type, size: value.size, name: value.name}
        }
    } else {
        body = await request.json()
    }
    writes.push({method: request.method, path: new URL(request.url).pathname, type, body})
}

beforeEach(() => {
    writes = []
    clock = 1_700_000_000_000
    vi.spyOn(Date, 'now').mockImplementation(() => clock)
    window.history.replaceState(null, '', '/travel-pins-new')
    let blobs = 0
    URL.createObjectURL = vi.fn(() => `blob:voice-${blobs += 1}`)
    URL.revokeObjectURL = vi.fn()
    track = {stop: vi.fn(), addEventListener: vi.fn()}
    FakeMediaRecorder.instances = []
    window.MediaRecorder = FakeMediaRecorder
    Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: {getUserMedia: vi.fn(async () => ({getTracks: () => [track]}))},
    })
    // jsdom 沒有實作播放;換成會發出 play / pause 事件的假的(不在 afterEach 還原:面板在 RTL 收尾卸載時還會叫 pause)
    HTMLMediaElement.prototype.play = vi.fn(function play() {
        this.dispatchEvent(new Event('play'))
        return Promise.resolve()
    })
    HTMLMediaElement.prototype.pause = vi.fn(function pause() {
        this.dispatchEvent(new Event('pause'))
    })
    readAudioDuration.mockReset()
    readAudioDuration.mockResolvedValue(42)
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
        http.delete('*/travel-pins/:id', async ({request}) => {
            writes.push({method: request.method, path: new URL(request.url).pathname})
            return new HttpResponse(null, {status: 204})
        }),
    )
    useAuthStore.setState({isLoggedIn: true})
    useModalStore.setState({activeModal: null, modalData: null})
    act(() => useVoicePlayerStore.getState().stop())
    mockViewport('mobile')
})

afterEach(() => {
    act(() => useModalStore.getState().closeModal())
    resetViewport()
    vi.useRealTimers()
    vi.restoreAllMocks()
    delete window.MediaRecorder
})

describe('表單第一屏的錄音欄:直接錄(決策 24vsz-1 第 3、11 點)', () => {
    it('新增表單一打開就看得到錄音欄,不必展開「更多」', async () => {
        renderPage()
        const sheet = await openNewForm()

        expect(within(sheet).getByRole('button', {name: /開始錄音/})).toBeEnabled()
        expect(uploadButton(sheet)).toBeEnabled()
        expect(within(sheet).getByRole('button', {name: zh['travel_pins.form.more']})).toHaveAttribute('aria-expanded', 'false')
    })

    it('按一下開始錄:畫面顯示正在錄與已錄秒數;再按一下停止,多一段可試聽的錄音', async () => {
        renderPage()
        const sheet = await openNewForm()

        fireEvent.click(recordButton(sheet))
        expect(await within(sheet).findByText('正在錄音')).toBeInTheDocument()
        expect(within(sheet).getByTestId('voice-elapsed')).toHaveTextContent('0:00 / 3:00')
        expect(recordButton(sheet)).toHaveAttribute('aria-pressed', 'true')
        expect(within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']})).toBeDisabled()

        clock += 12_000
        fireEvent.click(within(sheet).getByRole('button', {name: '停止錄音'}))

        await waitFor(() => expect(notes(sheet)).toHaveLength(1))
        expect(within(sheet).queryByText('正在錄音')).toBeNull()
        expect(within(sheet).getByTestId('voice-note-time')).toHaveTextContent('0:12')
        expect(within(sheet).getByRole('button', {name: '播放第 1 段錄音'})).toBeEnabled()
        expect(track.stop).toHaveBeenCalled()
        expect(within(sheet).getByTestId('voice-count')).toHaveTextContent('1 / 5')
    })

    it('等瀏覽器問麥克風權限時:錄音鈕不能按、不顯示正在錄音,而是說在等麥克風;給了權限才開始錄', async () => {
        let grant
        navigator.mediaDevices.getUserMedia.mockImplementation(() => new Promise((resolve) => { grant = resolve }))
        renderPage()
        const sheet = await openNewForm()

        fireEvent.click(recordButton(sheet))
        expect(await within(sheet).findByText(zh['travel_pins.voice.waiting_mic'])).toBeInTheDocument()
        expect(within(sheet).queryByText('正在錄音')).toBeNull()
        expect(recordButton(sheet)).toBeDisabled()
        expect(recordButton(sheet)).toHaveTextContent('開始錄音')
        expect(FakeMediaRecorder.instances).toHaveLength(0)

        await act(async () => grant({getTracks: () => [track]}))
        expect(await within(sheet).findByText('正在錄音')).toBeInTheDocument()
        expect(within(sheet).queryByText(zh['travel_pins.voice.waiting_mic'])).toBeNull()
        expect(recordButton(sheet)).toBeEnabled()
    })

    it('等麥克風權限時按取消、之後權限才給:麥克風照樣放掉,不會在背後開始錄', async () => {
        let grant
        navigator.mediaDevices.getUserMedia.mockImplementation(() => new Promise((resolve) => { grant = resolve }))
        renderPage()
        const sheet = await openNewForm()
        fireEvent.click(recordButton(sheet))
        await within(sheet).findByText(zh['travel_pins.voice.waiting_mic'])

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.cancel_button']}))
        fireEvent.click(await screen.findByText(zh['travel_pins.unsaved_modal.discard_button']))
        await waitFor(() => expect(screen.queryByTestId('pin-sheet')).toBeNull())

        await act(async () => grant({getTracks: () => [track]}))
        expect(track.stop).toHaveBeenCalled()
        expect(FakeMediaRecorder.instances).toHaveLength(0)
        expect(writes).toEqual([])
    })

    it('錄之前先問瀏覽器支援哪種格式,挑 MP4 / AAC;不支援它時退到 WebM / Opus', async () => {
        renderPage()
        const sheet = await openNewForm()
        await recordFor(sheet, 3)
        await waitFor(() => expect(notes(sheet)).toHaveLength(1))

        expect(FakeMediaRecorder.instances[0].options.mimeType).toBe('audio/mp4;codecs=mp4a.40.2')
        expect(pickRecordingMimeType({isTypeSupported: (type) => type.startsWith('audio/webm')})).toBe('audio/webm;codecs=opus')
        expect(pickRecordingMimeType({})).toBe('')
    })

    it('錄滿三分鐘自動停止並說明原因,那一段留下來', async () => {
        renderPage()
        const sheet = await openNewForm()
        // 計時器只換 setInterval:錄音欄每 0.25 秒看一次錄了多久;RTL 的 findBy 會用到它,所以這裡只用同步查詢
        vi.useFakeTimers({toFake: ['setInterval', 'clearInterval']})
        fireEvent.click(recordButton(sheet))
        await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)) })
        expect(within(sheet).getByText('正在錄音')).toBeInTheDocument()

        act(() => {
            clock += 61_000
            vi.advanceTimersByTime(250)
        })
        expect(within(sheet).getByTestId('voice-elapsed')).toHaveTextContent('1:01 / 3:00')
        act(() => {
            clock += 119_000
            vi.advanceTimersByTime(250)
        })
        vi.useRealTimers()

        expect(within(sheet).queryByText('正在錄音')).toBeNull()
        expect(within(sheet).getByTestId('voice-auto-stopped')).toHaveTextContent('已錄滿 3 分鐘,自動停止')
        expect(notes(sheet)).toHaveLength(1)
        expect(within(sheet).getByTestId('voice-note-time')).toHaveTextContent('3:00')
    })

    it('錄到一半切到背景(iPhone 切 App、鎖螢幕):停下來,已錄到的部分留下並說明', async () => {
        renderPage()
        const sheet = await openNewForm()
        fireEvent.click(recordButton(sheet))
        await within(sheet).findByText('正在錄音')

        clock += 20_000
        const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
        act(() => { document.dispatchEvent(new Event('visibilitychange')) })
        visibility.mockRestore()

        await waitFor(() => expect(notes(sheet)).toHaveLength(1))
        expect(within(sheet).getByText(zh['travel_pins.voice.interrupted'])).toBeInTheDocument()
        expect(within(sheet).getByTestId('voice-note-time')).toHaveTextContent('0:20')
    })

    it('試聽與移除:按播放開始播、再按暫停;按移除那一段就不在了', async () => {
        renderPage()
        const sheet = await openNewForm()
        await recordFor(sheet, 5)
        await waitFor(() => expect(notes(sheet)).toHaveLength(1))

        fireEvent.click(within(sheet).getByRole('button', {name: '播放第 1 段錄音'}))
        expect(HTMLMediaElement.prototype.play).toHaveBeenCalled()
        expect(within(sheet).getByRole('button', {name: '暫停第 1 段錄音'})).toHaveAttribute('aria-pressed', 'true')
        fireEvent.click(within(sheet).getByRole('button', {name: '暫停第 1 段錄音'}))
        expect(within(sheet).getByRole('button', {name: '播放第 1 段錄音'})).toHaveAttribute('aria-pressed', 'false')

        fireEvent.click(within(sheet).getByRole('button', {name: '移除第 1 段錄音'}))
        expect(notes(sheet)).toHaveLength(0)
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:voice-1')
    })

    it('已有五段時錄音鈕與上傳鈕都不能按,看得到上限說明', async () => {
        const five = Array.from({length: 5}, (_, i) => ({id: 30 + i, url: voiceUrl(i), duration: 10}))
        renderPage()
        const sheet = await openSheetAt('form', {pin: {...PIN, voice_notes: five}})

        expect(notes(sheet)).toHaveLength(5)
        expect(recordButton(sheet)).toBeDisabled()
        expect(uploadButton(sheet)).toBeDisabled()
        expect(within(sheet).getByTestId('voice-limit-note')).toHaveTextContent('一個地點最多 5 段錄音')
    })

    it('錄音欄每一顆按鈕都有手機 App 的手感(按下狀態、滑鼠移上、焦點框、44px)', async () => {
        renderPage()
        const sheet = await openNewForm()
        await recordFor(sheet, 5)
        await waitFor(() => expect(notes(sheet)).toHaveLength(1))

        const field = within(sheet).getByTestId('voice-record-button').closest('.space-y-3')
        expect(clickablesMissingAppFeel(field)).toEqual([])
    })
})

describe('錄音欄:上傳現成的音檔(決策 24vsz-1 第 11 點)', () => {
    it('選一個音檔:多一段,長度是讀出來的', async () => {
        renderPage()
        const sheet = await openNewForm()
        expect(within(sheet).getByTestId('voice-file-input').getAttribute('accept')).toContain('audio/*')

        pickAudio(sheet, audioFile())

        await waitFor(() => expect(notes(sheet)).toHaveLength(1))
        expect(within(sheet).getByTestId('voice-note-time')).toHaveTextContent('0:42')
    })

    it('超過三分鐘的音檔:沒有加進去,看得到說明', async () => {
        readAudioDuration.mockResolvedValue(200)
        renderPage()
        const sheet = await openNewForm()

        pickAudio(sheet, audioFile('long.m4a'))

        expect(await within(sheet).findByText('這個音檔長 3:20,超過 3 分鐘,沒有加進來。')).toBeInTheDocument()
        expect(notes(sheet)).toHaveLength(0)
    })

    it('只超過三分鐘一點點(180.5 秒)的音檔也擋下,說明裡的長度進位成 3:01', async () => {
        readAudioDuration.mockResolvedValue(180.5)
        renderPage()
        const sheet = await openNewForm()

        pickAudio(sheet, audioFile('long.m4a'))

        expect(await within(sheet).findByText('這個音檔長 3:01,超過 3 分鐘,沒有加進來。')).toBeInTheDocument()
        expect(notes(sheet)).toHaveLength(0)
    })

    it('剛好三分鐘的音檔:加得進去', async () => {
        readAudioDuration.mockResolvedValue(180)
        renderPage()
        const sheet = await openNewForm()

        pickAudio(sheet, audioFile('full.m4a'))

        await waitFor(() => expect(notes(sheet)).toHaveLength(1))
        expect(within(sheet).getByTestId('voice-note-time')).toHaveTextContent('3:00')
    })

    it('超過 10 MB 的音檔:不讀長度就擋下並說明', async () => {
        renderPage()
        const sheet = await openNewForm()

        pickAudio(sheet, audioFile('big.wav', 10240 * 1024 + 1))

        expect(await within(sheet).findByText('這個音檔超過 10 MB,沒有加進來。')).toBeInTheDocument()
        expect(readAudioDuration).not.toHaveBeenCalled()
        expect(notes(sheet)).toHaveLength(0)
    })

    it('讀不了的檔(不是音檔、瀏覽器不支援的格式):沒有加進去,看得到說明', async () => {
        readAudioDuration.mockRejectedValue(new AudioUnreadableError())
        renderPage()
        const sheet = await openNewForm()

        pickAudio(sheet, new File(['hello'], 'note.txt', {type: 'text/plain'}))

        expect(await within(sheet).findByText(zh['travel_pins.voice.file_unreadable'])).toBeInTheDocument()
        expect(notes(sheet)).toHaveLength(0)
    })
})

describe('麥克風被拒絕或裝置不能錄:講明原因,上傳那條路照樣能用(決策 24vsz-1 第 11 點)', () => {
    it('取得麥克風失敗(權限被拒):看得到說明,上傳音檔的入口仍可用', async () => {
        navigator.mediaDevices.getUserMedia.mockRejectedValue(Object.assign(new Error('denied'), {name: 'NotAllowedError'}))
        renderPage()
        const sheet = await openNewForm()

        fireEvent.click(recordButton(sheet))

        expect(await within(sheet).findByTestId('voice-recorder-error')).toHaveTextContent('沒有麥克風權限')
        expect(within(sheet).queryByText('正在錄音')).toBeNull()
        expect(uploadButton(sheet)).toBeEnabled()
        pickAudio(sheet, audioFile())
        await waitFor(() => expect(notes(sheet)).toHaveLength(1))
    })

    it('瀏覽器不支援在網頁裡錄音:看得到說明,上傳音檔的入口仍可用', async () => {
        delete window.MediaRecorder
        renderPage()
        const sheet = await openNewForm()

        fireEvent.click(recordButton(sheet))

        expect(await within(sheet).findByTestId('voice-recorder-error')).toHaveTextContent('這個瀏覽器不支援在網頁裡錄音')
        expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled()
        expect(uploadButton(sheet)).toBeEnabled()
    })
})

describe('錄音在按「儲存」之後才進主機(決策 24vsz-1 第 11 點、決策 23vsz-1 第 12 點)', () => {
    it('錄一段後按取消:沒有任何上傳請求', async () => {
        renderPage()
        const sheet = await openNewForm()
        await recordFor(sheet, 8)
        await waitFor(() => expect(notes(sheet)).toHaveLength(1))

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.cancel_button']}))
        fireEvent.click(await screen.findByText(zh['travel_pins.unsaved_modal.discard_button']))

        await waitFor(() => expect(screen.queryByTestId('pin-sheet')).toBeNull())
        expect(writes).toEqual([])
    })

    it('錄到一半按取消:麥克風放掉,沒有任何請求', async () => {
        renderPage()
        const sheet = await openNewForm()
        fireEvent.click(recordButton(sheet))
        await within(sheet).findByText('正在錄音')

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.cancel_button']}))
        fireEvent.click(await screen.findByText(zh['travel_pins.unsaved_modal.discard_button']))

        await waitFor(() => expect(screen.queryByTestId('pin-sheet')).toBeNull())
        expect(track.stop).toHaveBeenCalled()
        expect(writes).toEqual([])
    })

    it('錄一段、上傳一段後按儲存:同一個請求送出兩段,各帶檔與長度', async () => {
        renderPage()
        const sheet = await openNewForm()
        await recordFor(sheet, 12)
        await waitFor(() => expect(notes(sheet)).toHaveLength(1))
        pickAudio(sheet, audioFile())
        await waitFor(() => expect(notes(sheet)).toHaveLength(2))
        expect(writes).toEqual([])

        await waitFor(() => expect(within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']})).toBeEnabled())
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.save_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        const [write] = writes
        expect(write).toMatchObject({method: 'POST', path: expect.stringMatching(/\/travel-pins$/)})
        expect(write.type).toContain('multipart/form-data')
        expect(write.body['voice_notes[0][file]']).toMatchObject({type: 'audio/mp4'})
        expect(write.body['voice_notes[0][duration]']).toBe('12')
        expect(write.body['voice_notes[1][file]']).toMatchObject({type: 'audio/x-m4a', size: 2048})
        expect(write.body['voice_notes[1][duration]']).toBe('42')
        expect(write.body).not.toHaveProperty('photos')
    })

    it('修改時移除一段:送剩下那段的 id,後端刪掉被拿掉的檔', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {pin: PIN})
        fireEvent.click(within(sheet).getByRole('button', {name: '移除第 1 段錄音'}))

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0]).toMatchObject({method: 'PUT', body: {voice_notes: [{id: 22}]}})
    })

    it('修改時沒動錄音:不帶錄音清單', async () => {
        renderPage()
        const sheet = await openSheetAt('form', {pin: PIN})
        fireEvent.change(sheet.querySelector('#pin-note'), {target: {value: 'changed'}})

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']}))

        await waitFor(() => expect(writes).toHaveLength(1))
        expect(writes[0].body).not.toHaveProperty('voice_notes')
    })
})

describe('地圖點內容上的錄音:邊聽邊滑照片(決策 24vsz-1 第 11 點)', () => {
    it('列出每一段與長度;按播放後切到下一張照片、打開又關掉照片放大畫面,都還在播放', async () => {
        renderPage()
        const sheet = await openSheetAt('display', {pin: PIN, pinId: PIN.id})

        expect(within(sheet).getAllByTestId('voice-note')).toHaveLength(2)
        expect(within(sheet).getAllByTestId('voice-note-time').map((el) => el.textContent)).toEqual(['1:05', '0:12'])

        fireEvent.click(within(sheet).getByRole('button', {name: '播放第 1 段錄音'}))
        expect(useVoicePlayerStore.getState()).toMatchObject({playing: true, key: 'pin-7-voice-21'})
        const pausesBefore = HTMLMediaElement.prototype.pause.mock.calls.length
        expect(within(sheet).getAllByTestId('voice-note-time')[0]).toHaveTextContent('0:00 / 1:05')

        fireEvent.click(within(sheet).getByRole('button', {name: '下一張'}))
        expect(within(sheet).getByTestId('photo-position')).toHaveTextContent('2 / 3')
        expect(within(sheet).getByRole('button', {name: '暫停第 1 段錄音'})).toHaveAttribute('aria-pressed', 'true')

        fireEvent.click(within(sheet).getByRole('button', {name: '看第 2 張照片(共 3 張)'}))
        expect(await screen.findByTestId('photo-viewer')).toBeInTheDocument()
        fireEvent.click(within(screen.getByTestId('photo-viewer')).getByRole('button', {name: '下一張'}))
        expect(useVoicePlayerStore.getState().playing).toBe(true)

        act(() => useModalStore.getState().stepBack())
        await waitFor(() => expect(screen.queryByTestId('photo-viewer')).toBeNull())
        expect(screen.getByRole('button', {name: '暫停第 1 段錄音'})).toHaveAttribute('aria-pressed', 'true')
        expect(HTMLMediaElement.prototype.pause.mock.calls.length).toBe(pausesBefore)
    })

    it('關掉這個點的面板時停止播放', async () => {
        renderPage()
        const sheet = await openSheetAt('display', {pin: PIN, pinId: PIN.id})
        fireEvent.click(within(sheet).getByRole('button', {name: '播放第 2 段錄音'}))
        expect(useVoicePlayerStore.getState().playing).toBe(true)

        act(() => useModalStore.getState().stepBack())

        await waitFor(() => expect(screen.queryByTestId('pin-sheet')).toBeNull())
        expect(useVoicePlayerStore.getState()).toMatchObject({playing: false, key: null})
        expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled()
    })

    it('換到另一個點也停止播放', async () => {
        renderPage()
        const sheet = await openSheetAt('display', {pin: PIN, pinId: PIN.id})
        fireEvent.click(within(sheet).getByRole('button', {name: '播放第 1 段錄音'}))

        act(() => useModalStore.getState().openModal('display', {pin: {...PIN, id: 9}, pinId: 9}))

        expect(useVoicePlayerStore.getState().playing).toBe(false)
    })

    it('這台瀏覽器播不出來的那一段:看得到說明,不是安靜地沒聲音', async () => {
        HTMLMediaElement.prototype.play.mockImplementation(() => Promise.reject(new Error('NotSupportedError')))
        renderPage()
        const sheet = await openSheetAt('display', {pin: PIN, pinId: PIN.id})

        fireEvent.click(within(sheet).getByRole('button', {name: '播放第 1 段錄音'}))

        expect(await within(sheet).findByText(zh['travel_pins.voice.cannot_play'])).toBeInTheDocument()
        expect(within(sheet).getByRole('button', {name: '播放第 1 段錄音'})).toHaveAttribute('aria-pressed', 'false')
    })

    it('沒有錄音的點:沒有錄音那一區', async () => {
        renderPage()
        const sheet = await openSheetAt('display', {pin: {...PIN, voice_notes: []}, pinId: PIN.id})

        expect(within(sheet).queryByTestId('pin-voice-notes')).toBeNull()
    })
})

describe('英文介面看不到漏翻的字', () => {
    const visibleKeys = () => (document.body.textContent.match(/travel_pins\.[\w.]+/g) || [])

    it('錄音欄(錄音中、錄好、上限、麥克風被拒)與地圖點內容的錄音都沒有未翻譯的鍵名', async () => {
        renderPage('en', en)
        let sheet = await openNewForm()
        fireEvent.click(within(sheet).getByRole('button', {name: /Record/}))
        await within(sheet).findByText('Recording')
        expect(visibleKeys()).toEqual([])
        clock += 4_000
        fireEvent.click(within(sheet).getByRole('button', {name: 'Stop recording'}))
        await waitFor(() => expect(notes(sheet)).toHaveLength(1))
        expect(within(sheet).getByRole('button', {name: 'Play voice note 1'})).toBeInTheDocument()
        expect(visibleKeys()).toEqual([])

        navigator.mediaDevices.getUserMedia.mockRejectedValue(Object.assign(new Error('denied'), {name: 'NotAllowedError'}))
        fireEvent.click(recordButton(sheet))
        expect(await within(sheet).findByTestId('voice-recorder-error')).toHaveTextContent('No microphone permission')
        expect(visibleKeys()).toEqual([])

        act(() => useModalStore.getState().closeModal())
        sheet = await openSheetAt('display', {pin: PIN, pinId: PIN.id})
        expect(within(sheet).getByText('Voice notes')).toBeInTheDocument()
        expect(visibleKeys()).toEqual([])
    })

    it('這張票新增的每一個字串鍵,兩份翻譯檔都有', () => {
        const ours = (messages) => Object.keys(messages).filter((key) => key.startsWith('travel_pins.voice.') || key === 'travel_pins.popup.voice_notes')
        expect(ours(zh).length).toBeGreaterThan(20)
        expect(ours(zh).filter((key) => !(key in en))).toEqual([])
        expect(ours(en).filter((key) => !(key in zh))).toEqual([])
    })
})
