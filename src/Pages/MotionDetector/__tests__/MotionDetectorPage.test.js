/* eslint-disable import/first */
import React from 'react'
import {render, screen, fireEvent, act} from '@testing-library/react'

// 票 28vsz:畫面重做(只留用得到的)、偵測中螢幕保持亮著、靈敏度記在這支手機的瀏覽器裡。
// 感測器與音效兩支 hook 換成假的;螢幕保持亮著與靈敏度用真的,只把瀏覽器介面換成假的。
const motion = vi.hoisted(() => ({
    initial: 'unknown', setStatus: null, requestPermission: null,
    isSupported: true, error: null, needsUserGesture: false,
}))
const audio = vi.hoisted(() => ({unlock: null, stop: null, play: null, error: null}))

vi.mock('../hooks/useDeviceMotion', async () => {
    const {useState} = await import('react')
    const useDeviceMotion = () => {
        const [permissionStatus, setStatus] = useState(motion.initial)
        motion.setStatus = setStatus
        return {
            level: 0, isListening: false, error: motion.error, permissionStatus,
            isSupported: motion.isSupported, needsUserGesture: motion.needsUserGesture,
            requestPermission: motion.requestPermission, debugInfo: {},
        }
    }
    return {default: useDeviceMotion, useDeviceMotion}
})

vi.mock('../hooks/useAudioGenerator', () => {
    const useAudioGenerator = () => ({
        play: audio.play, stop: audio.stop, unlock: audio.unlock,
        isPlaying: false, currentLevel: null, error: audio.error, isLoading: false, isReady: false,
    })
    return {default: useAudioGenerator, useAudioGenerator}
})

vi.mock('../utils/deviceVibration', () => ({
    vibrateShort: () => {},
    vibrateDouble: () => {},
    vibrateProgress: () => {},
}))

import MotionDetector from '..'
import zhTW from '../../../locales/zh-TW.json'
import {clickablesMissingAppFeel} from '../../../testUtils/clickableFeel'

const toggle = () => screen.getByRole('button', {name: /^(啟用|停用)$/})
const slider = () => screen.getByRole('slider', {name: '靈敏度'})
const flush = () => act(async () => {})

const holdAndRelease = async () => {
    fireEvent.touchStart(toggle())
    act(() => vi.advanceTimersByTime(3000))
    fireEvent.touchEnd(toggle())
    await flush()
}

const setVisibility = (state) => {
    Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => state})
    act(() => {
        document.dispatchEvent(new Event('visibilitychange'))
    })
}

beforeEach(() => {
    vi.useFakeTimers()
    window.localStorage.clear()
    motion.initial = 'unknown'
    motion.isSupported = true
    motion.error = null
    motion.needsUserGesture = false
    motion.requestPermission = vi.fn(() => {
        motion.setStatus('granted')
        return Promise.resolve(true)
    })
    audio.unlock = vi.fn()
    audio.stop = vi.fn()
    audio.play = vi.fn()
    audio.error = null
})
afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    delete document.visibilityState
    delete navigator.wakeLock
})

