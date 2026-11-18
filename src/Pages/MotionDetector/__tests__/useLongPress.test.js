import {renderHook, act} from '@testing-library/react'
import useLongPress from '../hooks/useLongPress'

// 票 26vsz(需求方 2026-11-15 拍板 ②):一次長按只完成一次;短按(含手機補發的滑鼠事件)不留下倒數中的長按
const ev = (type) => ({type, preventDefault: () => {}})

const setup = () => {
    const onComplete = vi.fn()
    const onRelease = vi.fn()
    const {result} = renderHook(() => useLongPress({duration: 3000, onComplete, onRelease}))
    return {result, onComplete, onRelease}
}

describe('useLongPress', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it('fires completion exactly once when held past the duration and every timer runs out', () => {
        const {result, onComplete} = setup()

        act(() => result.current.start(ev('touchstart')))
        act(() => vi.advanceTimersByTime(3500))
        act(() => vi.runAllTimers())

        expect(onComplete).toHaveBeenCalledTimes(1)
        expect(result.current.isComplete).toBe(true)
        expect(result.current.isPressed).toBe(true)
    })

    it('reports on release whether the hold had completed', () => {
        const {result, onRelease} = setup()

        act(() => result.current.start(ev('touchstart')))
        act(() => vi.advanceTimersByTime(3000))
        act(() => result.current.end(ev('touchend')))

        expect(onRelease).toHaveBeenCalledTimes(1)
        expect(onRelease).toHaveBeenCalledWith({completed: true, cancelled: false})
        expect(result.current.isPressed).toBe(false)
        expect(vi.getTimerCount()).toBe(0)
    })

    it('treats touchcancel as a cancelled release', () => {
        const {result, onRelease} = setup()

        act(() => result.current.start(ev('touchstart')))
        act(() => vi.advanceTimersByTime(3000))
        act(() => result.current.end(ev('touchcancel')))

        expect(onRelease).toHaveBeenCalledWith({completed: true, cancelled: true})
    })

    it('leaves no running countdown after a tap followed by the emulated mouse events', () => {
        const {result, onComplete, onRelease} = setup()

        act(() => result.current.start(ev('touchstart')))
        act(() => result.current.end(ev('touchend')))
        act(() => result.current.start(ev('mousedown')))
        act(() => result.current.end(ev('mouseup')))
        act(() => vi.advanceTimersByTime(3500))

        expect(onComplete).not.toHaveBeenCalled()
        expect(onRelease).toHaveBeenCalledTimes(1)
        expect(onRelease).toHaveBeenCalledWith({completed: false, cancelled: false})
        expect(result.current.isPressed).toBe(false)
        expect(vi.getTimerCount()).toBe(0)
    })

    it('still works with a real mouse once the emulated-event window has passed', () => {
        const {result, onComplete} = setup()

        act(() => result.current.start(ev('touchstart')))
        act(() => result.current.end(ev('touchend')))
        act(() => vi.advanceTimersByTime(2000))
        act(() => result.current.start(ev('mousedown')))
        act(() => vi.advanceTimersByTime(3000))

        expect(onComplete).toHaveBeenCalledTimes(1)
    })

    it('does not restart the countdown when a second press arrives while already pressed', () => {
        const {result, onComplete} = setup()

        act(() => result.current.start(ev('touchstart')))
        act(() => vi.advanceTimersByTime(2000))
        act(() => result.current.start(ev('touchstart')))
        act(() => vi.advanceTimersByTime(1000))

        expect(onComplete).toHaveBeenCalledTimes(1)
    })
})
