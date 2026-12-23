import React from 'react'
import fs from 'node:fs'
import path from 'node:path'
import {render, screen, within, fireEvent} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import {MemoryRouter, Route, Routes, useLocation} from 'react-router'
import en from '../../../locales/en.json'
import zhTW from '../../../locales/zh-TW.json'
import {agentAllScript} from '../scripts/agentAll'
import AgentAllDemo from '../AgentAll'
import {clickablesMissingAppFeel} from '../../../testUtils/clickableFeel'
import {mockViewport, resetViewport} from '../../../testUtils/mockViewport'

// /demo/agent-all,決策 34ve4-1 第 4~8、13 點;版型照決策 33ve4。
const messagesOf = {en, 'zh-TW': zhTW}

const SCRIPT = {
    accounting: {
        'zh-TW': [
            ['C1', 'AI 原生的企業平台:每個模組的流程裡都有 AI 協助,最後決定權在人。',
                'AI 原生:AI 不是掛在旁邊的聊天框,而是內建在每一個流程環節;能幫的都幫,決定權交還給使用者。'],
            ['C2', '不懂會計填不出科目,審核人逐張對單據,核准後還要手打進 ERP。', null],
            ['C4', 'AI 讀單據填好整張,單據答不出來的才留給人。', '每一格都標明是 AI 填的,每一格都改得動。'],
            ['C6', '審核人看 AI 的改法,一鍵套用或自己改,最後由人按核准。', '套用不等於核准:改好之後還是由人按下核准。'],
            ['C8', '機器人照固定步驟登進 ERP,這一步沒有 AI。', '該準的地方交給程式:登帳照腳本操作,不讓 AI 臨場發揮。'],
        ],
        en: [
            ['C1', "An AI-native enterprise platform: AI helps inside every module's workflow, and the final decision stays with people.",
                "AI-native: AI isn't a chat box on the side; it's built into every step. Help with everything we can, and leave the decision to the user."],
            ['C2', "Non-accountants can't fill in the accounts, reviewers check every receipt by hand, and someone retypes it all into the ERP.", null],
            ['C4', "AI reads the receipt and fills in the form; only what the receipt can't answer is left to the person.",
                'Every field AI filled is marked as such, and every field can be changed.'],
            ['C6', "The reviewer sees AI's fix, applies it in one click or edits it, and a person presses Approve.",
                "Applying isn't approving: a person still presses Approve."],
            ['C8', 'The robot enters it into the ERP following fixed steps; no AI in this step.',
                'Where it must be exact, leave it to code: entries follow a script, with no AI improvising.'],
        ],
    },
}

function LocationProbe() {
    const location = useLocation()
    return <output data-testid="location">{location.pathname + location.search}</output>
}

const renderDemo = ({locale = 'en', path = '/demo/agent-all'} = {}) => render(
    <IntlProvider locale={locale} messages={messagesOf[locale]}>
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/demo/:name" element={<><AgentAllDemo/><LocationProbe/></>}/>
            </Routes>
        </MemoryRouter>
    </IntlProvider>,
)

const page = () => screen.getByTestId('demo-page')
const panel = () => screen.getByTestId('demo-step-panel')
const stage = () => screen.getByTestId('demo-stage')
const stepText = () => screen.getByTestId('demo-step-text')
const nextButton = (locale = 'en') => within(panel()).getByRole('button', {name: messagesOf[locale]['demo.layout.next']})
const location = () => screen.getByTestId('location').textContent
const scenarioOf = (id) => agentAllScript.scenarios.find(scenario => scenario.id === id)
const part = (id) => stage().querySelector(`[data-part="${id}"]`)
const aiMarks = () => stage().querySelectorAll('[data-ai-mark]')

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

afterEach(() => {
    resetViewport()
    mockReducedMotion(false)
})

describe('/demo/agent-all 照劇本演出', () => {
    it.each(['zh-TW', 'en'])('%s:會計情境按「下一步」走完,每一步的說明與亮點框依序是劇本那一句', (locale) => {
        renderDemo({locale})
        const expected = SCRIPT.accounting[locale]
        expect(scenarioOf('accounting').steps.map(step => step.id)).toEqual(expected.map(([id]) => id))

        expected.forEach(([, text, highlight], index) => {
            expect(stepText().textContent).toBe(text)
            const box = within(panel()).queryByTestId('demo-highlight')
            if (highlight) expect(box).toHaveTextContent(highlight)
            else expect(box).not.toBeInTheDocument()
            if (index < expected.length - 1) fireEvent.click(nextButton(locale))
        })
        expect(within(panel()).getByRole('button', {name: messagesOf[locale]['demo.layout.restart']})).toBeInTheDocument()
    })

    it('網址記著第幾步,上一步 / 下一步只換網址', () => {
        renderDemo()
        fireEvent.click(nextButton())
        expect(location()).toBe('/demo/agent-all?step=2')
    })
})

