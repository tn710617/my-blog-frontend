import React from 'react'
import {render, screen, within, fireEvent} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import {BrowserRouter, MemoryRouter, Route, Routes, useLocation} from 'react-router'
import en from '../../../locales/en.json'
import zhTW from '../../../locales/zh-TW.json'
import {chooseScript} from '../scripts/choose'
import FlowDemo from '../FlowDemo'
import ChooseDemo from '../Choose'
import {clickablesMissingAppFeel} from '../../../testUtils/clickableFeel'
import {mockViewport, resetViewport} from '../../../testUtils/mockViewport'

// 作品集 demo 的共用版型與 Choose 那一張,決策 31ve4-1 第 1、4~6、15、16 點與 33ve4-1
const messagesOf = {en, 'zh-TW': zhTW}

function LocationProbe() {
    const location = useLocation()
    return <output data-testid="location">{location.pathname + location.search}</output>
}

const wrap = (children, {locale = 'en', messages} = {}) => (
    <IntlProvider locale={locale} messages={messages ?? messagesOf[locale]}>{children}</IntlProvider>
)

const renderDemo = ({locale = 'en', path = '/demo/choose', element = <ChooseDemo/>, messages} = {}) => render(wrap(
    <MemoryRouter initialEntries={[path]}>
        <Routes>
            <Route path="/demo/:name" element={<>{element}<LocationProbe/></>}/>
        </Routes>
    </MemoryRouter>,
    {locale, messages},
))

const page = () => screen.getByTestId('demo-page')
const panel = () => screen.getByTestId('demo-step-panel')
const stage = () => screen.getByTestId('demo-stage')
const stepText = () => screen.getByTestId('demo-step-text')
const nextButton = (locale = 'en') => within(panel()).getByRole('button', {name: messagesOf[locale]['demo.layout.next']})
const location = () => screen.getByTestId('location').textContent
const grabSteps = chooseScript.scenarios[0].steps

// 一份與 Choose 無關的假劇本:兩個情境、自己的場景(決策 31ve4-1 第 5 點、33ve4-1 第 3 點)
function FakeScene({step}) {
    return <text data-testid="fake-scene">{`scene ${step.id}`}</text>
}

const fakeScript = {
    id: 'fake',
    nameId: 'fake.name',
    articlePostIds: {'zh-TW': 9001, en: 9002},
    stage: {wide: {width: 400, height: 200}, tall: {width: 200, height: 300}},
    Scene: FakeScene,
    scenarios: [
        {
            id: 'first',
            nameId: 'fake.scenario.first',
            steps: [
                {id: 'a', textId: 'fake.step.a', sceneId: 'fake.step.a.scene', highlightId: 'fake.step.a.highlight'},
                {id: 'b', textId: 'fake.step.b', sceneId: 'fake.step.b.scene'},
            ],
        },
        {
            id: 'second',
            nameId: 'fake.scenario.second',
            steps: [{id: 'c', textId: 'fake.step.c', sceneId: 'fake.step.c.scene'}],
        },
    ],
}
const fakeMessages = {
    ...en,
    'fake.name': 'Fake Project',
    'fake.scenario.first': 'First path',
    'fake.scenario.second': 'Second path',
    'fake.step.a': 'The browser calls the fake API.',
    'fake.step.a.scene': 'Picture: a dot leaves the browser.',
    'fake.step.a.highlight': 'Fake highlight sentence.',
    'fake.step.b': 'The fake API answers.',
    'fake.step.b.scene': 'Picture: a dot comes back.',
    'fake.step.c': 'Another scenario starts.',
    'fake.step.c.scene': 'Picture: nothing moves.',
}

function mockReducedMotion(reduced) {
    window.matchMedia = (query) => ({
        matches: query === '(prefers-reduced-motion: reduce)' ? reduced : false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
    })
}

afterEach(() => resetViewport())

