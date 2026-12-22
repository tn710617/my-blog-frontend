import React from 'react'
import {render, screen, within, fireEvent, waitFor} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import {MemoryRouter, Route, Routes, useLocation, useNavigate} from 'react-router'
import en from '../../../locales/en.json'
import zhTW from '../../../locales/zh-TW.json'
import {chooseScript} from '../scripts/choose'
import FlowDemo from '../FlowDemo'
import ChooseDemo from '../Choose'
import {clickablesMissingAppFeel} from '../../../testUtils/clickableFeel'

// 作品集 demo 的共用版型與 Choose 那一張,決策 31ve4-1 第 1、4~6、15、16 點
const messagesOf = {en, 'zh-TW': zhTW}

function LocationProbe() {
    const location = useLocation()
    const navigate = useNavigate()
    return (
        <>
            <output data-testid="location">{location.pathname + location.search}</output>
            <button type="button" data-testid="history-back" onClick={() => navigate(-1)}>history back</button>
        </>
    )
}

const renderDemo = ({locale = 'en', path = '/demo/choose', element = <ChooseDemo/>, messages} = {}) => render(
    <IntlProvider locale={locale} messages={messages ?? messagesOf[locale]}>
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/demo/:name" element={<>{element}<LocationProbe/></>}/>
            </Routes>
        </MemoryRouter>
    </IntlProvider>
)

const page = () => screen.getByTestId('demo-page')
const panel = () => screen.getByTestId('demo-step-panel')
const nextButton = (locale = 'en') => within(panel()).getByRole('button', {name: messagesOf[locale]['demo.layout.next']})
const location = () => screen.getByTestId('location').textContent

describe('/demo/choose 照劇本演出', () => {
    it.each(['en', 'zh-TW'])('%s:按「下一步」走完搶紅包,每一步的說明依序出現,有亮點的那幾步跳出亮點框', (locale) => {
        const messages = messagesOf[locale]
        renderDemo({locale})
        const steps = chooseScript.scenarios[0].steps

        steps.forEach((step, index) => {
            expect(within(panel()).getByText(messages[step.textId])).toBeInTheDocument()
            if (index > 0) expect(within(panel()).queryByText(messages[steps[index - 1].textId])).not.toBeInTheDocument()
            const highlight = within(panel()).queryByTestId('demo-highlight')
            if (step.highlightId) {
                expect(highlight).toHaveTextContent(messages[step.highlightId])
            } else {
                expect(highlight).not.toBeInTheDocument()
            }
            expect(panel()).toHaveTextContent(
                messages['demo.layout.step_counter'].replace('{current}', index + 1).replace('{total}', steps.length))
            if (index < steps.length - 1) fireEvent.click(nextButton(locale))
        })

        expect(within(panel()).queryByRole('button', {name: messages['demo.layout.next']})).not.toBeInTheDocument()
        fireEvent.click(within(panel()).getByRole('button', {name: messages['demo.layout.restart']}))
        expect(within(panel()).getByText(messages[steps[0].textId])).toBeInTheDocument()
    })

    it('劇本的每一步都有:搶紅包七步(含 H6 帶來的 1-5b)、匯入四步', () => {
        expect(chooseScript.scenarios.map(s => s.steps.map(step => step.id))).toEqual([
            ['1-1', '1-2', '1-3', '1-4', '1-5', '1-5b', '1-6'],
            ['2-1', '2-2', '2-3', '2-4'],
        ])
    })

    it('切到匯入名單的情境:從第一步開始,網址記著情境,上一頁回到搶紅包', () => {
        renderDemo()
        fireEvent.click(nextButton())
        fireEvent.click(screen.getByRole('link', {name: new RegExp(en['demo.choose.scenario.import.name'])}))

        expect(within(panel()).getByText(en['demo.choose.step.2-1.text'])).toBeInTheDocument()
        expect(location()).toBe('/demo/choose?scenario=import')
        expect(screen.getByRole('link', {name: new RegExp(en['demo.choose.scenario.import.name'])}))
            .toHaveAttribute('aria-current', 'page')

        fireEvent.click(screen.getByTestId('history-back'))
        expect(within(panel()).getByText(en['demo.choose.step.1-2.text'])).toBeInTheDocument()
    })

    it('網址帶情境與第幾步就直接打開那一步;上一步、上一頁都退回前一步', () => {
        renderDemo({path: '/demo/choose?scenario=import&step=3'})
        expect(within(panel()).getByText(en['demo.choose.step.2-3.text'])).toBeInTheDocument()

        fireEvent.click(nextButton())
        expect(location()).toBe('/demo/choose?scenario=import&step=4')
        fireEvent.click(screen.getByTestId('history-back'))
        expect(within(panel()).getByText(en['demo.choose.step.2-3.text'])).toBeInTheDocument()

        fireEvent.click(within(panel()).getByRole('button', {name: en['demo.layout.prev']}))
        expect(within(panel()).getByText(en['demo.choose.step.2-2.text'])).toBeInTheDocument()
    })

    it('第一步沒有上一步可按', () => {
        renderDemo()
        expect(within(panel()).getByRole('button', {name: en['demo.layout.prev']})).toBeDisabled()
    })

    it.each([
        '/demo/choose?scenario=nope&step=2',
        '/demo/choose?step=99',
        '/demo/choose?step=abc',
    ])('網址的情境或步數不對(%s)就從那個情境的第一步開始', (path) => {
        renderDemo({path})
        expect(within(panel()).getByText(en['demo.choose.step.1-1.text'])).toBeInTheDocument()
    })

    it('每一步經過的方塊標出第幾站,上方列出整條流向;沒經過的方塊不標', () => {
        renderDemo()
        // 1-1:主持人 → 伺服器 → 即時推播 → 手機
        const route = chooseScript.scenarios[0].steps[0].route
        const flow = within(panel()).getByRole('list', {name: en['demo.layout.flow_label']})
        expect(within(flow).getAllByRole('listitem').map(item => item.textContent))
            .toEqual(route.map(id => en[chooseScript.nodes[id]]))
        route.forEach((id, index) => {
            expect(screen.getByTestId(`demo-node-${id}`)).toHaveTextContent(String(index + 1))
            expect(screen.getByTestId(`demo-node-${id}`)).toHaveAttribute('data-active', 'true')
        })
        expect(screen.getByTestId('demo-node-queue')).toHaveAttribute('data-active', 'false')
        expect(screen.getByTestId('demo-node-phones')).toHaveTextContent(en['demo.choose.mark.whole_room'])
    })
})

