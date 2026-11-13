// 票 14(決策 17-1 第 7 點、決策 16-2):全站頁尾不放 GitHub,LinkedIn 與 Medium 照舊
import React from 'react'
import {render, screen} from '@testing-library/react'
import Footer from '..'

describe('Footer', () => {
    beforeEach(() => {
        // GitHub 那一個也給值:即使部署環境還留著 VITE_GITHUB_URL,頁尾也不出現它
        vi.stubEnv('VITE_GITHUB_URL', 'https://github.com/someone')
        vi.stubEnv('VITE_LINKEDIN_URL', 'https://www.linkedin.com/in/someone')
        vi.stubEnv('VITE_MEDIUM_URL', 'https://medium.com/@someone')
    })

    afterEach(() => {
        vi.unstubAllEnvs()
    })

    it('沒有指向 GitHub 的連結', () => {
        render(<Footer/>)
        const hrefs = screen.queryAllByRole('link').map((a) => a.getAttribute('href'))
        expect(hrefs.some((href) => /github/i.test(href))).toBe(false)
    })

    it('LinkedIn 與 Medium 兩個連結仍在', () => {
        render(<Footer/>)
        expect(screen.getByRole('link', {name: 'LinkedIn'})).toHaveAttribute('href', 'https://www.linkedin.com/in/someone')
        expect(screen.getByRole('link', {name: 'Medium'})).toHaveAttribute('href', 'https://medium.com/@someone')
    })
})