describe('/demo/choose 照劇本演出(這一輪是搶紅包四步粗樣品)', () => {
    it.each(['en', 'zh-TW'])('%s:按「下一步」走完搶紅包,每一步的說明依序出現,有亮點的那幾步跳出亮點框', (locale) => {
        const messages = messagesOf[locale]
        renderDemo({locale})

        grabSteps.forEach((step, index) => {
            expect(stepText()).toHaveTextContent(messages[step.textId])
            const highlight = within(panel()).queryByTestId('demo-highlight')
            if (step.highlightId) {
                expect(highlight).toHaveTextContent(messages[step.highlightId])
            } else {
                expect(highlight).not.toBeInTheDocument()
            }
            expect(panel()).toHaveTextContent(
                messages['demo.layout.step_counter'].replace('{current}', index + 1).replace('{total}', grabSteps.length))
            if (index < grabSteps.length - 1) fireEvent.click(nextButton(locale))
        })

        expect(within(panel()).queryByRole('button', {name: messages['demo.layout.next']})).not.toBeInTheDocument()
        fireEvent.click(within(panel()).getByRole('button', {name: messages['demo.layout.restart']}))
        expect(stepText()).toHaveTextContent(messages[grabSteps[0].textId])
    })

    it('樣品四步是劇本畫面版的 A1 產品、A2 問題、A5 排隊區接住、A7 不超發', () => {
        expect(grabSteps.map(step => step.id)).toEqual(['A1', 'A2', 'A5', 'A7'])
        expect(grabSteps.filter(step => step.highlightId).map(step => step.id)).toEqual(['A5', 'A7'])
    })

    it.each(['en', 'zh-TW'])('%s:每一步的說明只有一句,面板裡不再有「A → B → C」流向行', (locale) => {
        renderDemo({locale})
        grabSteps.forEach((step, index) => {
            expect(stepText().textContent).toBe(messagesOf[locale][step.textId])
            expect(stepText().textContent.match(/[。.](?=\s|$)/g) ?? []).toHaveLength(1)
            expect(panel().textContent).not.toMatch(/→\s*\S+\s*→/)
            expect(within(panel()).queryByRole('list')).not.toBeInTheDocument()
            if (index < grabSteps.length - 1) fireEvent.click(nextButton(locale))
        })
    })

    it('每一步的部件狀態照劇本:A1 產品圖示、A2 伺服器塞爆、A5 排隊區接住、A7 一台打勾一台打叉', () => {
        renderDemo()
        const part = (id) => stage().querySelector(`[data-part="${id}"]`)

        expect(stage().querySelector('[data-testid="demo-app-icons"]')).toBeInTheDocument()
        expect(part('phones')).toHaveAttribute('data-state', 'on')
        expect(part('server')).toHaveAttribute('data-state', 'dim')
        expect(part('queue')).toBeNull()

        fireEvent.click(nextButton())
        expect(stage().querySelector('[data-server-state="overloaded"]')).toBeInTheDocument()
        expect(part('queue')).toBeNull()

        fireEvent.click(nextButton())
        expect(part('queue')).toHaveAttribute('data-state', 'on')
        expect(Number(stage().querySelector('[data-queue-dots]').getAttribute('data-queue-dots'))).toBeGreaterThan(0)
        expect(stage().querySelector('[data-server-state="overloaded"]')).toBeNull()

        fireEvent.click(nextButton())
        expect(stage().querySelectorAll('[data-server-state]')).toHaveLength(2)
        expect(stage().querySelector('[data-badge="win"]')).toBeInTheDocument()
        expect(stage().querySelector('[data-badge="lose"]')).toBeInTheDocument()
        expect(within(stage()).getByTestId('demo-db-counter')).toHaveTextContent('1 left')
        expect(within(stage()).getByTestId('demo-lose-bubble')).toHaveTextContent(en['demo.choose.prop.not_fast_enough'])
    })

    it('網址帶第幾步就直接打開那一步;網址的情境或步數不對就從第一步開始', () => {
        const {unmount} = renderDemo({path: '/demo/choose?step=3'})
        expect(stepText()).toHaveTextContent(en['demo.choose.step.A5.text'])
        unmount()
        ;['/demo/choose?scenario=nope&step=2', '/demo/choose?step=99', '/demo/choose?step=abc'].forEach(path => {
            const view = renderDemo({path})
            expect(stepText()).toHaveTextContent(en['demo.choose.step.A1.text'])
            view.unmount()
        })
    })

    it('第一步沒有上一步可按;上一步退回前一步', () => {
        renderDemo({path: '/demo/choose?step=2'})
        fireEvent.click(within(panel()).getByRole('button', {name: en['demo.layout.prev']}))
        expect(stepText()).toHaveTextContent(en['demo.choose.step.A1.text'])
        expect(within(panel()).getByRole('button', {name: en['demo.layout.prev']})).toBeDisabled()
    })
})

