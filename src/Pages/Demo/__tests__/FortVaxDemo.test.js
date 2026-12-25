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

it.each([
    ['keys', ['phone', 'backend', 'provider-0'], ['user', 'card', 'chain'], 'fv-spot-phone-end-on', 'fv-spot-provider-end-on'],
    ['architecture', ['backend'], ['user', 'phone', 'card', 'provider-0', 'chain'], 'fv-spot-phone-end-dim', 'fv-spot-provider-end-dim'],
])('開場(%s)依交易流向依序亮起,減少動態時停在該情境重點', (scenario, onParts, dimParts, phoneAnim, providerAnim) => {
    const {unmount} = open(scenario, 1)
    for (const anim of ['fv-spot-user', phoneAnim, 'fv-spot-card', 'fv-spot-backend', providerAnim, 'fv-spot-chain']) {
        expect(stage().querySelector(`[data-spotlight="${anim}"]`)).toBeInTheDocument()
    }
    unmount()

    const original = window.matchMedia
    window.matchMedia = query => query.includes('prefers-reduced-motion')
        ? {matches: true, addEventListener: () => {}, removeEventListener: () => {}}
        : original(query)
    try {
        open(scenario, 1)
        for (const id of onParts) expect(stage().querySelector(`[data-part="${id}"]`)).toHaveAttribute('data-state', 'on')
        for (const id of dimParts) expect(stage().querySelector(`[data-part="${id}"]`)).toHaveAttribute('data-state', 'dim')
    } finally { window.matchMedia = original }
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
    for (const label of ['v1', 'v2', '舊版', '新版', '並存']) expect(within(stage()).getByText(label)).toBeInTheDocument()
    expect(within(stage()).getAllByTestId('fortvax-phone')).toHaveLength(2)
})

it.each([
    ['zh-TW', '查餘額', ['實作 A', '實作 B', '實作 C'], '切換'],
    ['en', 'Balance lookup', ['Impl. A', 'Impl. B', 'Impl. C'], 'Switch'],
])('F4 %s 使用實作 A/B/C、切換在框內、後端灰線從左側接入', (locale, lookup, impls, switchLabel) => {
    mockViewport('desktop')
    open('failover', 1, locale)
    const feature = within(stage()).getByRole('group', {name: lookup})
    for (const label of impls) expect(within(feature).getByText(label)).toBeInTheDocument()
    expect(within(feature).getByText(switchLabel)).toBeInTheDocument()
    const inbound = stage().querySelector('[data-testid="fortvax-impl-inbound"]')
    expect(inbound).toHaveAttribute('data-entry-side', 'left')
    expect(stage().querySelector('[data-return-to="backend"]')).toBeInTheDocument()
    expect(stage().querySelector('[data-return-to="phone"]')).toBeInTheDocument()
})

it('正式環境架構拿掉問題格 A2,8 步依序演出 A1 直接接 A3 到 A9', () => {
    const expected = [
        ['私鑰只在卡片裡;後端負責把簽好的交易送上鏈、把資料拿回來。', '後端也只收真卡片發出的請求,舊請求重送無效。'],
        ['流量先進負載平衡,平均分給叢集裡的幾台機器。', '用 Docker Swarm 把整個服務放進容器、組成叢集。'],
        ['流量再大,就多開容器、多加機器。', '有新的業務需求,也能在同一個叢集加新的服務。'],
        ['一個容器倒了,其他容器馬上接手。', null],
        ['所有容器共用同一個資料庫與快取。', '換到哪家服務商也記在這裡,所以每台機器狀態一致。'],
        ['健康檢查一層一層檢查,出事立刻通知工程師。', '所有容器的紀錄集中收起來,非預期的錯誤馬上通知。'],
        ['資料庫與機器只在內網,外人進不來;工程師要經過 WireGuard 與防火牆才進得去。', '防火牆只放行白名單上的連線。'],
        ['這就是整套正式環境:負載平衡分流到幾台機器,容器跑在機器裡,共用資料庫與快取,健康檢查看著每一層,只有內網連得到。', '流量進得來、撐得住、倒了有人頂、出事有人知道、外人進不來。'],
    ]
    open('architecture', 1)
    for (let i = 0; i < expected.length; i++) {
        const [text, highlight] = expected[i]
        expect(screen.getByTestId('demo-step-panel')).toHaveTextContent(`第 ${i + 1} 步,共 8 步`)
        expect(screen.getByTestId('demo-step-text')).toHaveTextContent(text)
        if (highlight) expect(screen.getByTestId('demo-highlight')).toHaveTextContent(highlight)
        else expect(screen.queryByTestId('demo-highlight')).not.toBeInTheDocument()
        if (i < expected.length - 1) fireEvent.click(screen.getByRole('button', {name: /下一步/}))
    }
})

