import React from 'react'
import {render, screen, within, fireEvent} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import {MemoryRouter, Route, Routes} from 'react-router'
import FortVaxDemo from '../FortVax'
import en from '../../../locales/en.json'
import zh from '../../../locales/zh-TW.json'
import {mockViewport, resetViewport} from '../../../testUtils/mockViewport'
import {fortvaxScript} from '../scripts/fortvax'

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

const OPENING_TEXT = '私鑰只在卡片裡;後端負責把簽好的交易送上鏈、把資料拿回來。'
const OPENING_HIGHLIGHT = '後端也只收真卡片發出的請求,舊請求重送無效。'

const SCENARIO_SCRIPTS = [
    ['keys', [
        [OPENING_TEXT, OPENING_HIGHLIGHT],
        ['如果只有一把 key:用量一滿,服務就不能正常運作。', null],
        ['準備好幾把 key,請求輪流分給它們。', '一把不夠,就多備幾把輪流用。'],
        ['快滿的那把被跳過,不會被用爆。', '所有機器共用同一本用量帳,好幾台同時搶也不會用超。'],
        ['時間一到,那把 key 的用量歸零,重新排進來。', null],
        ['要更多容量,就再加一把 key,不用停機。', '不同的服務商都能用同一套輪流方式。'],
    ]],
    ['failover', [
        [OPENING_TEXT, OPENING_HIGHLIGHT],
        ['如果只接一家服務商:它一掛,我們的功能也跟著不正常。', null],
        ['同一個功能,背後準備好幾家服務商的實作。', '每個功能都排好先後順序,A 優先、B 其次。'],
        ['A 沒回應,自動改用 B 重試,使用者照樣拿到結果。', '全部都試過還失敗,才回報錯誤。'],
        ['換到哪一家記在共用快取,所有機器同步。', '也提供指令查每個功能現在用哪家、重置回預設順序。'],
    ]],
    ['versions', [
        [OPENING_TEXT, OPENING_HIGHLIGHT],
        ['如果後端只留一版:不管怎麼選,總有一邊的 App 不能用。', null],
        ['後端同時開兩條版本路,舊版、新版都能用。', '送審要多久、審不審得過,都不影響現在的使用者。'],
        ['新版上架,使用者陸續升級。', null],
        ['大部分人都升級了,舊版那條路才收掉。', '至少同時維護兩個版本。'],
    ]],
    ['architecture', [
        [OPENING_TEXT, OPENING_HIGHLIGHT],
        ['流量先進負載平衡,平均分給叢集裡的幾台機器。', '用 Docker Swarm 把整個服務放進容器、組成叢集。'],
        ['流量再大,就多開容器、多加機器。', '有新的業務需求,也能在同一個叢集加新的服務。'],
        ['一個容器倒了,其他容器馬上接手。', null],
        ['所有容器共用同一個資料庫與快取。', '換到哪家服務商也記在這裡,所以每台機器狀態一致。'],
        ['健康檢查一層一層檢查,出事立刻通知工程師。', '所有容器的紀錄集中收起來,非預期的錯誤馬上通知。'],
        ['資料庫與機器只在內網,外人進不來;工程師要經過 WireGuard 與防火牆才進得去。', '防火牆只放行白名單上的連線。'],
        ['這就是整套正式環境:負載平衡分流到幾台機器,容器跑在機器裡,共用資料庫與快取,健康檢查看著每一層,只有內網連得到。', '流量進得來、撐得住、倒了有人頂、出事有人知道、外人進不來。'],
    ]],
]