describe('動態與輔助工具', () => {
    it('平常看得到請求在流:A2、A5 有一顆顆飛的小點', () => {
        renderDemo({path: '/demo/choose?step=2'})
        expect(stage().querySelectorAll('[data-flow-dot]').length).toBeGreaterThan(0)
        fireEvent.click(nextButton())
        expect(stage().querySelectorAll('[data-flow-dot]').length).toBeGreaterThan(0)
    })

    // 減少動態時只顯示狀態(決策 33ve4-1 第 4 點)
    it('開「減少動態效果」:每一步都沒有流動的小點、沒有掛動畫,但狀態照樣顯示', () => {
        mockReducedMotion(true)
        renderDemo()
        grabSteps.forEach((step, index) => {
            expect(stage().querySelectorAll('[data-flow-dot]')).toHaveLength(0)
            stage().querySelectorAll('[style]').forEach(el => expect(el.getAttribute('style')).not.toMatch(/animation/))
            if (index < grabSteps.length - 1) fireEvent.click(nextButton())
        })
        expect(stage().querySelector('[data-badge="win"]')).toBeInTheDocument()
        expect(stage().querySelector('[data-badge="lose"]')).toBeInTheDocument()
        expect(within(stage()).getByTestId('demo-lose-bubble')).toBeInTheDocument()
        expect(within(stage()).getByTestId('demo-db-counter')).toHaveTextContent('1 left')
    })

    // 每一步一句給螢幕閱讀器讀的文字(決策 33ve4-1 第 13 點)
    it.each(['en', 'zh-TW'])('%s:每一步念出「說明 + 畫面」,示意圖的可讀名稱跟著換', (locale) => {
        const messages = messagesOf[locale]
        renderDemo({locale})
        grabSteps.forEach((step, index) => {
            const live = stepText().closest('[aria-live]')
            expect(live).toHaveAttribute('aria-live', 'polite')
            expect(live).toHaveTextContent(messages[step.textId])
            expect(within(live).getByTestId('demo-step-scene')).toHaveTextContent(messages[step.sceneId])
            expect(within(stage()).getByRole('img')).toHaveAttribute('aria-label', messages[step.sceneId])
            if (index < grabSteps.length - 1) fireEvent.click(nextButton(locale))
        })
    })
})

describe('瀏覽紀錄', () => {
    // 只有切換情境才多記一頁,步驟只換網址(決策 33ve4-1 第 11 點,需求方定的刻意例外)
    it('按「下一步」不增加瀏覽紀錄、網址的 step 有變;切換情境會增加一筆', () => {
        window.history.replaceState(null, '', '/demo/fake')
        render(wrap(
            <BrowserRouter>
                <Routes><Route path="/demo/:name" element={<FlowDemo script={fakeScript}/>}/></Routes>
            </BrowserRouter>,
            {messages: fakeMessages},
        ))
        const before = window.history.length

        fireEvent.click(nextButton())
        expect(window.history.length).toBe(before)
        expect(window.location.search).toBe('?step=2')
        expect(stepText()).toHaveTextContent('The fake API answers.')

        fireEvent.click(screen.getByRole('link', {name: /Second path/}))
        expect(window.history.length).toBe(before + 1)
        expect(window.location.search).toBe('?scenario=second')
        expect(stepText()).toHaveTextContent('Another scenario starts.')
        expect(screen.getByRole('link', {name: /Second path/})).toHaveAttribute('aria-current', 'page')
    })
})

describe('共用版型與內容分開', () => {
    it('同一個版型元件換一份假劇本照樣演:標題、場景、步驟、亮點、聲明、文章連結、情境切換', () => {
        renderDemo({path: '/demo/fake', element: <FlowDemo script={fakeScript}/>, messages: fakeMessages})

        expect(screen.getByRole('heading', {level: 1})).toHaveTextContent('Fake Project')
        expect(page()).toHaveTextContent(en['demo.layout.disclaimer'])
        expect(within(stage()).getByTestId('fake-scene')).toHaveTextContent('scene a')
        expect(stepText()).toHaveTextContent('The browser calls the fake API.')
        expect(within(panel()).getByTestId('demo-highlight')).toHaveTextContent('Fake highlight sentence.')

        fireEvent.click(nextButton())
        expect(stepText()).toHaveTextContent('The fake API answers.')
        expect(within(stage()).getByTestId('fake-scene')).toHaveTextContent('scene b')
        expect(within(panel()).getByRole('link', {name: new RegExp(en['demo.layout.read_article'])}))
            .toHaveAttribute('href', '/single-post?post_id=9002')
        expect(screen.getByRole('navigation', {name: en['demo.layout.scenarios_label']})).toBeInTheDocument()
        expect(screen.queryByText(/Choose|搶紅包/)).not.toBeInTheDocument()
    })

    it('只有一個情境時不畫情境切換', () => {
        renderDemo()
        expect(screen.queryByRole('navigation', {name: en['demo.layout.scenarios_label']})).not.toBeInTheDocument()
    })
})