describe('會計情境每一步的部件狀態照劇本', () => {
    const open = (stepNumber) => renderDemo({path: `/demo/agent-all?step=${stepNumber}`})
    const moduleState = (key) => stage().querySelector(`[data-module="${key}"]`).getAttribute('data-emphasis')

    it('C1 產品:五個模組都在,會計最亮、其餘轉暗;除了打卡每塊旁一顆 AI 標記;做決定的人亮著', () => {
        open(1)
        expect(['qa', 'data', 'hr', 'clock', 'accounting'].map(moduleState)).toEqual(['dim', 'dim', 'dim', 'dim', 'on'])
        expect(aiMarks()).toHaveLength(4)
        expect(stage().querySelector('[data-module="clock"] [data-ai-mark]')).toBeNull()
        expect(part('decider')).toHaveAttribute('data-state', 'on')
        expect(part('phone')).toHaveAttribute('data-state', 'dim')
    })

    it('C2 問題:科目、類別閃問號,後台一疊單據,一隻手手打進 ERP;畫面上沒有 AI 標記', () => {
        open(2)
        expect(aiMarks()).toHaveLength(0)
        expect(stage().querySelector('[data-field="account"]')).toHaveAttribute('data-field-state', 'question')
        expect(stage().querySelector('[data-field="category"]')).toHaveAttribute('data-field-state', 'question')
        expect(within(stage()).getByTestId('demo-receipt-stack')).toBeInTheDocument()
        expect(within(stage()).getByTestId('demo-typing-hand')).toBeInTheDocument()
        expect(stage().querySelector('[data-erp="manual"]')).toBeInTheDocument()
        expect(stage().querySelectorAll('[data-typing-key]')).toHaveLength(3)
        expect(stage().querySelector('[data-erp="manual"] [data-erp-typing]')).not.toBeNull()
        expect(part('robot')).toBeNull()
    })

    it('C4 AI 填好整張:五格旁各一顆 AI 標記,部門、誰付的留給人填、旁邊沒有 AI 標記', () => {
        open(3)
        const marked = ['payee', 'date', 'amount', 'category', 'purpose']
        marked.forEach(key => {
            const row = stage().querySelector(`[data-field="${key}"]`)
            expect(row).toHaveAttribute('data-field-state', 'filled')
            expect(row.querySelector('[data-ai-mark]')).not.toBeNull()
        })
        ;['department', 'paid_by'].forEach(key => {
            const row = stage().querySelector(`[data-field="${key}"]`)
            expect(row).toHaveAttribute('data-field-state', 'ask')
            expect(row.querySelector('[data-ai-mark]')).toBeNull()
        })
        expect(part('phone')).toHaveAttribute('data-state', 'on')
    })

    it('C6 審核人套用並核准:原本與 AI 建議並排,不一樣的兩格套用後換掉,做決定的人按下核准', () => {
        open(4)
        const review = within(stage()).getByTestId('demo-review')
        expect(review).toHaveTextContent(en['demo.agent_all.prop.original_entry'])
        expect(review).toHaveTextContent(en['demo.agent_all.prop.suggested_entry'])
        expect(review.querySelectorAll('[data-review-applied]')).toHaveLength(2)
        expect(within(stage()).getByTestId('demo-apply')).toHaveTextContent(en['demo.agent_all.prop.apply'])
        expect(within(stage()).getByTestId('demo-approved')).toBeInTheDocument()
        expect(within(stage()).getByTestId('demo-decider')).toHaveAttribute('data-decider', 'pressed')
        expect(part('decider')).toHaveAttribute('data-state', 'on')
    })

    it('C8 機器人登 ERP:登入打勾、欄位填上、整張打勾;整個畫面沒有 AI 標記', () => {
        open(5)
        expect(aiMarks()).toHaveLength(0)
        expect(part('robot')).toHaveAttribute('data-state', 'on')
        expect(stage().querySelector('[data-erp="robot"]')).toBeInTheDocument()
        expect(stage().querySelectorAll('[data-erp-filled]')).toHaveLength(3)
        expect(within(stage()).getByTestId('demo-erp-done')).toBeInTheDocument()
    })
})

