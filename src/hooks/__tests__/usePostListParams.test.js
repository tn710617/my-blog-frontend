// 票 14(決策 17-1 第 7 點):首頁列表參數與網址互轉
import React from 'react'
import {renderHook, act} from '@testing-library/react'
import {MemoryRouter, useLocation} from 'react-router'
import usePostListParams, {parsePostListParams, postListUrl} from '../usePostListParams'

describe('postListUrl', () => {
    it('等於預設值的不寫進網址', () => {
        expect(postListUrl({})).toBe('/')
        expect(postListUrl({page: 1, categoryId: 1, sort: 'created_at', tags: []})).toBe('/')
    })

    it('其餘照順序寫成查詢字串,標籤可以有好幾個', () => {
        expect(postListUrl({page: 2, categoryId: 3, sort: 'updated_at', tags: ['5', '8']}))
            .toBe('/?category=3&sort=updated_at&page=2&tags=5&tags=8')
    })
})

describe('parsePostListParams', () => {
    it('讀回 postListUrl 寫的值', () => {
        const url = postListUrl({page: 4, categoryId: 2, sort: 'updated_at', tags: ['7']})
        expect(parsePostListParams(new URL(url, 'http://x').searchParams))
            .toEqual({page: 4, categoryId: 2, sort: 'updated_at', tags: ['7']})
    })

    it('不合法的值當成沒帶', () => {
        expect(parsePostListParams(new URLSearchParams('page=0&category=1.5&sort=title')))
            .toEqual({page: 1, categoryId: 1, sort: 'created_at', tags: []})
    })
})

describe('usePostListParams', () => {
    const wrapperAt = (entry) => ({children}) => (
        <MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter>
    )
    const useParamsAndLocation = () => ({list: usePostListParams(), location: useLocation()})

    it('換標籤時分類與排序留著、回到第一頁', () => {
        const {result} = renderHook(useParamsAndLocation, {wrapper: wrapperAt('/?category=2&sort=updated_at&page=3')})

        act(() => result.current.list.setParams({tags: ['9']}))

        expect(result.current.location.pathname).toBe('/')
        expect(result.current.location.search).toBe('?category=2&sort=updated_at&tags=9')
    })

    it('不在首頁時讀到的是預設值(文章頁的 post_id 不會被當成列表參數)', () => {
        const {result} = renderHook(useParamsAndLocation, {wrapper: wrapperAt('/single-post?post_id=12&page=5')})

        expect(result.current.list.page).toBe(1)
        act(() => result.current.list.setParams({categoryId: 3}))
        expect(result.current.location.pathname + result.current.location.search).toBe('/?category=3')
    })
})
