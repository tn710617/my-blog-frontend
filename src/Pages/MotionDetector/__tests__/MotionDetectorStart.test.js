/* eslint-disable import/first */
import React from 'react'
import {render, screen, fireEvent, act} from '@testing-library/react'

// 票 26vsz:iPhone 只在手指動作的當下准網頁要感測器權限、開聲音 ⇒ 按滿 3 秒、放開手指那一刻才啟動,
// 要權限與開聲音都在放手的處理裡發出。感測器與音效兩支 hook 換成假的,只看這一頁怎麼叫它們。
const motion = vi.hoisted(() => ({initial: 'unknown', setStatus: null, requestPermission: null}))
const audio = vi.hoisted(() => ({unlock: null, stop: null, play: null}))
const vibration = vi.hoisted(() => ({vibrateShort: null, vibrateDouble: null, vibrateProgress: null}))

vi.mock('../hooks/useDeviceMotion', async () => {
    const {useState} = await import('react')
    const useDeviceMotion = () => {
        const [permissionStatus, setStatus] = useState(motion.initial)
        motion.setStatus = setStatus
        return {
            level: 0, isListening: false, error: null, permissionStatus, isSupported: true,
            requestPermission: motion.requestPermission, debugInfo: {},
        }
    }
    return {default: useDeviceMotion, useDeviceMotion}
})

vi.mock('../hooks/useAudioGenerator', () => {
    const useAudioGenerator = () => ({
        play: audio.play, stop: audio.stop, unlock: audio.unlock,
        isPlaying: false, currentLevel: null, error: null, isLoading: false, isReady: false,
    })
    return {default: useAudioGenerator, useAudioGenerator}
})

vi.mock('../utils/deviceVibration', () => ({
    vibrateShort: (...a) => vibration.vibrateShort(...a),
    vibrateDouble: (...a) => vibration.vibrateDouble(...a),
    vibrateProgress: (...a) => vibration.vibrateProgress(...a),
}))

import MotionDetector from '..'

const toggle = () => screen.getByRole('button', {name: /^(啟用|停用)$/})
const flush = () => act(async () => {})

const holdFor = (ms, kind = 'touch') => {
    fireEvent[kind === 'touch' ? 'touchStart' : 'mouseDown'](toggle())
    act(() => vi.advanceTimersByTime(ms))
}
const release = (kind = 'touch') => fireEvent[kind === 'touch' ? 'touchEnd' : 'mouseUp'](toggle())

describe('motion detector start (iPhone gesture timing)', () => {
    beforeEach(() => {
        vi.useFakeTimers()
        motion.initial = 'unknown'
        motion.requestPermission = vi.fn(() => {
            motion.setStatus('granted')
            return Promise.resolve(true)
        })
        audio.unlock = vi.fn()
        audio.stop = vi.fn()
        audio.play = vi.fn()
        vibration.vibrateShort = vi.fn()
        vibration.vibrateDouble = vi.fn()
        vibration.vibrateProgress = vi.fn()
    })
    afterEach(() => vi.useRealTimers())

    it('does not start at 3 seconds; starts on release, asking for the sensor and unlocking sound there', async () => {
        render(<MotionDetector/>)

        holdFor(3000)
        expect(toggle()).toHaveTextContent('啟用')
        expect(motion.requestPermission).not.toHaveBeenCalled()
        expect(audio.unlock).not.toHaveBeenCalled()

        release()
        expect(motion.requestPermission).toHaveBeenCalledTimes(1)
        expect(audio.unlock).toHaveBeenCalledTimes(1)
        await flush()

        expect(toggle()).toHaveTextContent('停用')
        expect(vibration.vibrateDouble).not.toHaveBeenCalled()
    })

    it('uses the permission granted while the finger was still down', async () => {
        render(<MotionDetector/>)

        holdFor(1000)
        act(() => motion.setStatus('granted'))
        act(() => vi.advanceTimersByTime(2000))
        release()
        await flush()

        expect(toggle()).toHaveTextContent('停用')
        expect(vibration.vibrateDouble).not.toHaveBeenCalled()
    })

    it('does not start when released before 3 seconds', async () => {
        render(<MotionDetector/>)

        holdFor(2000)
        release()
        await flush()

        expect(toggle()).toHaveTextContent('啟用')
        expect(motion.requestPermission).not.toHaveBeenCalled()
    })

    it('stays off when the sensor permission is refused', async () => {
        motion.requestPermission = vi.fn(() => {
            motion.setStatus('denied')
            return Promise.resolve(false)
        })
        render(<MotionDetector/>)

        holdFor(3000)
        release()
        await flush()

        expect(toggle()).toHaveTextContent('啟用')
        expect(vibration.vibrateDouble).toHaveBeenCalled()
    })

    it('stops after a 3-second hold while running, and does not switch back on when every timer runs and the finger lifts', async () => {
        motion.initial = 'granted'
        render(<MotionDetector/>)
        holdFor(3000)
        release()
        await flush()
        expect(toggle()).toHaveTextContent('停用')

        holdFor(3000)
        expect(toggle()).toHaveTextContent('啟用')
        expect(audio.stop).toHaveBeenCalled()

        act(() => vi.runAllTimers())
        release()
        await flush()
        act(() => vi.runAllTimers())

        expect(toggle()).toHaveTextContent('啟用')
    })

    it('a tap with the emulated mouse events leaves nothing counting down', async () => {
        render(<MotionDetector/>)

        fireEvent.touchStart(toggle())
        fireEvent.touchEnd(toggle())
        fireEvent.mouseDown(toggle())
        fireEvent.mouseUp(toggle())
        act(() => vi.advanceTimersByTime(3500))
        await flush()

        expect(toggle()).toHaveTextContent('啟用')
        expect(motion.requestPermission).not.toHaveBeenCalled()
        expect(vi.getTimerCount()).toBe(0)
    })

    it('tells the user to hold then release, and when they can let go', () => {
        render(<MotionDetector/>)
        expect(screen.getByText('按滿 3 秒後放開以啟動')).toBeInTheDocument()

        holdFor(1500)
        expect(screen.getByText(/按住中/)).toBeInTheDocument()

        act(() => vi.advanceTimersByTime(1500))
        // 按鈕下方的提示字,以及緊貼按鈕的進度字(提示字被進度條擠出畫面時仍看得到)
        expect(screen.getAllByText('可以放開了')).toHaveLength(2)
        expect(vibration.vibrateShort).toHaveBeenCalled()
    })

    it('works with a desktop mouse as well', async () => {
        render(<MotionDetector/>)

        holdFor(3000, 'mouse')
        release('mouse')
        await flush()

        expect(toggle()).toHaveTextContent('停用')
    })
})