describe('共用版型與內容分開', () => {
    // 版型與內容分開,換一份劇本不改版型(決策 31ve4-1 第 5 點)
    const fakeScript = {
        id: 'fake',
        nameId: 'fake.name',
        articlePostIds: {'zh-TW': 9001, en: 9002},
        nodes: {client: 'fake.node.client', api: 'fake.node.api'},
        scenarios: [{
            id: 'only',
            nameId: 'fake.scenario.only',
            nodes: ['client', 'api'],
            steps: [
                {id: 'a', route: ['client', 'api'], textId: 'fake.step.a', highlightId: 'fake.step.a.highlight'},
                {id: 'b', route: ['api'], marks: {client: {labelId: 'fake.mark.idle'}}, textId: 'fake.step.b'},
            ],
        }],
    }
    const fakeMessages = {
        ...en,
        'fake.name': 'Fake Project',
        'fake.node.client': 'Browser',
        'fake.node.api': 'Fake API',
        'fake.scenario.only': 'Only path',
        'fake.step.a': 'The browser calls the fake API.',
        'fake.step.a.highlight': 'Fake highlight sentence.',
        'fake.step.b': 'The fake API answers.',
        'fake.mark.idle': 'Waiting',
    }

    it('同一個版型元件換一份假劇本照樣演:標題、方塊、步驟、亮點、聲明、文章連結', () => {
        renderDemo({path: '/demo/fake', element: <FlowDemo script={fakeScript}/>, messages: fakeMessages})

        expect(screen.getByRole('heading', {level: 1})).toHaveTextContent('Fake Project')
        expect(page()).toHaveTextContent(en['demo.layout.disclaimer'])
        expect(screen.getByTestId('demo-node-client')).toHaveTextContent('Browser')
        expect(within(panel()).getByText('The browser calls the fake API.')).toBeInTheDocument()
        expect(within(panel()).getByTestId('demo-highlight')).toHaveTextContent('Fake highlight sentence.')

        fireEvent.click(nextButton())
        expect(within(panel()).getByText('The fake API answers.')).toBeInTheDocument()
        expect(screen.getByTestId('demo-node-client')).toHaveTextContent('Waiting')
        expect(screen.getByRole('link', {name: en['demo.layout.read_article']}))
            .toHaveAttribute('href', '/single-post?post_id=9002')
        expect(screen.queryByRole('navigation', {name: en['demo.layout.scenarios_label']})).not.toBeInTheDocument()
        expect(screen.queryByText(/Choose|搶紅包/)).not.toBeInTheDocument()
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

    it('英文介面:兩個情境的每一步都走過,畫面上沒有任何中文字', () => {
        const {container} = renderDemo()
        const cjk = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/
        chooseScript.scenarios.forEach(scenario => {
            fireEvent.click(screen.getByRole('link', {name: new RegExp(en[scenario.nameId])}))
            scenario.steps.forEach((_, index) => {
                expect(container.textContent).not.toMatch(cjk)
                if (index < scenario.steps.length - 1) fireEvent.click(nextButton())
            })
        })
        container.querySelectorAll('[aria-label]').forEach(el => expect(el.getAttribute('aria-label')).not.toMatch(cjk))
    })

    it('劇本用到的每個字在中英兩份語系檔都有', () => {
        const ids = [chooseScript.nameId, ...Object.values(chooseScript.nodes)]
        chooseScript.scenarios.forEach(scenario => {
            ids.push(scenario.nameId)
            if (scenario.taglineId) ids.push(scenario.taglineId)
            scenario.steps.forEach(step => {
                ids.push(step.textId)
                if (step.highlightId) ids.push(step.highlightId)
                Object.values(step.marks ?? {}).forEach(mark => ids.push(mark.labelId))
                ;[...step.route, ...Object.keys(step.marks ?? {})].forEach(id => expect(scenario.nodes).toContain(id))
            })
        })
        ids.forEach(id => {
            expect(en[id], id).toBeTruthy()
            expect(zhTW[id], id).toBeTruthy()
        })
    })
})

describe('兩個出口', () => {
    it.each([
        ['zh-TW', 421],
        ['en', 422],
    ])('%s:「讀完整文章」連到那一語系的文章(%s),「回作品集」連到「關於我」的作品集區', (locale, postId) => {
        renderDemo({locale})
        const messages = messagesOf[locale]
        expect(screen.getByRole('link', {name: messages['demo.layout.read_article']}))
            .toHaveAttribute('href', `/single-post?post_id=${postId}`)
        expect(screen.getByRole('link', {name: messages['demo.layout.back_to_portfolio']}))
            .toHaveAttribute('href', '/about#portfolio')
    })
})

describe('手機與電腦的版面', () => {
    it('每個連結與按鈕有按下狀態、滑鼠回饋、Tab 焦點框與 44px 點擊區', () => {
        renderDemo()
        expect(clickablesMissingAppFeel(page())).toEqual([])
    })

    // 亮點框不疊在圖上(決策 31ve4-1 第 16 點)
    it('手機寬:示意圖區與說明面板是上下兩塊,面板不是浮在圖上的', () => {
        renderDemo()
        expect(page().className).toContain('h-[calc(100dvh-3.5rem-56px-env(safe-area-inset-top)-env(safe-area-inset-bottom))]')
        const diagram = screen.getByRole('region', {name: en['demo.layout.diagram_label']})
        expect(diagram.compareDocumentPosition(panel()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        expect(panel().className).not.toMatch(/\b(absolute|fixed)\b/)
        expect(diagram.parentElement.className).toContain('overscroll-contain')
    })

    it('手機寬示意圖那一塊放不下時,換一步就把那一塊捲到這一步經過的第一個方塊,整頁不動', () => {
        renderDemo()
        const scroller = screen.getByRole('region', {name: en['demo.layout.diagram_label']}).parentElement
        Object.defineProperty(scroller, 'scrollHeight', {configurable: true, value: 600})
        Object.defineProperty(scroller, 'clientHeight', {configurable: true, value: 200})
        const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
            const top = this === scroller ? 100 : this.dataset.active === 'true' ? 400 : 0
            return {top, bottom: top + 30, left: 0, right: 0, width: 0, height: 30, x: 0, y: top}
        })
        const windowScroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
        try {
            fireEvent.click(nextButton())
            expect(scroller.scrollTop).toBe(300 - 8)
            expect(windowScroll).not.toHaveBeenCalled()
        } finally {
            spy.mockRestore()
            windowScroll.mockRestore()
        }
    })

    it('亮點框出現時有往上滑出的動畫,讀者設了減少動態就不動', () => {
        renderDemo()
        const highlight = within(panel()).getByTestId('demo-highlight')
        expect(highlight.className).toContain('animate-demo-rise')
        expect(highlight.className).toContain('motion-reduce:animate-none')
    })

    it('換一步時說明面板會念出新的說明給輔助工具', async () => {
        renderDemo()
        fireEvent.click(nextButton())
        await waitFor(() => expect(within(panel()).getByText(en['demo.choose.step.1-2.text']).closest('[aria-live]'))
            .toHaveAttribute('aria-live', 'polite'))
    })
})
