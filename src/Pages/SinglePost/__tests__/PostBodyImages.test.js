// 票 20(決策 19-1 第 10 點):文章內的圖片捲到附近才下載(瀏覽器原生的 loading="lazy")。
// markdown 寫的圖與文章裡直接寫 <img> 的圖都要帶到。
import React from 'react'
import {render} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import {MemoryRouter} from 'react-router'
import en from '../../../locales/en.json'
import PostBody from '../PostBody'

const renderBody = (content) => render(
    <IntlProvider locale="en" messages={en}>
        <MemoryRouter>
            <PostBody content={content}/>
        </MemoryRouter>
    </IntlProvider>
)

describe('post body images load lazily (票 20)', () => {
    it('marks markdown images and raw <img> tags as lazy', () => {
        const {container} = renderBody(
            '![first](https://example.com/a.png)\n\ntext\n\n<img src="https://example.com/b.png" alt="second">'
        )
        const images = [...container.querySelectorAll('img')]
        expect(images.map((img) => img.getAttribute('src'))).toEqual(['https://example.com/a.png', 'https://example.com/b.png'])
        images.forEach((img) => expect(img.getAttribute('loading')).toBe('lazy'))
    })
})
