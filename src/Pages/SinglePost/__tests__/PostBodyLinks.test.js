// 票 34vsz(手機 App 體驗標準第 4 條):文章內文的連結維持行內文字的樣子,
// 點擊區用 after: 墊一塊以連結為中心、至少 44×44 的透明區。jsdom 不排版,這裡守的是那塊墊層的 class。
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

const HIT_AREA_CLASSES = ['relative', "after:content-['']", 'after:absolute', 'after:h-11', 'after:min-w-11', 'after:w-full']

describe('文章內文連結的點擊區至少 44×44', () => {
    it('外部連結、站內連結、目錄裡的段落連結都帶 44×44 的墊層', () => {
        const {container} = renderBody(
            '## Intro\n\nsee [ext](https://example.com) and [in](/about)\n\ntext'
        )
        const links = [...container.querySelectorAll('a')].filter((a) => a.textContent.trim() !== '')
        expect(links.map((a) => a.textContent)).toEqual(expect.arrayContaining(['ext', 'in', 'Intro']))
        links.forEach((a) => {
            HIT_AREA_CLASSES.forEach((cls) => expect(a.classList.contains(cls)).toBe(true))
        })
    })
})
