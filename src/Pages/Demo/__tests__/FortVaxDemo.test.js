import React from 'react'
import {render, screen, within, fireEvent} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import {MemoryRouter, Route, Routes} from 'react-router'
import FortVaxDemo from '../FortVax'
import en from '../../../locales/en.json'
import zh from '../../../locales/zh-TW.json'
import {mockViewport, resetViewport} from '../../../testUtils/mockViewport'

const messages = {en, 'zh-TW': zh}
const open = (scenario = 'keys', step = 1, locale = 'zh-TW') => render(
    <IntlProvider locale={locale} messages={messages[locale]}>
        <MemoryRouter initialEntries={[`/demo/fortvax?scenario=${scenario}&step=${step}`]}>
            <Routes><Route path="/demo/fortvax" element={<FortVaxDemo/>}/></Routes>
        </MemoryRouter>
    </IntlProvider>,
)
const stage = () => screen.getByTestId('demo-stage')
beforeEach(() => mockViewport('mobile'))
afterEach(resetViewport)

it('粗樣品開場畫出私鑰、簽章與簽好的交易,按下一步演出跳過快滿的 key', () => {
    open()
    expect(screen.getByTestId('demo-step-text')).toHaveTextContent('私鑰只在卡片裡;後端負責把簽好的交易送上鏈、把資料拿回來。')
    for (const label of ['冷錢包', '私鑰', '配對', '餘額', '紀錄', 'NFT', '轉帳', '簽章', '簽好的交易', '後端', '服務商 A', '區塊鏈']) {
        expect(within(stage()).getByText(label)).toBeInTheDocument()
    }
    fireEvent.click(screen.getByRole('button', {name: /下一步/}))
    expect(screen.getByTestId('demo-step-text')).toHaveTextContent('快滿的那把被跳過,不會被用爆。')
    expect(within(stage()).getByText('跳過')).toBeInTheDocument()
    expect(stage().querySelector('[data-key="2"]')).toHaveAttribute('data-skipped', 'true')
})

it('切換樣品把 A 的失敗與 B 的結果畫出,兩個版本各有自己的路', () => {
    const {unmount} = open('failover')
    expect(screen.getByTestId('demo-step-text')).toHaveTextContent('A 沒回應,自動改用 B 重試,使用者照樣拿到結果。')
    expect(stage().querySelector('[data-provider="A"]')).toHaveAttribute('data-failed', 'true')
    expect(stage().querySelector('[data-provider="B"]')).toHaveAttribute('data-failed', 'false')
    expect(within(stage()).getByText('切換')).toBeInTheDocument()
    expect(within(stage()).getByText('重試')).toBeInTheDocument()
    unmount()
    open('versions')
    expect(screen.getByTestId('demo-step-text')).toHaveTextContent('後端同時開兩條版本路,舊版、新版都能用。')
    for (const label of ['v1','v2','舊版','新版','並存']) expect(within(stage()).getByText(label)).toBeInTheDocument()
    expect(within(stage()).getAllByTestId('fortvax-phone')).toHaveLength(2)
})

it.each(['mobile','desktop'])('完整架構樣品(%s)有叢集、共用資料、巡邏、內網與兩種進入者', viewport => {
    mockViewport(viewport)
    open('architecture')
    expect(screen.getByTestId('demo-step-text')).toHaveTextContent('資料庫與機器只在內網,工程師要經過 WireGuard 與防火牆才進得去。')
    for (const label of ['負載平衡','容器','資料庫','快取','巡邏','通知','內網','陌生人','工程師','WireGuard','防火牆','用 B']) {
        expect(within(stage()).getByText(label)).toBeInTheDocument()
    }
    expect(within(stage()).getAllByTestId('fortvax-machine')).toHaveLength(3)
    if (viewport==='mobile') {
        expect(within(stage()).queryByText('服務商 A')).not.toBeInTheDocument()
        expect(within(stage()).queryByText('區塊鏈')).not.toBeInTheDocument()
    }
})

