import React, {lazy} from 'react'
import {render, screen} from '@testing-library/react'
import {MemoryRouter, Route, Routes} from 'react-router'
import {vi} from 'vitest'
import Layout from '../Layout'

// 各頁是點進去才載入的(票 12):載入那一下只有內容區顯示轉圈,導覽列與頁尾留著。
vi.mock('../Nav', () => ({default: () => <nav>nav</nav>}))
vi.mock('../Footer', () => ({default: () => <footer>footer</footer>}))
vi.mock('../LoginModal', () => ({default: () => null}))
vi.mock('../CheckLogin', () => ({default: () => null}))

let resolvePage
const SlowPage = lazy(() => new Promise((resolve) => {
    resolvePage = () => resolve({default: () => <main>page content</main>})
}))

describe('Layout while a page is loading', () => {
    it('keeps nav and footer and shows the loading spinner in the content area, then the page', async () => {
        render(
            <MemoryRouter initialEntries={['/']}>
                <Routes>
                    <Route element={<Layout/>}>
                        <Route path="/" element={<SlowPage/>}/>
                    </Route>
                </Routes>
            </MemoryRouter>
        )

        expect(screen.getByTestId('page-loading')).toBeInTheDocument()
        expect(screen.getByText('nav')).toBeInTheDocument()
        expect(screen.getByText('footer')).toBeInTheDocument()

        resolvePage()

        expect(await screen.findByText('page content')).toBeInTheDocument()
        expect(screen.queryByTestId('page-loading')).not.toBeInTheDocument()
    })
})