describe('示意聲明與語言', () => {
    it.each(['en', 'zh-TW'])('%s:頁面最上方一行是示意聲明', (locale) => {
        renderDemo({locale})
        const first = page().firstElementChild
        expect(first).toHaveTextContent(messagesOf[locale]['demo.layout.disclaimer'])
        expect(within(page()).getAllByText(messagesOf[locale]['demo.layout.disclaimer'])).toHaveLength(1)
    })

    it('聲明的字住在共用版型,不在 Choose 的劇本資料裡', () => {
        expect(JSON.stringify(chooseScript)).not.toMatch(/disclaimer/)
    })

    it.each(['wide', 'tall'])('英文介面(%s 排法):每一步都走過,畫面上與可讀名稱裡沒有任何中文字', (orientation) => {
        if (orientation === 'wide') mockViewport('desktop')
        const {container} = renderDemo()
        const cjk = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/
        grabSteps.forEach((_, index) => {
            expect(container.textContent).not.toMatch(cjk)
            container.querySelectorAll('[aria-label]').forEach(el => expect(el.getAttribute('aria-label')).not.toMatch(cjk))
            if (index < grabSteps.length - 1) fireEvent.click(nextButton())
        })
    })

    it('劇本與場景用到的每個字在中英兩份語系檔都有', () => {
        const ids = [chooseScript.nameId,
            'demo.choose.node.host', 'demo.choose.node.phones', 'demo.choose.node.queue', 'demo.choose.node.server',
            'demo.choose.node.db', 'demo.choose.node.ws',
            'demo.choose.prop.start', 'demo.choose.prop.packets_left', 'demo.choose.prop.not_fast_enough']
        chooseScript.scenarios.forEach(scenario => {
            ids.push(scenario.nameId)
            if (scenario.taglineId) ids.push(scenario.taglineId)
            scenario.steps.forEach(step => {
                ids.push(step.textId, step.sceneId)
                if (step.highlightId) ids.push(step.highlightId)
            })
        })
        ids.forEach(id => {
            expect(en[id], id).toBeTruthy()
            expect(zhTW[id], id).toBeTruthy()
        })
    })
})

describe('兩個出口', () => {
    // 「回作品集」是標題旁的返回箭頭,「讀完整文章」在面板裡亮點框下面(決策 33ve4-1 第 9 點)
    it.each([
        ['zh-TW', 421],
        ['en', 422],
    ])('%s:返回箭頭連到「關於我」的作品集區,「讀完整文章」在說明面板內、連到那一語系的文章(%s)', (locale, postId) => {
        renderDemo({locale, path: '/demo/choose?step=3'})
        const messages = messagesOf[locale]

        const back = screen.getByRole('link', {name: messages['demo.layout.back_to_portfolio']})
        expect(back).toHaveAttribute('href', '/about#portfolio')
        expect(back.textContent).toBe('←')
        expect(back.parentElement).toContainElement(screen.getByRole('heading', {level: 1}))

        const article = within(panel()).getByRole('link', {name: new RegExp(messages['demo.layout.read_article'])})
        expect(article).toHaveAttribute('href', `/single-post?post_id=${postId}`)
        const highlight = within(panel()).getByTestId('demo-highlight')
        expect(highlight.compareDocumentPosition(article) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        expect(location()).toBe('/demo/choose?step=3')
    })
})

describe('手機與電腦的版面', () => {
    it('每個連結與按鈕有按下狀態、滑鼠回饋、Tab 焦點框與 44px 點擊區', () => {
        renderDemo()
        expect(clickablesMissingAppFeel(page())).toEqual([])
    })

    it('手機寬:整頁佔滿頁首與底部導覽之間,示意圖縮放到剩下的高度、不捲,說明面板是它下面另一塊', () => {
        renderDemo()
        expect(page().className).toContain('h-[calc(100dvh-3.5rem-56px-env(safe-area-inset-top)-env(safe-area-inset-bottom))]')
        expect(stage().className).toMatch(/\bmin-h-0\b/)
        expect(stage().className).toMatch(/\bflex-1\b/)
        expect(stage().className).not.toMatch(/overflow-(y-)?(auto|scroll)/)
        const svg = within(stage()).getByRole('img')
        expect(svg).toHaveAttribute('viewBox', `0 0 ${chooseScript.stage.tall.width} ${chooseScript.stage.tall.height}`)
        expect(svg).toHaveAttribute('preserveAspectRatio', 'xMidYMid meet')
        expect(svg.getAttribute('class')).toMatch(/\bh-full\b/)
        expect(stage().compareDocumentPosition(panel()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        expect(panel().className).not.toMatch(/\b(absolute|fixed)\b/)
    })

    it('電腦寬:示意圖換成左→右的橫向排法', () => {
        mockViewport('desktop')
        renderDemo()
        expect(within(stage()).getByRole('img'))
            .toHaveAttribute('viewBox', `0 0 ${chooseScript.stage.wide.width} ${chooseScript.stage.wide.height}`)
    })

    it('亮點框出現時有往上滑出的動畫,讀者設了減少動態就不動', () => {
        renderDemo({path: '/demo/choose?step=3'})
        const highlight = within(panel()).getByTestId('demo-highlight')
        expect(highlight.className).toContain('animate-demo-rise')
        expect(highlight.className).toContain('motion-reduce:animate-none')
    })
})
