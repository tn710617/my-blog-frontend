import React from 'react'
import {render, screen, fireEvent, act, renderHook, within} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import {vi} from 'vitest'
import en from '../../locales/en.json'
import PostFormLayout from '../PostFormLayout'
import useKeyboardInset from '../../hooks/useKeyboardInset'

// 票 36vsz(決策 23vsz-1 第 1、6 點):寫文章與改文章共用的版面。
// 存檔與重設只有一份,放在貼底的按鈕列;手機鍵盤打開時按鈕列跟著浮到鍵盤上方(useKeyboardInset)。

function fakeVisualViewport({height, offsetTop = 0}) {
    const listeners = {}
    return {
        height,
        offsetTop,
        addEventListener: (type, fn) => { listeners[type] = fn },
        removeEventListener: (type) => { delete listeners[type] },
        fire(type) { listeners[type]?.() },
    }
}

const originalVisualViewport = window.visualViewport
const originalInnerHeight = window.innerHeight

afterEach(() => {
    Object.defineProperty(window, 'visualViewport', {value: originalVisualViewport, configurable: true})
    Object.defineProperty(window, 'innerHeight', {value: originalInnerHeight, configurable: true})
})

const setScreen = (innerHeight, viewport) => {
    Object.defineProperty(window, 'innerHeight', {value: innerHeight, configurable: true})
    Object.defineProperty(window, 'visualViewport', {value: viewport, configurable: true})
}

describe('useKeyboardInset', () => {
    it('沒有鍵盤時是 0', () => {
        setScreen(844, fakeVisualViewport({height: 844}))
        const {result} = renderHook(() => useKeyboardInset())
        expect(result.current).toBe(0)
    })

    it('鍵盤打開(看得到的區域變矮)時回傳被蓋住的高度,收起後回到 0', () => {
        const viewport = fakeVisualViewport({height: 844})
        setScreen(844, viewport)
        const {result} = renderHook(() => useKeyboardInset())

        viewport.height = 500
        act(() => viewport.fire('resize'))
        expect(result.current).toBe(344)

        // iPhone 鍵盤打開時會把看得到的區域往下捲:offsetTop 那一段不在鍵盤後面
        viewport.offsetTop = 100
        act(() => viewport.fire('scroll'))
        expect(result.current).toBe(244)

        viewport.height = 844
        viewport.offsetTop = 0
        act(() => viewport.fire('resize'))
        expect(result.current).toBe(0)
    })

    it('瀏覽器沒有 visualViewport 時是 0', () => {
        setScreen(844, undefined)
        const {result} = renderHook(() => useKeyboardInset())
        expect(result.current).toBe(0)
    })
})

const renderLayout = (props = {}) => {
    const handlers = {onSave: vi.fn(), onReset: vi.fn()}
    render(
        <IntlProvider locale="en" messages={en}>
            <PostFormLayout
                heading="Write an Article"
                titleField={<input placeholder="Post Title"/>}
                metaFields={<select aria-label="category"/>}
                editor={<textarea data-testid="editor"/>}
                contentLength={12}
                canSave
                canReset
                {...handlers}
                {...props}
            />
        </IntlProvider>
    )
    return handlers
}

describe('PostFormLayout', () => {
    it('存檔與重設各只有一顆,都在貼底的按鈕列裡,按了各自呼叫', () => {
        setScreen(844, fakeVisualViewport({height: 844}))
        const {onSave, onReset} = renderLayout()

        const bar = screen.getByTestId('post-form-actions')
        expect(screen.getAllByRole('button', {name: en['store_post.save_button']})).toHaveLength(1)
        expect(screen.getAllByRole('button', {name: en['store_post.reset_button']})).toHaveLength(1)

        fireEvent.click(within(bar).getByRole('button', {name: en['store_post.save_button']}))
        fireEvent.click(within(bar).getByRole('button', {name: en['store_post.reset_button']}))
        expect(onSave).toHaveBeenCalledTimes(1)
        expect(onReset).toHaveBeenCalledTimes(1)
    })

    it('不能存、不能重設時兩顆都按不下去', () => {
        setScreen(844, fakeVisualViewport({height: 844}))
        const {onSave} = renderLayout({canSave: false, canReset: false})

        const save = screen.getByRole('button', {name: en['store_post.save_button']})
        expect(save).toBeDisabled()
        expect(screen.getByRole('button', {name: en['store_post.reset_button']})).toBeDisabled()
        fireEvent.click(save)
        expect(onSave).not.toHaveBeenCalled()
    })

    it('手機鍵盤打開時,按鈕列貼在鍵盤上方;收起後回到底部導覽上方', () => {
        const viewport = fakeVisualViewport({height: 844})
        setScreen(844, viewport)
        renderLayout()
        const bar = screen.getByTestId('post-form-actions')
        expect(bar.style.bottom).toBe('')

        viewport.height = 500
        act(() => viewport.fire('resize'))
        expect(bar.style.bottom).toBe('344px')

        viewport.height = 844
        act(() => viewport.fire('resize'))
        expect(bar.style.bottom).toBe('')
    })
})