it.each([['keys',1],['keys',2],['failover',1],['versions',1],['architecture',1]])('英文與減少動態(%s/%s)保留結果及更新的輔助說明', (scenario,step) => {
    const original = window.matchMedia
    window.matchMedia = query => query.includes('prefers-reduced-motion')
        ? {matches:true, addEventListener:()=>{},removeEventListener:()=>{}}
        : original(query)
    try {
        const {container} = open(scenario,step,'en')
        expect(container.textContent).not.toMatch(/[\u3400-\u9fff]/)
        expect(stage().querySelectorAll('[data-flow-dot]')).toHaveLength(0)
        for (const el of stage().querySelectorAll('[style]')) expect(el.getAttribute('style')).not.toMatch(/animation/)
        const scene = screen.getByTestId('demo-step-scene')
        expect(scene.textContent).toBeTruthy()
        expect(within(stage()).getByRole('img')).toHaveAttribute('aria-label',scene.textContent)
    } finally {window.matchMedia = original}
})

it.each([['zh-TW',487],['en',488]])('%s 的出口連到原本文章與作品集', (locale,id) => {
    open('keys',1,locale)
    expect(screen.getByRole('link',{name:messages[locale]['demo.layout.back_to_portfolio']})).toHaveAttribute('href','/about#portfolio')
    expect(within(screen.getByTestId('demo-step-panel')).getByRole('link')).toHaveAttribute('href',`/single-post?post_id=${id}`)
})

it('架構最後工程師走進內網,陌生人留在牆外', () => {
    open('architecture')
    expect(within(stage()).getByTestId('fortvax-engineer-enters')).toHaveAttribute('data-destination','private-network')
    expect(within(stage()).getByTestId('fortvax-stranger')).toBeInTheDocument()
})

it.each([['zh-TW','快取（用量帳）','快滿'],['en','Cache (usage ledger)','Nearly full']])('K4 %s 把用量帳和這次用的 key 畫清楚', (locale,ledger,nearlyFull) => {
    open('keys',2,locale)
    expect(within(stage()).getByText(ledger)).toBeInTheDocument()
    expect(within(stage()).getByText(nearlyFull)).toBeInTheDocument()
    expect(stage().querySelector('[data-key="3"]')).toHaveAttribute('data-selected','true')
    expect(stage().querySelector('[data-key="4"]')).toHaveAttribute('data-selected','false')
})

it('F4 把查餘額的三套做法框成一組,結果回到後端再回手機', () => {
    open('failover')
    const feature = within(stage()).getByRole('group',{name:'查餘額'})
    for (const label of ['做法 A','做法 B','做法 C']) expect(within(feature).getByText(label)).toBeInTheDocument()
    expect(stage().querySelector('[data-return-to="backend"]')).toBeInTheDocument()
    expect(stage().querySelector('[data-return-to="phone"]')).toBeInTheDocument()
})

it('V3 的流動小點起終點留在 v1/v2 膠囊外', () => {
    open('versions')
    const pills = ['v1','v2'].map(label => within(stage()).getByText(label).closest('text').previousElementSibling)
    for (const dot of stage().querySelectorAll('[data-flow-dot]')) {
        const x=Number(dot.getAttribute('cx')), y=Number(dot.getAttribute('cy'))
        const points=[[x,y],[x+parseFloat(dot.style.getPropertyValue('--demo-dx')),y+parseFloat(dot.style.getPropertyValue('--demo-dy'))]]
        for (const [px,py] of points) for (const pill of pills) {
            const left=Number(pill.getAttribute('x')),top=Number(pill.getAttribute('y'))
            expect(px>left && px<left+Number(pill.getAttribute('width')) && py>top && py<top+Number(pill.getAttribute('height'))).toBe(false)
        }
    }
})

it.each([['zh-TW','通知'],['en','Alert']])('A8 %s 通知掛在工程師手機上,入網路徑與巡邏分開', (locale,alert) => {
    open('architecture',1,locale)
    const engineer = within(stage()).getByTestId('fortvax-engineer-enters')
    expect(within(engineer).getByText(alert)).toBeInTheDocument()
    expect(within(engineer).getByTestId('fortvax-engineer-phone')).toBeInTheDocument()
    expect(within(stage()).getByTestId('fortvax-tunnel-path')).toHaveAttribute('data-through','firewall')
})
