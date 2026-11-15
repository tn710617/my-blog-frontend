/* eslint-disable import/first */
import {renderHook, act} from '@testing-library/react'

// 票 26vsz:每次啟動(放手那一刻)都要把音效環境叫醒,不能只在第一次;
// iPhone 只在使用者手指動作的當下准網頁開聲音,之後被系統暫停的音效環境要靠下一次啟動的手勢叫醒
const ctx = vi.hoisted(() => ({resume: null}))

vi.mock('../utils/audioGenerator', () => ({
    getAudioContext: () => ({state: 'suspended', resume: ctx.resume}),
    preloadMotionAudio: vi.fn(),
    stopAudioInstance: vi.fn(),
}))
vi.mock('../../../APIs/motionAudios', () => ({fetchMotionAudios: () => new Promise(() => {})}))

import useAudioGenerator from '../hooks/useAudioGenerator'

describe('useAudioGenerator unlock', () => {
    beforeEach(() => {
        ctx.resume = vi.fn(() => Promise.resolve())
        vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve())
        vi.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
    })
    afterEach(() => vi.restoreAllMocks())

    it('resumes the audio context on every unlock, not only the first', async () => {
        const {result} = renderHook(() => useAudioGenerator())

        await act(async () => result.current.unlock())
        await act(async () => result.current.unlock())

        expect(ctx.resume).toHaveBeenCalledTimes(2)
    })
})