it.each(SCENARIO_SCRIPTS)('情境 %s 按「下一步」走完,每一步說明與亮點框依序是劇本那一句', (scenario, expected) => {
    open(scenario, 1)
    for (let i = 0; i < expected.length; i++) {
        const [text, highlight] = expected[i]
        expect(screen.getByTestId('demo-step-panel')).toHaveTextContent(`第 ${i + 1} 步,共 ${expected.length} 步`)
        expect(screen.getByTestId('demo-step-text')).toHaveTextContent(text)
        if (highlight) expect(screen.getByTestId('demo-highlight')).toHaveTextContent(highlight)
        else expect(screen.queryByTestId('demo-highlight')).not.toBeInTheDocument()
        if (i < expected.length - 1) fireEvent.click(screen.getByRole('button', {name: /下一步/}))
    }
})

it('開場畫出私鑰、簽章與簽好的交易等元件小字', () => {
    open('keys', 1)
    for (const label of ['冷錢包', '私鑰', '配對', '餘額', '紀錄', 'NFT', '轉帳', '簽章', '簽好的交易', '後端', '服務商 A', '區塊鏈']) {
        expect(within(stage()).getByText(label)).toBeInTheDocument()
    }
})

it.each([
    ['keys', ['phone', 'backend', 'provider-0'], ['user', 'card', 'chain'], 'fv-spot-phone-end-on', 'fv-spot-provider-end-on'],
    ['failover', ['phone', 'backend', 'provider-0'], ['user', 'card', 'chain'], 'fv-spot-phone-end-on', 'fv-spot-provider-end-on'],
    ['versions', ['phone', 'backend', 'provider-0'], ['user', 'card', 'chain'], 'fv-spot-phone-end-on', 'fv-spot-provider-end-on'],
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

it('情境一 K2~K6 呈現單把用完、輪流、跳過、歸零、新增 key 5', () => {
    const {unmount: u2} = open('keys', 2)
    expect(within(stage()).getByTestId('fortvax-phone')).toHaveAttribute('data-broken', 'true')
    expect(within(stage()).getByText('用完')).toBeInTheDocument()
    expect(stage().querySelector('[data-key="1"]')).toHaveAttribute('data-full', 'true')
    u2()

    const {unmount: u3} = open('keys', 3)
    expect(within(stage()).getByText('輪流')).toBeInTheDocument()
    for (let k = 1; k <= 4; k++) expect(stage().querySelector(`[data-key="${k}"]`)).toBeInTheDocument()
    u3()

    const {unmount: u4} = open('keys', 4)
    expect(within(stage()).getByText('跳過')).toBeInTheDocument()
    expect(stage().querySelector('[data-key="2"]')).toHaveAttribute('data-skipped', 'true')
    u4()

    const {unmount: u5} = open('keys', 5)
    expect(within(stage()).getByTestId('fortvax-clock')).toBeInTheDocument()
    expect(within(stage()).getByText('歸零')).toBeInTheDocument()
    u5()

    open('keys', 6)
    expect(within(stage()).getByText('新增')).toBeInTheDocument()
    expect(stage().querySelector('[data-key="5"]')).toHaveAttribute('data-added', 'true')
})

it('情境二 F2~F5 呈現掛了、三份實作、切換重試、快取共享', () => {
    const {unmount: u2} = open('failover', 2)
    expect(within(stage()).getByTestId('fortvax-phone')).toHaveAttribute('data-broken', 'true')
    expect(stage().querySelector('[data-provider="A"]')).toHaveAttribute('data-failed', 'true')
    expect(within(stage()).getByText('掛了')).toBeInTheDocument()
    u2()

    const {unmount: u3} = open('failover', 3)
    const feature = within(stage()).getByRole('group', {name: '查餘額'})
    for (const label of ['實作 A', '實作 B', '實作 C']) expect(within(feature).getByText(label)).toBeInTheDocument()
    u3()

    const {unmount: u4} = open('failover', 4)
    expect(stage().querySelector('[data-provider="A"]')).toHaveAttribute('data-failed', 'true')
    expect(stage().querySelector('[data-provider="B"]')).toHaveAttribute('data-failed', 'false')
    expect(within(stage()).getByText('切換')).toBeInTheDocument()
    expect(within(stage()).getByText('重試')).toBeInTheDocument()
    u4()

    open('failover', 5)
    expect(within(stage()).getByText('共享')).toBeInTheDocument()
    expect(within(stage()).getByText('用 B')).toBeInTheDocument()
})

it.each([
    ['zh-TW', '查餘額', ['實作 A', '實作 B', '實作 C'], '切換'],
    ['en', 'Balance lookup', ['Impl. A', 'Impl. B', 'Impl. C'], 'Switch'],
])('F4 %s 使用實作 A/B/C、切換在框內、後端灰線從左側接入', (locale, lookup, impls, switchLabel) => {
    mockViewport('desktop')
    open('failover', 4, locale)
    const feature = within(stage()).getByRole('group', {name: lookup})
    for (const label of impls) expect(within(feature).getByText(label)).toBeInTheDocument()
    expect(within(feature).getByText(switchLabel)).toBeInTheDocument()
    const inbound = stage().querySelector('[data-testid="fortvax-impl-inbound"]')
    expect(inbound).toHaveAttribute('data-entry-side', 'left')
    expect(stage().querySelector('[data-return-to="backend"]')).toBeInTheDocument()
    expect(stage().querySelector('[data-return-to="phone"]')).toBeInTheDocument()
})

it('情境三 V3、V5 呈現雙版並存、舊版收掉', () => {

    const {unmount: u3} = open('versions', 3)
    for (const label of ['v1', 'v2', '舊版', '新版', '並存']) expect(within(stage()).getByText(label)).toBeInTheDocument()
    expect(within(stage()).getAllByTestId('fortvax-phone')).toHaveLength(2)
    u3()


    open('versions', 5)
    expect(within(stage()).getByTestId('fortvax-calendar')).toBeInTheDocument()
    expect(within(stage()).getByText('收掉')).toBeInTheDocument()
})

it('V2 路標在 v2 與 v1 之間來回翻,翻到哪一版,另一邊的手機就壞', () => {
    open('versions', 2)
    const states = within(stage()).getAllByTestId('fortvax-version-state')
    expect(states.map(g => [g.dataset.version, g.dataset.brokenPhone])).toEqual([['v2', 'old'], ['v1', 'new']])
    for (const g of states) {
        expect(g.getAttribute('style')).toMatch(new RegExp(`fv-version-${g.dataset.version} 6.4s`))
        expect(within(g).getByText(g.dataset.version)).toBeInTheDocument()
        const phones = within(g).getAllByTestId('fortvax-phone')
        expect(phones.map(ph => ph.dataset.broken)).toEqual(g.dataset.brokenPhone === 'old' ? ['true', 'false'] : ['false', 'true'])
    }
})

it('V4 四位使用者有三位依序從舊版換到新版、請求改走 v2,第一位留在 v1', () => {
    open('versions', 4)
    expect(within(stage()).getByTestId('fortvax-approved-badge')).toBeInTheDocument()
    expect(within(stage()).getByText('升級')).toBeInTheDocument()
    const users = within(stage()).getAllByTestId('fortvax-v4-user')
    expect(users.map(u => u.dataset.finalVersion)).toEqual(['v1', 'v2', 'v2', 'v2'])
    const times = users.slice(1).map(u => Number(u.dataset.upgradeAt))
    expect([...times].sort((a, b) => a - b)).toEqual([...new Set(times)].sort((a, b) => a - b))
    for (const [i, u] of users.entries()) {
        const [, oldSide, newSide] = u.children
        expect(within(oldSide).getByText('舊版')).toBeInTheDocument()
        expect(oldSide.querySelector('[data-lane="v1"]')).toBeInTheDocument()
        if (i === 0) {
            expect(newSide).toBeUndefined()
            continue
        }
        expect(oldSide.getAttribute('style')).toMatch(new RegExp(`fv-fade-out .*${u.dataset.upgradeAt}s`))
        expect(newSide.getAttribute('style')).toMatch(new RegExp(`fv-fade-in .*${u.dataset.upgradeAt}s`))
        expect(within(newSide).getByText('新版')).toBeInTheDocument()
        expect(newSide.querySelector('[data-lane="v2"]')).toBeInTheDocument()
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

const EVERY_STEP = fortvaxScript.scenarios.flatMap(s => s.steps.map((st, i) => [s.id, i + 1, st.id]))

it.each(['zh-TW', 'en'])('手機寬 %s 每一格每個字的基線都不超出舞台下緣', locale => {
    const {height} = fortvaxScript.stage.tall
    const clipped = []
    for (const [scenario, step, id] of EVERY_STEP) {
        const {unmount} = open(scenario, step, locale)
        for (const text of stage().querySelectorAll('text')) {
            const y = Number(text.getAttribute('y'))
            if (y > height) clipped.push(`${id}: ${text.textContent} (y=${y})`)
        }
        unmount()
    }
    expect(clipped).toEqual([])
})

it.each(['mobile', 'desktop'])('A3 英文 (%s) 的「Backend」寫在虛線框左下角外面', viewport => {
    mockViewport(viewport)
    open('architecture', 2, 'en')
    const cluster = within(stage()).getByTestId('fortvax-backend-cluster')
    const box = cluster.querySelector('rect')
    const label = within(cluster).getByText('Backend').closest('text')
    const boxBottom = Number(box.getAttribute('y')) + Number(box.getAttribute('height'))
    expect(label).toHaveAttribute('text-anchor', 'start')
    expect(Number(label.getAttribute('x'))).toBe(Number(box.getAttribute('x')))
    expect(Number(label.getAttribute('y'))).toBeGreaterThan(boxBottom + 12)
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

const ALL_STEPS = [
    ['keys', 1], ['keys', 2], ['keys', 3], ['keys', 4], ['keys', 5], ['keys', 6],
    ['failover', 1], ['failover', 2], ['failover', 3], ['failover', 4], ['failover', 5],
    ['versions', 1], ['versions', 2], ['versions', 3], ['versions', 4], ['versions', 5],
    ['architecture', 1], ['architecture', 2], ['architecture', 3], ['architecture', 4],
    ['architecture', 5], ['architecture', 6], ['architecture', 7], ['architecture', 8],
]

const has = (sel, n = 1) => st => expect(st.querySelectorAll(sel)).toHaveLength(n)
const texts = (...labels) => st => { for (const label of labels) expect(within(st).getAllByText(label).length).toBeGreaterThan(0) }
const OPENING_FINAL = focus => st => {
    expect(st.querySelector('[data-part="backend"]')).toHaveAttribute('data-state', 'on')
    expect(st.querySelector('[data-part="provider-0"]')).toHaveAttribute('data-state', focus === 'backend' ? 'dim' : 'on')
}
const REDUCED_FINAL_STATE = {
    K1: [OPENING_FINAL('provider'), texts('私鑰', '簽章')],
    K2: [has('[data-full="true"]'), has('[data-broken="true"]'), texts('用完')],
    K3: [has('[data-key]', 4), texts('輪流')],
    K4: [has('[data-key="2"][data-skipped="true"]'), has('[data-key="3"][data-selected="true"]'), texts('跳過')],
    K5: [has('[data-testid="fortvax-clock"]'), texts('歸零')],
    K6: [has('[data-key="5"][data-added="true"]'), texts('新增')],
    F1: [OPENING_FINAL('provider')],
    F2: [has('[data-provider="A"][data-failed="true"]'), has('[data-broken="true"]'), texts('掛了')],
    F3: [texts('實作 A', '實作 B', '實作 C')],
    F4: [has('[data-return-to="phone"]'), texts('切換', '重試')],
    F5: [texts('用 B', '共享')],
    V1: [OPENING_FINAL('provider')],
    V2: [has('[data-testid="fortvax-version-state"][data-version="v1"][data-broken-phone="new"]'), has('[data-testid="fortvax-version-state"]')],
    V3: [texts('v1', 'v2', '並存')],
    V4: [has('[data-lane="v1"]', 1), has('[data-lane="v2"]', 3), has('[data-testid="fortvax-approved-badge"]')],
    V5: [has('[data-testid="fortvax-calendar"]'), texts('收掉')],
    A1: [OPENING_FINAL('backend')],
    A3: [has('[data-testid="fortvax-backend-cluster"]'), has('[data-testid="fortvax-machine"]', 3)],
    A4: [has('[data-testid="fortvax-machine"]', 4), texts('擴展')],
    A5: [has('[data-failed-container="true"]'), has('[data-testid="fortvax-container-reroute"]')],
    A6: [texts('共用', '用 B')],
    A7: [has('[data-health-layer]', 4), has('[data-testid="fortvax-phone-alert-banner"]')],
    A8: [has('[data-testid="fortvax-stranger-blocked"]'), has('[data-testid="fortvax-engineer-enters"]')],
    A9: [has('[data-testid="fortvax-health-legend"]'), has('[data-testid="fortvax-machine"]', 3)],
}

it.each(EVERY_STEP)('減少動態(%s/%s %s):不播動畫,這一步最後的狀態照樣在畫面上', (scenario, step, id) => {
    const original = window.matchMedia
    window.matchMedia = query => query.includes('prefers-reduced-motion')
        ? {matches: true, addEventListener: () => {}, removeEventListener: () => {}}
        : original(query)
    try {
        open(scenario, step)
        const st = stage()
        expect(st.querySelectorAll('[data-flow-dot]')).toHaveLength(0)
        for (const el of st.querySelectorAll('[style]')) {
            expect(el.getAttribute('style')).not.toMatch(/animation/)
            expect(el.getAttribute('style')).not.toMatch(/opacity:\s*0(;|$)/)
        }
        for (const check of REDUCED_FINAL_STATE[id]) check(st)
    } finally { window.matchMedia = original }
})

it.each(ALL_STEPS)('英文與減少動態(%s/%s)保留結果及更新的輔助說明', (scenario, step) => {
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

it.each(fortvaxScript.scenarios.map(s => [s.id, s.steps]))('情境 %s 每按一次「下一步」,給螢幕閱讀器的那一句換成那一步的', (scenario, steps) => {
    open(scenario, 1)
    for (let i = 0; i < steps.length; i++) {
        const expected = zh[steps[i].sceneId]
        expect(screen.getByTestId('demo-step-scene')).toHaveTextContent(expected)
        expect(within(stage()).getByRole('img')).toHaveAttribute('aria-label', expected)
        if (i < steps.length - 1) fireEvent.click(screen.getByRole('button', {name: /下一步/}))
    }
})

it.each([['zh-TW', 487], ['en', 488]])('%s 的出口連到原本文章與作品集', (locale, id) => {
    open('keys', 1, locale)
    expect(screen.getByRole('link', {name: messages[locale]['demo.layout.back_to_portfolio']})).toHaveAttribute('href', '/about#portfolio')
    expect(within(screen.getByTestId('demo-step-panel')).getByRole('link')).toHaveAttribute('href', `/single-post?post_id=${id}`)
})

it.each([['zh-TW', '快取（用量帳）', '快滿'], ['en', 'Cache (usage ledger)', 'Nearly full']])('K4 %s 把用量帳和這次用的 key 畫清楚', (locale, ledger, nearlyFull) => {
    open('keys', 4, locale)
    expect(within(stage()).getByText(ledger)).toBeInTheDocument()
    expect(within(stage()).getByText(nearlyFull)).toBeInTheDocument()
    expect(stage().querySelector('[data-key="3"]')).toHaveAttribute('data-selected', 'true')
    expect(stage().querySelector('[data-key="4"]')).toHaveAttribute('data-selected', 'false')
})

it('V3 的流動小點起終點留在 v1/v2 膠囊外', () => {
    open('versions', 3)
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
