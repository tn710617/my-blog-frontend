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
            ["C1", "AI 原生的企業平台:每個模組的流程裡都有 AI 協助,最後決定權在人。", "AI 原生:AI 不是掛在旁邊的聊天框,而是內建在每一個流程環節;能幫的都幫,決定權交還給使用者。"],
            ["C2", "不懂會計填不出科目,審核人逐張對單據,核准後還要手打進 ERP。", null],
            ["C3", "送件人只要先傳一張單據。", null],
            ["C4", "AI 讀單據填好整張,單據答不出來的才留給人。", "每一格都標明是 AI 填的,每一格都改得動。"],
            ["C5", "送出前 AI 先看一遍:送件人答得出的當場說,會計上的事交給審核人。", "AI 的意見不擋送出:可以改,也可以「我確認過了,照樣送」。"],
            ["C6", "審核人看 AI 的改法,一鍵套用或自己改,最後由人按核准。", "套用不等於核准:改好之後還是由人按下核准。"],
            ["C7", "寫進 ERP 之前,再給人看一次機器人會怎麼登。", null],
            ["C8", "機器人照固定步驟登進 ERP,這一步沒有 AI。", "該準的地方交給程式:登帳照腳本操作,不讓 AI 臨場發揮。"],
        ],
        en: [
            ["C1", "An AI-native enterprise platform: AI helps inside every module's workflow, and the final decision stays with people.", "AI-native: AI isn't a chat box on the side; it's built into every step. Help with everything we can, and leave the decision to the user."],
            ["C2", "Non-accountants can't fill in the accounts, reviewers check every receipt by hand, and someone retypes it all into the ERP.", null],
            ["C3", "The submitter just uploads a receipt first.", null],
            ["C4", "AI reads the receipt and fills in the form; only what the receipt can't answer is left to the person.", "Every field AI filled is marked as such, and every field can be changed."],
            ["C5", "Before submitting, AI takes a look: what the submitter can answer is shown now; accounting matters go to the reviewer.", "AI's comments never block a submission: fix it, or \"I've checked, submit anyway.\""],
            ["C6", "The reviewer sees AI's fix, applies it in one click or edits it, and a person presses Approve.", "Applying isn't approving: a person still presses Approve."],
            ["C7", "Before anything goes into the ERP, a person sees exactly how the robot will enter it.", null],
            ["C8", "The robot enters it into the ERP following fixed steps; no AI in this step.", "Where it must be exact, leave it to code: entries follow a script, with no AI improvising."],
        ],
    },
    leave: {
        'zh-TW': [
            ["L1", "AI 原生的企業平台:每個模組的流程裡都有 AI 協助,最後決定權在人。", "AI 原生:AI 不是掛在旁邊的聊天框,而是內建在每一個流程環節;能幫的都幫,決定權交還給使用者。"],
            ["L2", "不知道請哪種假,附錯證明要等主管退回,主管還得一份份讀附件。", null],
            ["L3", "AI 讀證明,預填假別和日期。", "不確定請哪種假,也可以描述狀況,讓 AI 建議並附上規定;選哪個還是自己。"],
            ["L4", "送出前 AI 檢查附件,有疑點當場說,可以改或照樣送。", "AI 只看四件事:姓名、日期、文件種類、清不清楚;不擋送出。"],
            ["L5", "主管看程式查的事實和 AI 整理的重點。", "數字由程式算,AI 只整理重點。"],
            ["L6", "准不准,由主管決定。", "AI 不給准或不准的建議:決定和責任都在主管。"],
        ],
        en: [
            ["L1", "An AI-native enterprise platform: AI helps inside every module's workflow, and the final decision stays with people.", "AI-native: AI isn't a chat box on the side; it's built into every step. Help with everything we can, and leave the decision to the user."],
            ["L2", "Employees don't know which leave to pick, a wrong attachment means waiting to be sent back, and managers read every attachment.", null],
            ["L3", "AI reads the proof and pre-fills the leave type and dates.", "Not sure which leave? Describe it and AI suggests one with the rules attached; the choice is still yours."],
            ["L4", "Before submitting, AI checks the attachment and flags doubts on the spot; fix it or submit anyway.", "AI checks just four things: name, dates, document type, legibility, and never blocks the request."],
            ["L5", "The manager sees facts looked up by the program and a summary by AI.", "The numbers come from the program; AI only summarizes."],
            ["L6", "Whether to approve is the manager's call.", "AI gives no approve-or-reject advice: the decision and the responsibility stay with the manager."],
        ],
    },
    qa: {
        'zh-TW': [
            ["Q1", "AI 原生的企業平台:每個模組的流程裡都有 AI 協助,最後決定權在人。", "AI 原生:AI 不是掛在旁邊的聊天框,而是內建在每一個流程環節;能幫的都幫,決定權交還給使用者。"],
            ["Q2", "想要一個數字,得找人翻系統、匯出報表、等好幾天。", null],
            ["Q3", "接上公司自己的資料庫:每間公司的資料都不同,我們依各家建立連線、產生說明書。", "問的不限平台上的模組:這間公司獨有的資料都能問;換一家公司,換的是說明書,不是程式。"],
            ["Q4", "員工在 LINE 上一句話問,AI 照說明書自己寫查詢去查。", "不用事先替每一種問題做好功能,AI 照說明書自己查;看得到什麼照身分,查不到或沒權限就明講。"],
            ["Q5", "用人話回答,不用等報表。", null],
        ],
        en: [
            ["Q1", "An AI-native enterprise platform: AI helps inside every module's workflow, and the final decision stays with people.", "AI-native: AI isn't a chat box on the side; it's built into every step. Help with everything we can, and leave the decision to the user."],
            ["Q2", "To get one number, someone has to dig through the system, export a report, and you wait days.", null],
            ["Q3", "Connect the company's own database: every company's data is different, so we connect to each one and produce a guide.", "Not limited to the platform's modules: ask about any data unique to the company. A new company means a new guide, not new code."],
            ["Q4", "An employee asks in one sentence on LINE, and AI writes the query itself using the guide.", "No feature needs to be built for each question in advance: AI looks it up following the guide. What you see depends on who you are, and if it can't be found or you lack access, it says so."],
            ["Q5", "It answers in plain language, no report to wait for.", null],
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

const SCENARIOS = ['accounting', 'leave', 'qa']

describe('/demo/agent-all 照劇本演出', () => {
    it('三個情境照劇本的順序:會計 8 步、請假 6 步、問答 5 步', () => {
        expect(agentAllScript.scenarios.map(scenario => scenario.id)).toEqual(SCENARIOS)
        SCENARIOS.forEach(id => expect(scenarioOf(id).steps.map(step => step.id)).toEqual(SCRIPT[id].en.map(([stepId]) => stepId)))
    })

    it.each(SCENARIOS.flatMap(id => [['zh-TW', id], ['en', id]]))('%s:%s 情境按「下一步」走完,每一步的說明與亮點框依序是劇本那一句', (locale, id) => {
        renderDemo({locale, path: `/demo/agent-all?scenario=${id}`})
        const expected = SCRIPT[id][locale]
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

    it('照順序發生、播完停在結果的步驟每 5 秒重播;本來就一直在動的 C2、Q3 不重播', () => {
        const replayed = agentAllScript.scenarios.flatMap(scenario => scenario.steps).filter(step => step.replayEvery).map(step => step.id)
        expect(replayed).toEqual(['C1', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'Q1', 'Q2', 'Q4', 'Q5'])
        agentAllScript.scenarios.flatMap(scenario => scenario.steps).filter(step => step.replayEvery)
            .forEach(step => expect(step.replayEvery).toBe(5))
    })
})

const open = (id, stepNumber) => renderDemo({path: `/demo/agent-all?scenario=${id}&step=${stepNumber}`})
const moduleState = (key) => stage().querySelector(`[data-module="${key}"]`).getAttribute('data-emphasis')
const modulesOn = () => ['qa', 'data', 'hr', 'clock', 'accounting'].filter(key => moduleState(key) === 'on')
const byTestId = (id) => within(stage()).getByTestId(id)
const squash = (text) => text.replace(/\s+/g, '')
const expectWrapped = (el, text) => expect(squash(el.textContent)).toContain(squash(text))

describe('三個情境的開場共用一格,只換亮的模組', () => {
    it.each([
        ['accounting', ['accounting']],
        ['leave', ['hr']],
        ['qa', ['qa', 'data']],
    ])('%s 第 1 步:除了打卡每塊旁一顆 AI 標記,做決定的人亮著,亮的是這個情境的模組', (id, lit) => {
        open(id, 1)
        expect(modulesOn()).toEqual(lit)
        expect(aiMarks()).toHaveLength(4)
        expect(stage().querySelector('[data-module="clock"] [data-ai-mark]')).toBeNull()
        expect(part('decider')).toHaveAttribute('data-state', 'on')
    })
})

describe('會計情境每一步的部件狀態照劇本', () => {
    it('C2 問題:科目、類別閃問號,後台一疊單據,一隻手手打進 ERP;畫面上沒有 AI 標記', () => {
        open('accounting', 2)
        expect(aiMarks()).toHaveLength(0)
        expect(stage().querySelector('[data-field="account"]')).toHaveAttribute('data-field-state', 'question')
        expect(stage().querySelector('[data-field="category"]')).toHaveAttribute('data-field-state', 'question')
        expect(byTestId('demo-receipt-stack')).toBeInTheDocument()
        expect(byTestId('demo-typing-hand')).toBeInTheDocument()
        expect(stage().querySelector('[data-erp="manual"]')).toBeInTheDocument()
        expect(stage().querySelectorAll('[data-typing-key]')).toHaveLength(3)
        expect(stage().querySelector('[data-erp="manual"] [data-erp-typing]')).not.toBeNull()
        expect(part('robot')).toBeNull()
    })

    it('C3 傳一張單據:手機拍下收據,收據小卡飛進會計方塊;AI 還沒出手', () => {
        open('accounting', 3)
        expect(byTestId('demo-viewfinder').querySelector('[data-doc="receipt"]')).not.toBeNull()
        expect(part('phone')).toHaveAttribute('data-state', 'on')
        expect(modulesOn()).toEqual(['accounting'])
        expect(stage().querySelectorAll('[data-flow-dot]')).toHaveLength(1)
        expect(aiMarks()).toHaveLength(0)
    })

    it('C4 AI 填好整張:五格旁各一顆 AI 標記,部門、誰付的留給人填、旁邊沒有 AI 標記', () => {
        open('accounting', 4)
        ;['payee', 'date', 'amount', 'category', 'purpose'].forEach(key => {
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

    it('C5 送出前 AI 先看:手機上一條黃色意見與「我確認過了,照樣送」,會計上的意見直接貼到審核人的傳票', () => {
        open('accounting', 5)
        expect(byTestId('demo-ai-scan')).toBeInTheDocument()
        expect(byTestId('demo-ai-comment')).toBeInTheDocument()
        expectWrapped(byTestId('demo-submit-anyway'), en['demo.agent_all.prop.submit_anyway'])
        const text = byTestId('demo-submit-anyway').querySelector('text')
        const shifts = [text, ...text.querySelectorAll('tspan')].filter(el => el.getAttribute('dy') === '0.35em')
        expect(shifts).toHaveLength(1)
        const laptop = part('laptop')
        expect(laptop).toHaveAttribute('data-state', 'on')
        expect(within(laptop).getByTestId('demo-voucher')).toBeInTheDocument()
        expect(within(laptop).getByTestId('demo-accounting-note')).toHaveTextContent(en['demo.agent_all.prop.accounting_note'])
        expect(within(part('phone')).queryByTestId('demo-accounting-note')).toBeNull()
    })

    it('C6 審核人套用並核准:原本與 AI 建議並排,不一樣的兩格套用後換掉,做決定的人按下核准', () => {
        open('accounting', 6)
        const review = byTestId('demo-review')
        expect(review).toHaveTextContent(en['demo.agent_all.prop.original_entry'])
        expect(review).toHaveTextContent(en['demo.agent_all.prop.suggested_entry'])
        expect(review.querySelectorAll('[data-review-applied]')).toHaveLength(2)
        expect(byTestId('demo-apply')).toHaveTextContent(en['demo.agent_all.prop.apply'])
        expect(byTestId('demo-approved')).toBeInTheDocument()
        expect(byTestId('demo-decider')).toHaveAttribute('data-decider', 'pressed')
        expect(part('decider')).toHaveAttribute('data-state', 'on')
    })

    it('C7 寫入前確認:確認卡列日期、科目、金額三行,做決定的人按下「派出」', () => {
        open('accounting', 7)
        const card = byTestId('demo-confirm-card')
        expect(card).toHaveTextContent(en['demo.agent_all.prop.robot_will_enter'])
        expect([...card.querySelectorAll('[data-card-row]')].map(row => row.getAttribute('data-card-row'))).toEqual(['date', 'account', 'amount'])
        expect(byTestId('demo-dispatch')).toHaveTextContent(en['demo.agent_all.prop.dispatch'])
        expect(byTestId('demo-dispatched')).toBeInTheDocument()
        expect(byTestId('demo-decider')).toHaveAttribute('data-decider', 'pressed')
        expect(aiMarks()).toHaveLength(0)
    })

    it('C8 機器人登 ERP:登入打勾、欄位填上、整張打勾;整個畫面沒有 AI 標記', () => {
        open('accounting', 8)
        expect(aiMarks()).toHaveLength(0)
        expect(part('robot')).toHaveAttribute('data-state', 'on')
        expect(stage().querySelector('[data-erp="robot"]')).toBeInTheDocument()
        expect(stage().querySelectorAll('[data-erp-filled]')).toHaveLength(3)
        expect(byTestId('demo-erp-done')).toBeInTheDocument()
    })
})

describe('請假情境每一步的部件狀態照劇本', () => {
    it('L2 問題:假別下拉一排問號,證明送到主管的後台、時鐘一直走,最後退回;畫面上沒有 AI 標記', () => {
        open('leave', 2)
        expect(aiMarks()).toHaveLength(0)
        expect(stage().querySelector('[data-field="leave_type"]')).toHaveAttribute('data-field-state', 'question')
        expect(byTestId('demo-leave-dropdown')).toHaveTextContent('???')
        expect(within(part('laptop')).getByTestId('demo-proof')).toBeInTheDocument()
        expect(within(part('laptop')).getByTestId('demo-clock')).toBeInTheDocument()
        expect(byTestId('demo-sent-back')).toHaveTextContent(en['demo.agent_all.prop.sent_back'])
        expect(part('laptop')).toHaveTextContent(en['demo.agent_all.node.manager_console'])
        expect(part('robot')).toBeNull()
        expect(part('erp')).toBeNull()
    })

    it('L3 AI 預填:證明飛進人事方塊,假別與起訖日期各一顆 AI 標記,事由由員工自己填、沒有標記', () => {
        open('leave', 3)
        expect(modulesOn()).toEqual(['hr'])
        expect(within(part('phone')).getByTestId('demo-proof')).toBeInTheDocument()
        ;['leave_type', 'dates'].forEach(key => {
            const row = stage().querySelector(`[data-field="${key}"]`)
            expect(row).toHaveAttribute('data-field-state', 'filled')
            expect(row.querySelector('[data-ai-mark]')).not.toBeNull()
        })
        const reason = stage().querySelector('[data-field="reason"]')
        expect(reason).toHaveAttribute('data-field-state', 'filled')
        expect(reason.querySelector('[data-ai-mark]')).toBeNull()
    })

    it('L4 附件檢查:姓名、日期、文件種類、清晰四格,只有文件種類是疑點;兩顆按鈕都在、送出不被擋', () => {
        open('leave', 4)
        const checks = [...byTestId('demo-attachment-check').querySelectorAll('[data-check]')]
        expect(checks.map(row => [row.getAttribute('data-check'), row.getAttribute('data-check-result')]))
            .toEqual([['name', 'ok'], ['date', 'ok'], ['doc_type', 'doubt'], ['legible', 'ok']])
        expectWrapped(byTestId('demo-fix-attachment'), en['demo.agent_all.prop.fix_attachment'])
        expectWrapped(byTestId('demo-submit-anyway'), en['demo.agent_all.prop.submit_anyway'])
    })

    it('L5 事實卡:程式查的三行與一行標著 AI 標記的整理;卡上沒有准或不准的建議', () => {
        open('leave', 5)
        const card = byTestId('demo-fact-card')
        expect(card.querySelectorAll('[data-fact]')).toHaveLength(3)
        expect(card).toHaveTextContent(en['demo.agent_all.prop.fact_balance'])
        expect(within(card).getByTestId('demo-ai-summary').querySelector('[data-ai-mark]')).not.toBeNull()
        expect(card.querySelectorAll('[data-ai-mark]')).toHaveLength(1)
        expect(card).not.toHaveTextContent(en['demo.agent_all.prop.approve'])
    })

    it('L6 主管決定:做決定的人按下核准,員工手機跳「已核准」', () => {
        open('leave', 6)
        expect(byTestId('demo-decider')).toHaveAttribute('data-decider', 'pressed')
        expect(part('decider')).toHaveAttribute('data-state', 'on')
        expect(within(part('phone')).getByTestId('demo-approved-banner')).toHaveTextContent(en['demo.agent_all.prop.approved'])
        expect(aiMarks()).toHaveLength(0)
    })
})

describe('問答情境每一步的部件狀態照劇本', () => {
    it('Q2 問題:主管頭上一個問維修費用的泡泡,連到同事的電腦翻系統、匯出報表,日曆一頁頁翻;沒有 AI 標記', () => {
        open('qa', 2)
        expect(aiMarks()).toHaveLength(0)
        expectWrapped(within(part('manager')).getByTestId('demo-question-bubble'), en['demo.agent_all.prop.question'])
        expect(part('laptop')).toHaveTextContent(en['demo.agent_all.node.colleague_computer'])
        expect(byTestId('demo-system-screen')).toBeInTheDocument()
        expect(byTestId('demo-report')).toBeInTheDocument()
        expect(within(part('calendar')).getByTestId('demo-calendar')).toBeInTheDocument()
        expect(part('decider')).toBeNull()
    })

    it('Q3 接上公司自己的資料庫:人事、會計方塊轉暗,資料庫帶著這家獨有資料的圖示,連線旁長出說明書', () => {
        open('qa', 3)
        expect(modulesOn()).toEqual(['qa', 'data'])
        expect(part('db')).toHaveAttribute('data-state', 'on')
        expect(within(part('db')).getByTestId('demo-db-icons')).toBeInTheDocument()
        expect(byTestId('demo-db-link')).toBeInTheDocument()
        expect(within(part('guide')).getByTestId('demo-guide')).toBeInTheDocument()
        expect(part('guide')).toHaveTextContent(en['demo.agent_all.node.guide'])
    })

    it.each([3, 4, 5])('Q%i 資料庫的連線接在亮起的「接公司資料」那一格正下方,不是別格底下', (stepNumber) => {
        open('qa', stepNumber)
        const block = stage().querySelector('[data-module="data"] rect')
        const blockMid = Number(block.getAttribute('x')) + Number(block.getAttribute('width')) / 2
        const [start, bend] = byTestId('demo-db-link').querySelector('polyline').getAttribute('points').split(' ')
            .map(point => point.split(',').map(Number))
        expect(start[0]).toBeCloseTo(blockMid, 5)
        expect(bend[0]).toBeCloseTo(blockMid, 5)
        expect(bend[1]).toBeGreaterThanOrEqual(start[1])
    })

    it('Q4 一句話問:LINE 對話送出問題,AI 翻開說明書寫下查詢單,小點去資料庫再回來', () => {
        open('qa', 4)
        const chat = within(part('phone')).getByTestId('demo-chat')
        expect(chat.querySelectorAll('[data-chat-message="me"]')).toHaveLength(1)
        expect(chat.querySelectorAll('[data-chat-message="them"]')).toHaveLength(0)
        expect(part('phone')).toHaveTextContent(en['demo.agent_all.node.chat'])
        expect(within(part('guide')).getByTestId('demo-query-slip')).toBeInTheDocument()
        expect(part('guide').querySelector('[data-ai-mark]')).not.toBeNull()
        expect(stage().querySelectorAll('[data-flow-dot]')).toHaveLength(3)
    })

    it('Q5 用人話回答:回覆泡泡裡一張 10~12 月三根長條的小圖和一句話', () => {
        open('qa', 5)
        const reply = within(part('phone')).getByTestId('demo-chat').querySelector('[data-chat-message="them"]')
        expect(reply.querySelectorAll('[data-bar]')).toHaveLength(3)
        expect(reply).toHaveTextContent(['Oct', 'Nov', 'Dec'].join(''))
        expectWrapped(reply, en['demo.agent_all.prop.answer'])
    })
})

describe('動態與輔助工具', () => {
    it('平常看得到東西在流:C4 有一顆 AI 送出的小點', () => {
        open('accounting', 4)
        expect(stage().querySelectorAll('[data-flow-dot]').length).toBeGreaterThan(0)
    })

    it.each(SCENARIOS)('開「減少動態效果」(%s):每一步都沒有流動的小點、沒有掛動畫,但每一步的狀態照樣顯示', (id) => {
        mockReducedMotion(true)
        renderDemo({path: `/demo/agent-all?scenario=${id}`})
        const steps = scenarioOf(id).steps
        const finalState = {
            C1: () => expect(stage().querySelector('[data-module="qa"]').getAttribute('style')).toMatch(/opacity: 0.3/),
            C5: () => {
                expect(byTestId('demo-ai-comment')).toBeInTheDocument()
                expect(byTestId('demo-accounting-note')).toBeInTheDocument()
            },
            C6: () => {
                expect(byTestId('demo-approved')).toBeInTheDocument()
                expect(stage().querySelectorAll('[data-review-applied] rect')).toHaveLength(2)
            },
            C7: () => expect(byTestId('demo-dispatched')).toBeInTheDocument(),
            C8: () => expect(byTestId('demo-erp-done')).toBeInTheDocument(),
            L2: () => expect(byTestId('demo-sent-back')).toBeInTheDocument(),
            L6: () => expect(byTestId('demo-approved-banner')).toBeInTheDocument(),
            Q2: () => expect(byTestId('demo-report')).toBeInTheDocument(),
            Q5: () => expect(stage().querySelectorAll('[data-bar]')).toHaveLength(3),
        }
        steps.forEach((step, index) => {
            expect(stage().querySelectorAll('[data-flow-dot]')).toHaveLength(0)
            stage().querySelectorAll('[style]').forEach(el => expect(el.getAttribute('style')).not.toMatch(/animation/))
            finalState[step.id]?.()
            if (index < steps.length - 1) fireEvent.click(nextButton())
        })
    })

    it.each(SCENARIOS.flatMap(id => [['zh-TW', id], ['en', id]]))('%s(%s):每一步念出「說明 + 畫面」,示意圖的可讀名稱跟著步驟換', (locale, id) => {
        const messages = messagesOf[locale]
        renderDemo({locale, path: `/demo/agent-all?scenario=${id}`})
        const steps = scenarioOf(id).steps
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