describe('動態與輔助工具', () => {
    it('平常看得到東西在流:C4 有一顆 AI 送出的小點', () => {
        renderDemo({path: '/demo/agent-all?step=3'})
        expect(stage().querySelectorAll('[data-flow-dot]').length).toBeGreaterThan(0)
    })

    it('開「減少動態效果」:每一步都沒有流動的小點、沒有掛動畫,但每一步的狀態照樣顯示', () => {
        mockReducedMotion(true)
        renderDemo()
        const steps = scenarioOf('accounting').steps
        steps.forEach((step, index) => {
            expect(stage().querySelectorAll('[data-flow-dot]')).toHaveLength(0)
            stage().querySelectorAll('[style]').forEach(el => expect(el.getAttribute('style')).not.toMatch(/animation/))
            if (step.id === 'C1') {
                expect(aiMarks()).toHaveLength(4)
                expect(stage().querySelector('[data-module="qa"]').getAttribute('style')).toMatch(/opacity: 0.3/)
            }
            if (step.id === 'C6') {
                expect(within(stage()).getByTestId('demo-approved')).toBeInTheDocument()
                expect(stage().querySelectorAll('[data-review-applied] rect')).toHaveLength(2)
            }
            if (step.id === 'C8') expect(within(stage()).getByTestId('demo-erp-done')).toBeInTheDocument()
            if (index < steps.length - 1) fireEvent.click(nextButton())
        })
    })

    it.each(['zh-TW', 'en'])('%s:每一步念出「說明 + 畫面」,示意圖的可讀名稱跟著步驟換', (locale) => {
        const messages = messagesOf[locale]
        renderDemo({locale})
        const steps = scenarioOf('accounting').steps
        const spoken = []
        steps.forEach((step, index) => {
            const live = stepText().closest('[aria-live]')
            expect(live).toHaveAttribute('aria-live', 'polite')
            expect(within(live).getByTestId('demo-step-scene')).toHaveTextContent(messages[step.sceneId])
            expect(within(stage()).getByRole('img')).toHaveAttribute('aria-label', messages[step.sceneId])
            spoken.push(messages[step.sceneId])
            if (index < steps.length - 1) fireEvent.click(nextButton(locale))
        })
        expect(new Set(spoken).size).toBe(steps.length)
    })
})

describe('語言', () => {
    it.each(['wide', 'tall'])('英文介面(%s 排法):每一步都走過,畫面上與可讀名稱裡沒有劇本的中文字', (orientation) => {
        if (orientation === 'wide') mockViewport('desktop')
        const {container} = renderDemo()
        const cjk = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/
        agentAllScript.scenarios.forEach((scenario, scenarioIndex) => {
            if (scenarioIndex > 0) fireEvent.click(screen.getByRole('link', {name: new RegExp(en[scenario.nameId])}))
            scenario.steps.forEach((_, index) => {
                expect(container.textContent).not.toMatch(cjk)
                container.querySelectorAll('[aria-label]').forEach(el => expect(el.getAttribute('aria-label')).not.toMatch(cjk))
                if (index < scenario.steps.length - 1) fireEvent.click(nextButton())
            })
        })
    })

    it('劇本與場景用到的每個字在中英兩份語系檔都有', () => {
        const sceneDir = path.resolve(__dirname, '../AgentAll')
        const sceneSource = fs.readdirSync(sceneDir).map(file => fs.readFileSync(path.join(sceneDir, file), 'utf8')).join('\n')
        const literal = [...sceneSource.matchAll(/"(demo\.agent_all\.[\w.]+)"/g)].map(match => match[1])
        const templated = [...sceneSource.matchAll(/`demo\.agent_all\.(\w+)\.\$\{/g)].map(match => match[1])
        expect(literal.length).toBeGreaterThan(10)
        const ids = [agentAllScript.nameId, ...literal]
        templated.forEach(group => ids.push(...Object.keys(en).filter(key => key.startsWith(`demo.agent_all.${group}.`))))
        agentAllScript.scenarios.forEach(scenario => {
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
        Object.keys(en).filter(key => key.startsWith('demo.agent_all.')).forEach(id => expect(zhTW[id], id).toBeTruthy())
        Object.keys(zhTW).filter(key => key.startsWith('demo.agent_all.')).forEach(id => expect(en[id], id).toBeTruthy())
    })
})

describe('兩個出口', () => {
    it.each([
        ['zh-TW', 680],
        ['en', 681],
    ])('%s:「讀完整文章」在面板裡、連到那一語系的產品總覽(%s),返回箭頭連到「關於我」的作品集區', (locale, postId) => {
        renderDemo({locale, path: '/demo/agent-all?step=2'})
        const messages = messagesOf[locale]
        expect(within(panel()).getByRole('link', {name: new RegExp(messages['demo.layout.read_article'])}))
            .toHaveAttribute('href', `/single-post?post_id=${postId}`)
        expect(screen.getByRole('link', {name: messages['demo.layout.back_to_portfolio']})).toHaveAttribute('href', '/about#portfolio')
    })
})

describe('手機與電腦的版面', () => {
    it('每個連結與按鈕有按下狀態、滑鼠回饋、Tab 焦點框與 44px 點擊區', () => {
        renderDemo()
        expect(clickablesMissingAppFeel(page())).toEqual([])
    })

    it('手機寬用直的示意圖、電腦寬用橫的', () => {
        const {unmount} = renderDemo()
        expect(within(stage()).getByRole('img'))
            .toHaveAttribute('viewBox', `0 0 ${agentAllScript.stage.tall.width} ${agentAllScript.stage.tall.height}`)
        unmount()
        mockViewport('desktop')
        renderDemo()
        expect(within(stage()).getByRole('img'))
            .toHaveAttribute('viewBox', `0 0 ${agentAllScript.stage.wide.width} ${agentAllScript.stage.wide.height}`)
    })
})
