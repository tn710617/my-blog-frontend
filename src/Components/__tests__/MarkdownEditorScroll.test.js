import React from 'react'
import {render} from '@testing-library/react'
import MarkdownEditor from '../MarkdownEditor'
import {mockViewport, resetViewport} from '../../testUtils/mockViewport'

// 決策 26vsz-1 第 3 點:電腦寬滑鼠停在編輯器上滾到底,頁面接著捲;手機寬編輯區捲到底不帶動整頁。
afterEach(() => resetViewport())

const scrollerOverscroll = () => getComputedStyle(document.querySelector('.cm-scroller')).overscrollBehavior

it('電腦寬:編輯區捲到底不攔住滾輪', () => {
    mockViewport('desktop')
    render(<MarkdownEditor value={'hello'}/>)
    expect(scrollerOverscroll()).not.toBe('contain')
})

it('手機寬:編輯區捲到底不帶動整頁', () => {
    mockViewport('mobile')
    render(<MarkdownEditor value={'hello'}/>)
    expect(scrollerOverscroll()).toBe('contain')
})