it('A3~A6 各格聚焦單一重點', () => {
    const {unmount: u3} = open('architecture', 2)
    expect(within(stage()).getAllByTestId('fortvax-machine')).toHaveLength(3)
    expect(within(stage()).getByTestId('fortvax-backend-cluster')).toBeInTheDocument()
    for (const label of ['負載平衡', '後端', '機器', '容器', '分流']) expect(within(stage()).getAllByText(label).length).toBeGreaterThan(0)
    u3()

    const {unmount: u4} = open('architecture', 3)
    expect(within(stage()).getAllByTestId('fortvax-machine')).toHaveLength(4)
    expect(within(stage()).getByText('擴展')).toBeInTheDocument()
    u4()

    const {unmount: u5} = open('architecture', 4)
    expect(within(stage()).getByText('頂上')).toBeInTheDocument()
    expect(stage().querySelector('[data-failed-container="true"]')).toBeInTheDocument()
    expect(stage().querySelector('[data-machine-route="1"]')).toHaveAttribute('data-route-active', 'true')
    expect(within(stage()).getByTestId('fortvax-container-reroute')).toBeInTheDocument()
    u5()

    open('architecture', 5)
    for (const label of ['資料庫', '快取', '共用', '用 B']) expect(within(stage()).getByText(label)).toBeInTheDocument()
})

it.each(['mobile', 'desktop'])('A7 (%s) 四層健康檢查小燈與錯誤紀錄通知工程師,不用放大鏡與巡邏字眼', viewport => {
    mockViewport(viewport)
    open('architecture', 6)
    for (const layer of ['machine', 'service', 'db', 'cache']) {
        expect(stage().querySelector(`[data-health-layer="${layer}"]`)).toBeInTheDocument()
    }
    expect(within(stage()).getByText('健康檢查')).toBeInTheDocument()
    expect(within(stage()).queryByText('巡邏')).not.toBeInTheDocument()
    expect(within(stage()).getByTestId('fortvax-engineer-phone')).toBeInTheDocument()
    expect(within(within(stage()).getByTestId('fortvax-engineer-phone')).getByTestId('fortvax-phone-alert-banner')).toBeInTheDocument()
    expect(within(stage()).getByText('通知')).toBeInTheDocument()
    expect(within(stage()).queryByText('服務商 A')).not.toBeInTheDocument()
})

it.each(['mobile', 'desktop'])('A8 (%s) 只演內網進出對比,陌生人與工程師在同一扇防火牆門前一擋一放', viewport => {
    mockViewport(viewport)
    open('architecture', 7)
    expect(within(stage()).getByTestId('fortvax-engineer-enters')).toHaveAttribute('data-destination', 'private-network')
    expect(within(stage()).getByTestId('fortvax-stranger')).toBeInTheDocument()
    expect(within(stage()).getByTestId('fortvax-stranger-blocked')).toHaveAttribute('data-blocked-at', 'firewall')
    expect(within(stage()).getByTestId('fortvax-tunnel-path')).toHaveAttribute('data-through', 'firewall')
    for (const label of ['內網', '陌生人', '工程師', 'WireGuard', '防火牆']) expect(within(stage()).getByText(label)).toBeInTheDocument()
    expect(within(stage()).queryByText('通知')).not.toBeInTheDocument()
    expect(within(stage()).queryByText('健康檢查')).not.toBeInTheDocument()
    expect(within(stage()).queryByText('服務商 A')).not.toBeInTheDocument()
    expect(within(stage()).queryByText('區塊鏈')).not.toBeInTheDocument()
})

