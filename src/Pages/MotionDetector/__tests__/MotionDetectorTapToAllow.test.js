/* eslint-disable import/first */
import React from 'react'
import {render, screen, fireEvent, act} from '@testing-library/react'

// 票 27vsz:iPhone 上的 Chrome 不把「按住 3 秒後放開」算成使用者動作,放手時要感測器權限會丟
// NotAllowedError。那時才多一顆「點一下允許感測器」,點那一下要權限、開聲音;拿到權限後照原本
// 按住 3 秒放開啟動。這裡用真的 useDeviceMotion,只把瀏覽器的 DeviceMotionEvent.requestPermission 換成假的。
const audio = vi.hoisted(() => ({unlock: null, stop: null, play: null}))

vi.mock('../hooks/useAudioGenerator', () => {
    const useAudioGenerator = () => ({
        play: audio.play, stop: audio.stop, unlock: audio.unlock,
        isPlaying: false, currentLevel: null, error: null, isLoading: false, isReady: false,
    })
    return {default: useAudioGenerator, useAudioGenerator}
})

vi.mock('../utils/deviceVibration', () => ({
    vibrateShort: () => {},
    vibrateDouble: () => {},
    vibrateProgress: () => {},
}))

import MotionDetector from '..'

const TAP_TO_ALLOW = '點一下允許感測器'

const toggle = () => screen.getByRole('button', {name: /^(啟用|停用)$/})
const tapToAllow = () => screen.queryByRole('button', {name: TAP_TO_ALLOW})
const flush = () => act(async () => {})

const holdAndRelease = async () => {
    fireEvent.touchStart(toggle())
    act(() => vi.advanceTimersByTime(3000))
    fireEvent.touchEnd(toggle())
    await flush()
}

const domError = (name, message) => Object.assign(new Error(message), {name})
const needsGesture = () => domError(
    'NotAllowedError',
    'Requesting device motion access requires a user gesture to prompt',
)

describe('motion detector: tap to allow when the release is not a user gesture (iPhone Chrome)', () => {
    let requestPermission

    beforeEach(() => {
        vi.useFakeTimers()
        requestPermission = vi.fn()
        vi.stubGlobal('DeviceMotionEvent', class {
            static requestPermission(...args) {
                return requestPermission(...args)
            }
        })
        audio.unlock = vi.fn()
        audio.stop = vi.fn()
        audio.play = vi.fn()
    })
    afterEach(() => {
        vi.unstubAllGlobals()
        vi.useRealTimers()
    })

    it('shows the tap-to-allow button and stays off when the release-time request fails with NotAllowedError', async () => {
        requestPermission.mockRejectedValue(needsGesture())
        render(<MotionDetector/>)
        expect(tapToAllow()).not.toBeInTheDocument()

        await holdAndRelease()

        expect(tapToAllow()).toBeInTheDocument()
        expect(toggle()).toHaveTextContent('啟用')
    })

    it.each([
        ['granted', () => requestPermission.mockResolvedValue('granted')],
        ['denied', () => requestPermission.mockResolvedValue('denied')],
        ['another kind of error', () => requestPermission.mockRejectedValue(domError('SecurityError', 'nope'))],
    ])('does not show the tap-to-allow button when the request is %s', async (label, arrange) => {
        arrange()
        render(<MotionDetector/>)

        await holdAndRelease()

        expect(tapToAllow()).not.toBeInTheDocument()
        if (label === 'denied') {
            expect(screen.getByText('權限被拒絕')).toBeInTheDocument()
        }
        if (label === 'another kind of error') {
            expect(screen.getByText('申請權限失敗：nope')).toBeInTheDocument()
        }
    })

    it('asks for the sensor and unlocks sound inside the tap itself, then starts on the next hold-and-release', async () => {
        requestPermission.mockRejectedValueOnce(needsGesture())
        render(<MotionDetector/>)
        await holdAndRelease()
        expect(requestPermission).toHaveBeenCalledTimes(1)
        audio.unlock.mockClear()

        let resolveTap
        requestPermission.mockImplementationOnce(() => new Promise((resolve) => {
            resolveTap = resolve
        }))
        fireEvent.click(tapToAllow())
        // 點擊處理一回來就要已經發出(不在 await 之後)
        expect(requestPermission).toHaveBeenCalledTimes(2)
        expect(audio.unlock).toHaveBeenCalledTimes(1)

        await act(async () => resolveTap('granted'))

        expect(tapToAllow()).not.toBeInTheDocument()
        expect(screen.queryByText(/申請權限失敗/)).not.toBeInTheDocument()
        // 點完只拿權限,不自動啟動
        expect(toggle()).toHaveTextContent('啟用')

        await holdAndRelease()

        expect(toggle()).toHaveTextContent('停用')
        expect(requestPermission).toHaveBeenCalledTimes(2)
    })
})