describe('motion detector page: only what is used on the bed', () => {
    const expectKeptAndRemoved = () => {
        expect(screen.getByRole('heading', {name: '動作偵測'})).toBeInTheDocument()
        // 全螢幕蓋住導覽列,頁內要有出口(需求方 2026-11-20 拷問定)
        expect(screen.getByRole('link', {name: '回首頁'})).toHaveAttribute('href', '/')
        expect(screen.getByRole('status', {name: '強度'})).toBeInTheDocument()
        expect(slider()).toBeInTheDocument()
        expect(screen.getByText('100%')).toBeInTheDocument()
        expect(screen.getByRole('button', {name: '重置'})).toBeInTheDocument()
        expect(toggle()).toBeInTheDocument()

        expect(screen.queryByText(/已授予權限/)).not.toBeInTheDocument()
        expect(screen.queryByText(/將手機平放/)).not.toBeInTheDocument()
        expect(screen.queryByRole('button', {name: '−5%'})).not.toBeInTheDocument()
        expect(screen.queryByRole('button', {name: '+5%'})).not.toBeInTheDocument()
        expect(screen.queryByText(/閾值/)).not.toBeInTheDocument()
        expect(screen.queryByText(/拖曳/)).not.toBeInTheDocument()
        expect(screen.queryByText(/震動資訊/)).not.toBeInTheDocument()
        expect(screen.queryByText(/事件計數/)).not.toBeInTheDocument()
        expect(screen.queryByText('運動檢測器')).not.toBeInTheDocument()
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    }

    it('before permission', () => {
        render(<MotionDetector/>)
        expectKeptAndRemoved()
        expect(screen.getByText('按滿 3 秒後放開以啟動')).toBeInTheDocument()
    })

    it('permission granted, not running', () => {
        motion.initial = 'granted'
        render(<MotionDetector/>)
        expectKeptAndRemoved()
        expect(screen.getByText('按滿 3 秒後放開以啟動')).toBeInTheDocument()
    })

    it('running', async () => {
        motion.initial = 'granted'
        render(<MotionDetector/>)
        await holdAndRelease()
        expect(toggle()).toHaveTextContent('停用')
        expectKeptAndRemoved()
        expect(screen.getByText('長按按鈕 3 秒停用')).toBeInTheDocument()
    })

    it('shows the red text and the tap-to-allow button right above the start button', () => {
        motion.error = '申請權限失敗：x'
        motion.needsUserGesture = true
        audio.error = '音效載入失敗：Network Error'
        render(<MotionDetector/>)

        const alerts = screen.getAllByRole('alert')
        expect(alerts.map((el) => el.textContent)).toEqual(['申請權限失敗：x', '音效載入失敗：Network Error'])
        const tap = screen.getByRole('button', {name: '點一下允許感測器'})
        for (const above of [...alerts, tap]) {
            expect(above.compareDocumentPosition(toggle()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        }
        // 正上方:紅字與點一下按鈕跟啟用鈕在同一區,之間沒有靈敏度拉桿
        expect(slider().compareDocumentPosition(alerts[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it('lays out top to bottom: title, intensity, sensitivity, red text, start button, hint', () => {
        audio.error = '音效載入失敗：x'
        render(<MotionDetector/>)

        const order = [
            screen.getByRole('heading', {name: '動作偵測'}),
            screen.getByRole('status', {name: '強度'}),
            slider(),
            screen.getByRole('alert'),
            toggle(),
            screen.getByText('按滿 3 秒後放開以啟動'),
        ]
        order.slice(1).forEach((el, i) => {
            expect(order[i].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        })
    })

    it('the mobile menu calls this page by the same name as its title', () => {
        // 選單「運動檢測器」→「動作偵測」(需求方 2026-11-20 拷問定;詞彙照票務 repo CONTEXT.md)
        render(<MotionDetector/>)
        expect(zhTW['nav.motion_detector']).toBe(screen.getByRole('heading').textContent.trim())
    })

    it('says the device is not supported, once', () => {
        motion.isSupported = false
        motion.error = '您的裝置不支援 DeviceMotion 感測器'
        render(<MotionDetector/>)

        expect(screen.getAllByRole('alert')).toHaveLength(1)
        expect(screen.getByRole('alert')).toHaveTextContent('不支援')
    })
})

describe('motion detector page: keeps the screen on while running', () => {
    const fakeWakeLock = () => {
        const sentinels = []
        const wakeLock = {
            request: vi.fn(() => {
                const sentinel = {released: false, release: vi.fn(() => {
                    sentinel.released = true
                    return Promise.resolve()
                })}
                sentinels.push(sentinel)
                return Promise.resolve(sentinel)
            }),
        }
        Object.defineProperty(navigator, 'wakeLock', {configurable: true, value: wakeLock})
        return {wakeLock, sentinels}
    }

    it('asks once on start and lets go on stop', async () => {
        const {wakeLock, sentinels} = fakeWakeLock()
        motion.initial = 'granted'
        render(<MotionDetector/>)
        expect(wakeLock.request).not.toHaveBeenCalled()

        await holdAndRelease()
        expect(wakeLock.request).toHaveBeenCalledTimes(1)
        expect(wakeLock.request).toHaveBeenCalledWith('screen')

        await holdAndRelease()
        expect(toggle()).toHaveTextContent('啟用')
        expect(sentinels[0].release).toHaveBeenCalled()
        expect(wakeLock.request).toHaveBeenCalledTimes(1)
    })

    it('asks again when the page comes back to the front while running', async () => {
        const {wakeLock} = fakeWakeLock()
        motion.initial = 'granted'
        render(<MotionDetector/>)
        await holdAndRelease()
        expect(wakeLock.request).toHaveBeenCalledTimes(1)

        setVisibility('hidden')
        expect(wakeLock.request).toHaveBeenCalledTimes(1)
        setVisibility('visible')
        await flush()
        expect(wakeLock.request).toHaveBeenCalledTimes(2)
    })

    it('starts normally without the screen wake lock interface', async () => {
        expect('wakeLock' in navigator).toBe(false)
        motion.initial = 'granted'
        render(<MotionDetector/>)

        await holdAndRelease()
        expect(toggle()).toHaveTextContent('停用')
    })

    it('starts normally when asking for the wake lock fails', async () => {
        const {wakeLock} = fakeWakeLock()
        wakeLock.request.mockImplementation(() => Promise.reject(new Error('NotAllowedError')))
        vi.spyOn(console, 'warn').mockImplementation(() => {})
        motion.initial = 'granted'
        render(<MotionDetector/>)

        await holdAndRelease()
        expect(toggle()).toHaveTextContent('停用')
    })
})

describe('motion detector page: sensitivity is remembered on this phone', () => {
    it('keeps the value across a remount', () => {
        const first = render(<MotionDetector/>)
        fireEvent.change(slider(), {target: {value: '1.75'}})
        expect(screen.getByText('175%')).toBeInTheDocument()
        first.unmount()

        render(<MotionDetector/>)
        expect(slider()).toHaveValue('1.75')
        expect(screen.getByText('175%')).toBeInTheDocument()
    })

    it('reset goes back to 100% and is remembered too', () => {
        const first = render(<MotionDetector/>)
        fireEvent.change(slider(), {target: {value: '2.5'}})
        fireEvent.click(screen.getByRole('button', {name: '重置'}))
        expect(screen.getByText('100%')).toBeInTheDocument()
        first.unmount()

        render(<MotionDetector/>)
        expect(slider()).toHaveValue('1')
    })

    it('ignores a stored value that is not a usable sensitivity', () => {
        for (const bad of ['abc', '99', '0']) {
            window.localStorage.setItem('motion-detector-sensitivity', bad)
            const view = render(<MotionDetector/>)
            expect(slider()).toHaveValue('1')
            view.unmount()
        }
    })

    it('works at 100% when the browser storage throws', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('SecurityError')
        })
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('QuotaExceededError')
        })
        render(<MotionDetector/>)
        expect(slider()).toHaveValue('1')
        expect(screen.getByText('100%')).toBeInTheDocument()

        fireEvent.change(slider(), {target: {value: '2'}})
        expect(screen.getByText('200%')).toBeInTheDocument()
    })
})

// 票 35vsz(決策 23vsz-1 第 2、6 點):手機與電腦兩種寬度都正式做好
describe('motion detector page: phone and desktop layout', () => {
    it('every link and button has a press state, hover, a visible Tab focus and a 44px tap area', () => {
        motion.needsUserGesture = true
        const {container} = render(<MotionDetector/>)
        expect(screen.getByRole('button', {name: '點一下允許感測器'})).toBeInTheDocument()
        expect(clickablesMissingAppFeel(container)).toEqual([])
        expect(slider()).toHaveClass('h-11')
    })

    // 31vsz 交辦:全螢幕外殼蓋在底部導覽(z-50)與頁首之上,「←」是頁內唯一的出口
    it('keeps the full-screen shell (100dvh tall) above the bottom nav and the header, with the content column capped', () => {
        const {container} = render(<MotionDetector/>)
        const shell = container.firstChild
        expect(shell).toHaveClass('fixed', 'z-[60]')
        // 高度用動態視窗高度(手機 App 體驗標準第 3 條):網址列伸縮時底部的啟用鈕不被吃掉
        expect(shell).toHaveClass('inset-x-0', 'top-0', 'h-[100dvh]')
        expect(shell).not.toHaveClass('inset-0')
        expect(shell.firstChild).toHaveClass('mx-auto', 'max-w-md')
    })

    // 全螢幕蓋住頁首與底部導覽:它們還在頁上,Tab 會走到被蓋住、看不見的連結。
    // 這一頁開著時把頁面以外的東西設成 inert(不能聚焦、不能點),離開這一頁就還原
    it('makes the covered header and nav unreachable by Tab while the page is open, and restores them on leave', () => {
        const app = document.createElement('div')
        app.id = 'root'
        document.body.appendChild(app)
        const header = document.createElement('header')
        header.innerHTML = '<a href="/">Learn or Die</a>'
        const outlet = document.createElement('div')
        const footer = document.createElement('footer')
        const shellWrap = document.createElement('div')
        shellWrap.append(header, outlet)
        app.append(shellWrap, footer)

        const {unmount} = render(<MotionDetector/>, {container: outlet})
        expect(header).toHaveAttribute('inert')
        expect(footer).toHaveAttribute('inert')
        expect(outlet).not.toHaveAttribute('inert')
        expect(shellWrap).not.toHaveAttribute('inert')
        // #root 以外(例如登入小視窗的 portal)不動,出 401 時登入小視窗照樣能用
        expect(app).not.toHaveAttribute('inert')

        unmount()
        expect(header).not.toHaveAttribute('inert')
        expect(footer).not.toHaveAttribute('inert')
        app.remove()
    })
})