it.each(['mobile', 'desktop'])('A9 (%s) 靜態總圖呈現機器群組包含三台機器與容器、健康檢查圖例,不放陌生人與通知', viewport => {
    mockViewport(viewport)
    open('architecture', 8)
    expect(stage().querySelectorAll('[data-flow-dot]')).toHaveLength(0)
    expect(within(stage()).queryByTestId('fortvax-stranger')).not.toBeInTheDocument()
    expect(within(stage()).queryByText('通知')).not.toBeInTheDocument()
    expect(within(stage()).getAllByTestId('fortvax-machine')).toHaveLength(3)
    expect(within(stage()).getAllByText('機器')).toHaveLength(3)
    expect(within(stage()).getByTestId('fortvax-container-callout')).toBeInTheDocument()
    expect(within(stage()).getByTestId('fortvax-cluster-band-label')).toBeInTheDocument()
    expect(within(stage()).getByTestId('fortvax-health-legend')).toBeInTheDocument()
    for (const layer of ['machine', 'service', 'db', 'cache']) {
        expect(stage().querySelector(`[data-health-layer="${layer}"]`)).toHaveAttribute('data-status', 'ok')
    }
    for (const label of ['負載平衡', '機器群組', '容器叢集', '服務', '容器', '資料庫', '快取', '健康檢查', '內網', 'WireGuard', '防火牆']) {
        expect(within(stage()).getByText(label)).toBeInTheDocument()
    }
    expect(within(stage()).queryByText('服務商 A')).not.toBeInTheDocument()
    expect(within(stage()).queryByText('區塊鏈')).not.toBeInTheDocument()
})

it.each([
    ['keys', 1], ['keys', 2], ['failover', 1], ['versions', 1],
    ['architecture', 1], ['architecture', 2], ['architecture', 3], ['architecture', 4],
    ['architecture', 5], ['architecture', 6], ['architecture', 7], ['architecture', 8],
])('英文與減少動態(%s/%s)保留結果及更新的輔助說明', (scenario, step) => {
    const original = window.matchMedia
    window.matchMedia = query => query.includes('prefers-reduced-motion')
        ? {matches: true, addEventListener: () => {}, removeEventListener: () => {}}
        : original(query)
    try {
        const {container} = open(scenario, step, 'en')
        expect(container.textContent).not.toMatch(/[\u3400-\u9fff]/)
        expect(stage().querySelectorAll('[data-flow-dot]')).toHaveLength(0)
        for (const el of stage().querySelectorAll('[style]')) expect(el.getAttribute('style')).not.toMatch(/animation/)
        const scene = screen.getByTestId('demo-step-scene')
        expect(scene.textContent).toBeTruthy()
        expect(within(stage()).getByRole('img')).toHaveAttribute('aria-label', scene.textContent)
    } finally { window.matchMedia = original }
})

it.each([['zh-TW', 487], ['en', 488]])('%s 的出口連到原本文章與作品集', (locale, id) => {
    open('keys', 1, locale)
    expect(screen.getByRole('link', {name: messages[locale]['demo.layout.back_to_portfolio']})).toHaveAttribute('href', '/about#portfolio')
    expect(within(screen.getByTestId('demo-step-panel')).getByRole('link')).toHaveAttribute('href', `/single-post?post_id=${id}`)
})

it.each([['zh-TW', '快取（用量帳）', '快滿'], ['en', 'Cache (usage ledger)', 'Nearly full']])('K4 %s 把用量帳和這次用的 key 畫清楚', (locale, ledger, nearlyFull) => {
    open('keys', 2, locale)
    expect(within(stage()).getByText(ledger)).toBeInTheDocument()
    expect(within(stage()).getByText(nearlyFull)).toBeInTheDocument()
    expect(stage().querySelector('[data-key="3"]')).toHaveAttribute('data-selected', 'true')
    expect(stage().querySelector('[data-key="4"]')).toHaveAttribute('data-selected', 'false')
})

it('V3 的流動小點起終點留在 v1/v2 膠囊外', () => {
    open('versions')
    const pills = ['v1', 'v2'].map(label => within(stage()).getByText(label).closest('text').previousElementSibling)
    for (const dot of stage().querySelectorAll('[data-flow-dot]')) {
        const x = Number(dot.getAttribute('cx')), y = Number(dot.getAttribute('cy'))
        const points = [[x, y], [x + parseFloat(dot.style.getPropertyValue('--demo-dx')), y + parseFloat(dot.style.getPropertyValue('--demo-dy'))]]
        for (const [px, py] of points) for (const pill of pills) {
            const left = Number(pill.getAttribute('x')), top = Number(pill.getAttribute('y'))
            expect(px > left && px < left + Number(pill.getAttribute('width')) && py > top && py < top + Number(pill.getAttribute('height'))).toBe(false)
        }
    }
})
