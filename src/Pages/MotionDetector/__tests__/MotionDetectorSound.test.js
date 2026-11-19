/* eslint-disable import/first */
import React from 'react'
import {render, screen, fireEvent, act} from '@testing-library/react'

// 票 28vsz:iPhone Safari 啟動後沒聲音,三個可能成因一起修 ——
// 靜音鍵(音效工作階段設成播放型)、「被打斷」也要叫醒、偵測中碰一下畫面就在那次觸碰裡叫醒;
// 另外聲音出問題時按鈕上方出紅字。這裡用真的 useAudioGenerator,只把瀏覽器的音效引擎與音檔清單換成假的;
// 感測器 hook 換成假的,並抓下這一頁交給它的 onLevelChange,當成「偵測到某一級」。
const motion = vi.hoisted(() => ({onLevelChange: null}))
const engine = vi.hoisted(() => ({ctx: null, sources: [], fetch: null}))

vi.mock('../hooks/useDeviceMotion', async () => {
    const {useState} = await import('react')
    const useDeviceMotion = (options) => {
        motion.onLevelChange = options.onLevelChange
        const [permissionStatus, setStatus] = useState('unknown')
        return {
            level: 0, isListening: false, error: null, permissionStatus, isSupported: true,
            needsUserGesture: false, debugInfo: {},
            requestPermission: () => {
                setStatus('granted')
                return Promise.resolve(true)
            },
        }
    }
    return {default: useDeviceMotion, useDeviceMotion}
})

vi.mock('../utils/audioGenerator', () => ({
    getAudioContext: () => engine.ctx,
    preloadMotionAudio: (url) => Promise.resolve({type: 'buffer', buffer: {duration: 1, url}}),
    stopAudioInstance: () => {},
}))
vi.mock('../../../APIs/motionAudios', () => ({fetchMotionAudios: () => engine.fetch()}))

vi.mock('../utils/deviceVibration', () => ({
    vibrateShort: () => {},
    vibrateDouble: () => {},
    vibrateProgress: () => {},
}))

import MotionDetector from '..'

const node = () => ({connect: vi.fn(), disconnect: vi.fn()})
const fakeContext = (state) => ({
    state,
    currentTime: 0,
    destination: {},
    resume: vi.fn(() => Promise.resolve()),
    createGain: () => ({
        ...node(),
        gain: {setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn()},
    }),
    createBufferSource: () => {
        const source = {...node(), buffer: null, onended: null, start: vi.fn()}
        engine.sources.push(source)
        return source
    },
})

const records = (...levels) => levels.map((level) => ({id: level, level, audio_url: `https://x/${level}.mp3`}))

const toggle = () => screen.getByRole('button', {name: /^(啟用|停用)$/})
const flush = () => act(async () => {})
const holdAndRelease = async () => {
    fireEvent.touchStart(toggle())
    act(() => vi.advanceTimersByTime(3000))
    fireEvent.touchEnd(toggle())
    await flush()
}
const detect = (level) => act(() => motion.onLevelChange(level))

beforeEach(() => {
    vi.useFakeTimers()
    engine.ctx = fakeContext('running')
    engine.sources = []
    engine.fetch = () => Promise.resolve(records(1, 2, 3))
    vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve())
    vi.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
})
afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    delete navigator.audioSession
})

describe('motion detector sound: silent switch', () => {
    it('sets the audio session to playback when sound is unlocked on release', async () => {
        const audioSession = {type: 'auto'}
        Object.defineProperty(navigator, 'audioSession', {configurable: true, value: audioSession})
        render(<MotionDetector/>)
        await flush()
        expect(audioSession.type).toBe('auto')

        await holdAndRelease()

        expect(audioSession.type).toBe('playback')
        expect(toggle()).toHaveTextContent('停用')
    })

    it('starts without an audio session', async () => {
        expect('audioSession' in navigator).toBe(false)
        render(<MotionDetector/>)
        await flush()

        await holdAndRelease()

        expect(toggle()).toHaveTextContent('停用')
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
})

describe('motion detector sound: wake the audio engine before playing', () => {
    it.each(['interrupted', 'suspended'])('wakes it from %s and plays the detected level', async (state) => {
        render(<MotionDetector/>)
        await flush()
        engine.ctx.state = state

        detect(2)

        expect(engine.ctx.resume).toHaveBeenCalled()
        expect(engine.sources).toHaveLength(1)
        expect(engine.sources[0].buffer).toEqual({duration: 1, url: 'https://x/2.mp3'})
        expect(engine.sources[0].start).toHaveBeenCalled()
    })

    it('does not poke a running engine', async () => {
        render(<MotionDetector/>)
        await flush()

        detect(1)

        expect(engine.ctx.resume).not.toHaveBeenCalled()
        expect(engine.sources[0].start).toHaveBeenCalled()
    })
})

describe('motion detector sound: a touch while running wakes the engine', () => {
    it.each(['touchEnd', 'touchStart', 'click'])('wakes it inside the %s handler itself', async (kind) => {
        render(<MotionDetector/>)
        await flush()
        await holdAndRelease()
        expect(toggle()).toHaveTextContent('停用')
        engine.ctx.state = 'suspended'
        engine.ctx.resume.mockClear()

        fireEvent[kind](document.body)
        // 觸碰處理一回來就要已經叫過(不在 await 之後)
        expect(engine.ctx.resume).toHaveBeenCalledTimes(1)
    })

    it('leaves a running engine alone', async () => {
        render(<MotionDetector/>)
        await flush()
        await holdAndRelease()
        engine.ctx.resume.mockClear()

        fireEvent.touchEnd(document.body)
        expect(engine.ctx.resume).not.toHaveBeenCalled()
    })

    it('does not listen before it is running, nor after it stops', async () => {
        render(<MotionDetector/>)
        await flush()
        engine.ctx.state = 'suspended'

        fireEvent.touchEnd(document.body)
        expect(engine.ctx.resume).not.toHaveBeenCalled()

        await holdAndRelease()
        await holdAndRelease()
        expect(toggle()).toHaveTextContent('啟用')
        engine.ctx.resume.mockClear()

        fireEvent.touchEnd(document.body)
        expect(engine.ctx.resume).not.toHaveBeenCalled()
    })
})

describe('motion detector sound: red text above the button when sound goes wrong', () => {
    it('shows when the sound list fails to load, and keeps showing when a level is detected', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
        engine.fetch = () => Promise.reject(new Error('Network Error'))
        render(<MotionDetector/>)
        await flush()

        expect(screen.getByRole('alert')).toHaveTextContent('音效載入失敗')

        detect(1)
        expect(screen.getByRole('alert')).toHaveTextContent('音效載入失敗')
    })

    it('shows when the detected level has no sound file', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
        engine.fetch = () => Promise.resolve(records(1, 2))
        render(<MotionDetector/>)
        await flush()
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        detect(3)

        expect(screen.getByRole('alert')).toHaveTextContent('第 3 級沒有音檔')
    })

    it('shows when playback throws', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
        render(<MotionDetector/>)
        await flush()
        const create = engine.ctx.createBufferSource
        engine.ctx.createBufferSource = () => {
            const source = create()
            source.start = () => {
                throw new Error('boom')
            }
            return source
        }

        detect(1)

        expect(screen.getByRole('alert')).toHaveTextContent('音效播放出錯')
    })

    it('shows nothing when sound works', async () => {
        render(<MotionDetector/>)
        await flush()

        detect(1)

        expect(engine.sources[0].start).toHaveBeenCalled()
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
})
