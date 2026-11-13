import React from 'react'
import {render, screen} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import {MemoryRouter} from 'react-router'
import en from '../../../locales/en.json'
import zhTW from '../../../locales/zh-TW.json'
import TravelPinsButton from '../TravelPinsButton'
import EnhancedMobileNav from '../EnhancedMobileNav'

// 票 13 驗收第 6 條:導覽列的旅遊地圖按鈕(電腦版 TravelPinsButton、手機版 EnhancedMobileNav)跟著語系。
const messagesOf = {en, 'zh-TW': zhTW}

const renderNav = (ui, locale) => render(
    <IntlProvider locale={locale} messages={messagesOf[locale]}>
        <MemoryRouter initialEntries={['/']}>{ui}</MemoryRouter>
    </IntlProvider>
)

describe.each([
    ['電腦版', <TravelPinsButton/>],
    ['手機版', <EnhancedMobileNav categories={[]}/>],
])('導覽列的旅遊地圖按鈕(%s)', (_, ui) => {
    it('zh-TW 顯示「旅遊地圖」,沒有英文「Travel Pins」', () => {
        renderNav(ui, 'zh-TW')
        expect(screen.getByText('旅遊地圖')).toBeInTheDocument()
        expect(screen.queryByText('Travel Pins')).not.toBeInTheDocument()
    })

    it('en 顯示「Travel Pins」,沒有中文「旅遊地圖」', () => {
        renderNav(ui, 'en')
        expect(screen.getByText('Travel Pins')).toBeInTheDocument()
        expect(screen.queryByText('旅遊地圖')).not.toBeInTheDocument()
    })
})
