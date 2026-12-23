import React from 'react'
import fs from 'node:fs'
import path from 'node:path'
import {render, screen, within, fireEvent} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import {MemoryRouter, Route, Routes, useLocation} from 'react-router'
import en from '../../../locales/en.json'
import zhTW from '../../../locales/zh-TW.json'
import {dispatchFlowScript} from '../scripts/dispatchFlow'
import DispatchFlowDemo from '../DispatchFlow'
import {DISPATCH_FLOW_GEOMETRY} from '../DispatchFlow/DispatchFlowScene'
import {clickablesMissingAppFeel} from '../../../testUtils/clickableFeel'
import {mockViewport, resetViewport} from '../../../testUtils/mockViewport'

// /demo/dispatch-flow 照決策 35ve4-1 第 2、6、7 點,牌子與亮暗照決策 36ve4-1 第 1~6 點、決策 37ve4-1 第 1、4 點;版型照決策 33ve4。
const messagesOf = {en, 'zh-TW': zhTW}

const SCRIPT = {
    release: {
        'zh-TW': [
            ["M1", "一句需求進去,一群 AI 把它做到上線;人只在手機上做決定。", "每一段一個專門的 AI 角色;正確靠結構,不綁任何一家 AI。"],
            ["M2", "一個 AI 從頭包到尾,自己說做完;人一離開電腦,整件事就停。", null],
            ["M3", "決策層把需求拆成一題一題問。", "一次只問一題,答完當場寫進草案;問完之前不開工。"],
            ["M4", "問題送到手機,回一句或按個讚,事情就往下走。", "按 👍 就等於「照你的建議」;人在哪裡都能做這一步。"],
            ["M5", "談完的結論寫進紀錄,拆成一張張票。", "沒被採用的選項也記下來,連同為什麼不採用。"],
            ["M6", "依票的種類,給施工的 AI 多交代一段。", "票上的標籤決定多收到哪些要求:前端票多介面規矩、手機票多手機體驗的標準、資安票多資安檢查。"],
            ["M7", "另一家的 AI 來審,擋下沒做對的地方,退回修好。", "施工可以是 Claude、Codex 或 Gemini,審查刻意換另一家:同一個模型寫、同一個模型審,盲點一樣。"],
            ["M8", "合併前,要人決定的事問完,再送一份白話摘要。", "不帶著懸而未決的事上線;摘要寫給不懂程式的人看。"],
            ["M9", "審過的票自動合併,一次一張;做完一張,自動接下一張。", "自動合併只在人事先給的授權範圍內。"],
        ],
        en: [
            ["M1", "One request goes in, and a team of AIs takes it all the way to release; the person only makes decisions on a phone.", "A dedicated AI role for each stage; correctness comes from structure, not tied to any one AI vendor."],
            ["M2", "One AI does it all and declares itself done; the moment the person leaves the computer, everything stops.", null],
            ["M3", "The decision layer breaks the request into questions.", "One question at a time, each answer written into the draft on the spot; no work starts until the questions are done."],
            ["M4", "Questions arrive on the phone; reply or tap a thumbs-up, and the work moves on.", "A 👍 means \"go with your recommendation\", and it works from anywhere."],
            ["M5", "The conclusions go into the record and are split into tickets.", "Options not taken are recorded too, with the reason."],
            ["M6", "Depending on the ticket, the building AI gets extra instructions.", "The tags decide the extras: interface rules for frontend, mobile experience standards for mobile, security checks for security."],
            ["M7", "A different vendor's AI reviews it, blocks what isn't right, and sends it back to be fixed.", "Building can be Claude, Codex or Gemini; review deliberately goes to another vendor, since the same model writing and reviewing shares the same blind spots."],
            ["M8", "Before merging, the person's questions get answered, then a plain-language summary arrives.", "Nothing ships with open questions, and the summary is written for people who don't code."],
            ["M9", "Reviewed tickets merge automatically, one at a time; when one is done, the next one starts.", "Automatic merging only happens within the authorization the person gave in advance."],
        ],
    },
    parallel: {
        'zh-TW': [
            ["P1", "一句需求進去,一群 AI 把它做到上線;人只在手機上做決定。", "每一段一個專門的 AI 角色;正確靠結構,不綁任何一家 AI。"],
            ["P2", "同一個資料夾裡同時改,後存的蓋掉先存的;各自好,合起來卻壞。", null],
            ["P3", "每張票一個獨立的工作區,桌與桌互相看不到。", "要參考的其他專案也上桌,但只能看、不能改。"],
            ["P4", "同時改同一個專案,誰也蓋不到誰。", null],
            ["P5", "合併時把牽動到的專案一起鎖,在鎖裡併最新主線、跑全套測試。", "一張票改了前端和後端,合併時兩邊一起上鎖。"],
            ["P6", "一張紅了立刻放鎖退回,另一張照樣進主線。", "合之前再比對一次程式的指紋,對不上就擋下。"],
        ],
        en: [
            ["P1", "One request goes in, and a team of AIs takes it all the way to release; the person only makes decisions on a phone.", "A dedicated AI role for each stage; correctness comes from structure, not tied to any one AI vendor."],
            ["P2", "Edit in one folder at once and the later save wipes the earlier; each works alone, but together they break.", null],
            ["P3", "Every ticket gets its own workspace, and the desks can't see each other.", "Other projects needed for reference are on the desk too, but read-only."],
            ["P4", "They change the same project at the same time, and neither can overwrite the other.", null],
            ["P5", "When merging, every project the ticket touches is locked together, and inside the lock it takes the latest main line and runs the full test suite.", "A ticket that changed both frontend and backend locks both while it merges."],
            ["P6", "If one turns red, the lock is released and it goes back right away; the other still goes in.", "The code's fingerprint is checked once more right before merging; if it doesn't match, the merge stops."],
        ],
    },
    quota: {
        'zh-TW': [
            ["R1", "一句需求進去,一群 AI 把它做到上線;人只在手機上做決定。", "每一段一個專門的 AI 角色;正確靠結構,不綁任何一家 AI。"],
            ["R2a", "額度用完,整條線就停。", null],
            ["R2b", "測試擠在一起,拖慢整台機器。", null],
            ["R2c", "通知漏了,線就安靜停住。", null],
            ["R3", "額度快用完,就換帳號;換不了,改由另一家 AI 接手。", "不綁任何一家 AI、任何一個帳號。"],
            ["R4", "吃資源的工作排隊拿名額。", "機器記憶體吃緊時,也會先讓後來的等一等。"],
            ["R5", "看門狗巡一遍所有在跑的 AI,漏掉的撿回來。", "停太久、通知漏了,不必等人發現。"],
        ],
        en: [
            ["R1", "One request goes in, and a team of AIs takes it all the way to release; the person only makes decisions on a phone.", "A dedicated AI role for each stage; correctness comes from structure, not tied to any one AI vendor."],
            ["R2a", "When the quota runs out, the line stops.", null],
            ["R2b", "Tests pile up and slow the whole machine.", null],
            ["R2c", "A lost message means a silent stall.", null],
            ["R3", "When the quota is nearly used up, it switches accounts; if it can't, another vendor's AI takes over.", "Not tied to any one AI vendor or any one account."],
            ["R4", "Resource-heavy work queues for a slot.", "When the machine is short on memory, newcomers wait a little first."],
            ["R5", "A watchdog checks on every running AI and picks up what got lost.", "Stuck too long or a message lost: no need to wait for a person to notice."],
        ],
    },
}
function LocationProbe() {
    const location = useLocation()
    return <output data-testid="location">{location.pathname + location.search}</output>
}

const renderDemo = ({locale = 'en', path = '/demo/dispatch-flow'} = {}) => render(
    <IntlProvider locale={locale} messages={messagesOf[locale]}>
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/demo/:name" element={<><DispatchFlowDemo/><LocationProbe/></>}/>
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
const scenarioOf = (id) => dispatchFlowScript.scenarios.find(scenario => scenario.id === id)
const part = (id) => stage().querySelector(`[data-part="${id}"]`)
const byTestId = (id) => within(stage()).getByTestId(id)
const queryTestId = (id) => within(stage()).queryByTestId(id)
const signs = () => [...stage().querySelectorAll('[data-robot-sign]')].map(el => el.getAttribute('data-robot-sign'))
const open = (id, stepNumber, locale = 'en') => renderDemo({locale, path: `/demo/dispatch-flow?scenario=${id}&step=${stepNumber}`})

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

const SCENARIOS = ['release', 'parallel', 'quota']
const allSteps = () => dispatchFlowScript.scenarios.flatMap(scenario => scenario.steps.map((step, index) => [scenario.id, index + 1, step.id]))

describe('/demo/dispatch-flow 照劇本演出', () => {
    it('三個情境照劇本的順序:主情境 9 步、兩張票 6 步、額度 7 步,第 1 步都是共用開場', () => {
        expect(dispatchFlowScript.scenarios.map(scenario => scenario.id)).toEqual(SCENARIOS)
        SCENARIOS.forEach(id => expect(scenarioOf(id).steps.map(step => step.id)).toEqual(SCRIPT[id].en.map(([stepId]) => stepId)))
        const openings = SCENARIOS.map(id => scenarioOf(id).steps[0])
        openings.forEach(step => expect(step.textId).toBe(openings[0].textId))
    })

    it.each(SCENARIOS.flatMap(id => [['zh-TW', id], ['en', id]]))('%s:%s 情境按「下一步」走完,每一步的說明與亮點框依序是劇本那一句', (locale, id) => {
        renderDemo({locale, path: `/demo/dispatch-flow?scenario=${id}`})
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
        expect(location()).toBe('/demo/dispatch-flow?step=2')
    })

    it('每一步都是播完停在結果的一連串動作,都會重播', () => {
        allSteps().forEach(([scenario, stepNumber]) => {
            expect(scenarioOf(scenario).steps[stepNumber - 1].replayEvery).toBeGreaterThan(0)
        })
    })
})

describe('機器人頭上的牌子', () => {
    it.each(['en', 'zh-TW'])('%s:施工者、審查者每一步都寫廠牌(藍 Claude、橘 Codex、綠 Gemini),帳號只在額度那一步;決策層、派工者只寫角色', (locale) => {
        const m = messagesOf[locale]
        const roleOf = (key) => m[`demo.dispatch_flow.node.${key}`]
        const account = locale === 'en' ? 'Account' : '帳號'
        allSteps().forEach(([scenario, stepNumber, stepId]) => {
            const {unmount} = open(scenario, stepNumber, locale)
            signs().forEach(sign => {
                const [role] = sign.split('\n')
                if (role === roleOf('builder') || role === roleOf('reviewer')) expect(sign, stepId).toMatch(/Claude|Codex|Gemini/)
                if (role === roleOf('reviewer')) expect(sign, stepId).toContain('Codex')
                if (role === roleOf('decision') || role === roleOf('dispatcher')) expect(sign, stepId).toBe(role)
                if (sign.includes(account)) expect(['R2a', 'R3'], stepId).toContain(stepId)
            })
            stage().querySelectorAll('[data-testid="demo-robot-blue"], [data-testid="demo-robot-builder"]').forEach(robot => {
                const sign = robot.querySelector('[data-robot-sign]')
                if (sign) expect(sign.getAttribute('data-robot-sign')).toMatch(/Claude/)
            })
            unmount()
        })
    })

    it('開場在施工站旁待命的綠色機器人掛「Gemini」', () => {
        open('release', 1)
        expect(within(part('standby')).getByTestId('demo-robot-standby').querySelector('[data-robot-sign]'))
            .toHaveAttribute('data-robot-sign', 'Gemini')
    })
})

describe('主情境每一步的部件狀態照劇本', () => {
    it.each([
        ['release', ['phone', 'person', 'decision', 'dispatcher', 'builder', 'reviewer', 'mainline'], []],
        ['parallel', ['builder', 'reviewer', 'mainline'], ['phone', 'person', 'decision', 'dispatcher', 'standby']],
        ['quota', ['builder', 'reviewer', 'standby'], ['phone', 'person', 'decision', 'dispatcher', 'mainline']],
    ])('%s 第 1 步共用開場:一張票從手機一路走到主線,亮的那一段不同', (id, on, dim) => {
        open(id, 1)
        on.forEach(key => expect(part(key), key).toHaveAttribute('data-state', 'on'))
        dim.forEach(key => expect(part(key), key).toHaveAttribute('data-state', 'dim'))
        expect(stage().querySelectorAll('[data-flow-dot]').length).toBeGreaterThan(4)
        expect(byTestId('demo-mainline-glow')).toBeInTheDocument()
    })

    it('M2 問題:線上只剩一個灰色機器人,自己蓋「做完了」、一隻小蟲溜進主線;你離開電腦、整條線停住', () => {
        open('release', 2)
        ;['decision', 'dispatcher', 'builder', 'reviewer', 'phone'].forEach(key => expect(part(key), key).toBeNull())
        expect(within(part('solo')).getByTestId('demo-robot-solo')).toBeInTheDocument()
        expect(byTestId('demo-self-done')).toHaveTextContent(en['demo.dispatch_flow.prop.done'])
        expect(byTestId('demo-bug')).toBeInTheDocument()
        expect(byTestId('demo-robot-asks')).toHaveTextContent('?')
        expect(part('laptop')).toHaveAttribute('data-state', 'on')
        expect(byTestId('demo-person-leaves')).toHaveAttribute('opacity', '0.2')
        expect(byTestId('demo-line-paused')).toBeInTheDocument()
    })

    it('M3 一題一題問:手機送出需求,決策層回兩題、你各回一句,草案多兩行', () => {
        open('release', 3)
        const chat = within(part('phone')).getByTestId('demo-chat')
        expect(chat.querySelectorAll('[data-chat-message="them"]')).toHaveLength(2)
        expect(chat.querySelectorAll('[data-chat-message="me"]')).toHaveLength(3)
        expect(chat).toHaveTextContent(en['demo.dispatch_flow.prop.request'])
        expect(within(byTestId('demo-draft')).getAllByTestId('demo-draft-line')).toHaveLength(2)
        expect(part('decision')).toHaveAttribute('data-state', 'on')
        expect(part('dispatcher')).toHaveAttribute('data-state', 'dim')
    })

    it('M4 手機上按讚:問題泡泡、👍、「照建議」,你站在路上;草案收成一張票停在派工站', () => {
        open('release', 4)
        const squash = (text) => text.replace(/\s+/g, '')
        expect(squash(part('phone').textContent)).toContain(squash(en['demo.dispatch_flow.prop.suggest']))
        expect(squash(part('phone').textContent)).toContain(squash(en['demo.dispatch_flow.prop.go_ahead']))
        expect(byTestId('demo-thumbs-up')).toHaveTextContent('👍')
        expect(byTestId('demo-person')).toHaveAttribute('data-away', 'true')
        expect(byTestId('demo-road')).toBeInTheDocument()
        expect(byTestId('demo-ticket-parked')).toBeInTheDocument()
    })

    it('M5 寫進紀錄、拆成票:決策紀錄多一頁、一行被劃掉;從紀錄印出兩張票,焦點在「結論變成票」、不標前端手機', () => {
        open('release', 5)
        expect(byTestId('demo-decision-log-new-page')).toBeInTheDocument()
        expect(byTestId('demo-decision-log-struck')).toBeInTheDocument()
        const tickets = within(stage()).getAllByTestId('demo-ticket-printed')
        expect(tickets).toHaveLength(2)
        tickets.forEach(ticket => expect(ticket.querySelector('[data-ticket-tag], [data-ticket-caption]')).toBeNull())
        expect(byTestId('demo-to-tickets')).toHaveTextContent(en['demo.dispatch_flow.prop.to_tickets'])
    })

    it('M6 派工:派工者把票連同一段交代交到藍色施工者,線下寫出這一下在做什麼', () => {
        open('release', 6)
        expect(within(stage()).getAllByTestId('demo-brief').map(brief => brief.textContent)).toEqual([en['demo.dispatch_flow.prop.brief']])
        expect(byTestId('demo-handoff-note')).toHaveTextContent(en['demo.dispatch_flow.prop.handoff'])
        expect([...byTestId('demo-ticket-handed').querySelectorAll('[data-ticket-tag]')].map(tag => tag.getAttribute('data-ticket-tag')))
            .toEqual(['frontend', 'mobile'])
        expect(part('builder')).toHaveAttribute('data-state', 'on')
    })

    it('M7 另一家來審:橘色審查者擋下(鑰匙明文進了紀錄),修好再交後打綠勾', () => {
        open('release', 7)
        expect(byTestId('demo-blocked')).toHaveAttribute('data-note', 'lose')
        expect(byTestId('demo-blocked').textContent.replace(/\s+/g, ' ')).toContain('plain-text')
        expect(byTestId('demo-fixing')).toHaveTextContent(en['demo.dispatch_flow.prop.fixing'])
        expect(within(byTestId('demo-reviewed-work')).getByTestId('demo-review-pass')).toBeInTheDocument()
        expect(part('builder')).toHaveAttribute('data-state', 'on')
        expect(part('reviewer')).toHaveAttribute('data-state', 'on')
    })

    it('M8 合併前問完、再送摘要:兩題各回一句打勾,接著一張白話摘要卡', () => {
        open('release', 8)
        const chat = within(part('phone')).getByTestId('demo-chat')
        const replies = [...chat.querySelectorAll('[data-chat-message="me"]')]
        expect(replies).toHaveLength(2)
        replies.forEach(reply => expect(reply).toHaveTextContent('✓'))
        expect(byTestId('demo-summary-card')).toHaveTextContent(en['demo.dispatch_flow.prop.summary'])
    })

    it('M9 自動合併、接下一張:主線前一個排隊區、一次合併一張,正本亮;派工站拿起下一張交給施工者並寫出這一下,你的手機暗著', () => {
        open('release', 9)
        expect(byTestId('demo-one-at-a-time')).toHaveTextContent(en['demo.dispatch_flow.prop.one_at_a_time'])
        expect(within(byTestId('demo-merge-queue')).getAllByTestId('demo-queued-ticket')).toHaveLength(3)
        expect(byTestId('demo-next-handoff')).toHaveTextContent(en['demo.dispatch_flow.prop.next_handoff'])
        expect(byTestId('demo-mainline-glow')).toBeInTheDocument()
        expect(byTestId('demo-ticket-next')).toBeInTheDocument()
        expect(byTestId('demo-ticket-waiting')).toBeInTheDocument()
        expect(part('phone')).toHaveAttribute('data-state', 'dim')
        expect(part('person')).toHaveAttribute('data-state', 'dim')
    })
})

describe('兩張票同時改的部件狀態照劇本', () => {
    it('P2 問題:同一個資料夾裡藍、綠同改一個檔,最後只剩藍的;兩塊各自打勾的拼圖拼起來變紅', () => {
        open('parallel', 2)
        expect(byTestId('demo-shared-folder')).toBeInTheDocument()
        expect(part('shared')).toHaveTextContent(en['demo.dispatch_flow.prop.one_folder'])
        expect(within(stage()).getAllByTestId('demo-row-blue')).toHaveLength(2)
        expect(byTestId('demo-puzzle-left')).toHaveTextContent('✓')
        expect(byTestId('demo-puzzle-right')).toHaveTextContent('✓')
        expect(byTestId('demo-puzzle-broken')).toHaveTextContent('✕')
        expect(part('phone')).toBeNull()
    })

    it('P3 分桌:兩張桌子各一份複本與一份灰色帶鎖的其他專案,中間一道牆', () => {
        open('parallel', 3)
        expect(within(stage()).getAllByTestId('demo-desk-copy')).toHaveLength(2)
        expect(within(stage()).getAllByTestId('demo-desk-readonly')).toHaveLength(2)
        expect(byTestId('demo-wall')).toBeInTheDocument()
        expect(part('phone')).toBeNull()
        expect(part('person')).toBeNull()
    })

    it('P4 同時改:兩邊的複本一行行變色,主線的正本不動', () => {
        open('parallel', 4)
        expect(stage().querySelectorAll('[data-edited-row]')).toHaveLength(6)
        expect(queryTestId('demo-folder-front-glow')).toBeNull()
        expect(stage().querySelectorAll('[data-flow-dot]')).toHaveLength(0)
    })

    it('P5 合併鎖:票 A 標前端與後端、鎖扣上兩個專案;票 B 這一步沒它的事、連桌子一起暗著進排隊區;鎖裡測試一格格跑', () => {
        open('parallel', 5)
        expect([...byTestId('demo-ticket-a').querySelectorAll('[data-ticket-tag]')].map(tag => tag.getAttribute('data-ticket-tag')))
            .toEqual(['frontend', 'backend'])
        expect(byTestId('demo-ticket-a-projects')).toHaveTextContent(en['demo.dispatch_flow.prop.backend'])
        expect(byTestId('demo-lock')).toBeInTheDocument()
        expect(byTestId('demo-ticket-b').querySelector('g')).toHaveAttribute('opacity', '0.35')
        expect(byTestId('demo-desk-b-light')).toHaveAttribute('data-final-light', 'dim')
        expect(byTestId('demo-desk-b-light')).toHaveAttribute('opacity', '0.35')
        expect(byTestId('demo-desk-a-light')).not.toHaveAttribute('opacity')
        expect(part('queue')).toHaveAttribute('data-state', 'on')
        expect(byTestId('demo-tests-a')).toHaveAttribute('data-test-results', 'pass,pass,run,run,run')
    })

    it('P6 合併亮暗換手:A 合併時 A 亮、B 暗,A 退回後轉暗;B 從排隊區走進鎖時連同桌上牌子與施工者一起亮', () => {
        open('parallel', 6)
        const deskA = byTestId('demo-desk-a-light')
        const deskB = byTestId('demo-desk-b-light')
        expect(deskA).toHaveAttribute('data-final-light', 'dim')
        expect(deskA).toHaveAttribute('opacity', '0.35')
        expect(deskA.getAttribute('style')).toMatch(/df-dim/)
        expect(deskB).toHaveAttribute('data-final-light', 'on')
        expect(deskB).not.toHaveAttribute('opacity')
        expect(deskB.getAttribute('style')).toMatch(/df-undim/)
        expect(within(deskB).getByText(en['demo.dispatch_flow.prop.ticket_b'])).toBeInTheDocument()
        expect(deskB.querySelector('[data-robot-sign]')).toHaveAttribute('data-robot-sign', `${en['demo.dispatch_flow.node.builder']}\nGemini`)
        expect(byTestId('demo-ticket-b').getAttribute('style')).toMatch(/df-three-stop/)
        expect(byTestId('demo-ticket-b').querySelector('g').getAttribute('style')).toMatch(/df-undim/)
        expect(byTestId('demo-ticket-a').querySelector('g')).toHaveAttribute('opacity', '0.35')
        expect(byTestId('demo-sent-back')).toHaveTextContent(en['demo.dispatch_flow.prop.sent_back'])
        expect(byTestId('demo-tests-b')).toHaveAttribute('data-test-results', 'pass,pass,pass,pass,pass')
        expect(byTestId('demo-fingerprint-ok')).toBeInTheDocument()
        expect(byTestId('demo-folder-front-glow')).toBeInTheDocument()
        expect(part('desk-b')).toHaveAttribute('data-state', 'on')
    })
})

describe('額度情境的部件狀態照劇本', () => {
    it('R2a 問題:只有一個藍色施工者(Claude · 帳號 1),額度見底、整條線變灰;別的問題不在這一張', () => {
        open('quota', 2)
        expect(part('decision')).toBeNull()
        expect(part('dispatcher')).toBeNull()
        expect(part('reviewer')).toBeNull()
        expect(part('machine')).toBeNull()
        expect(byTestId('demo-quota-blue')).toHaveAttribute('data-quota', '0.05')
        expect(byTestId('demo-line')).toHaveAttribute('opacity', '0.35')
        expect(queryTestId('demo-lost-done')).toBeNull()
        expect(stage().querySelectorAll('[data-account-card]')).toHaveLength(0)
        expect(byTestId('demo-robot-builder').querySelector('[data-robot-sign]'))
            .toHaveAttribute('data-robot-sign', `${en['demo.dispatch_flow.node.builder']}\nClaude · Account 1`)
    })

    it('R2b 問題:那台機器同時跑好幾份測試、記憶體變紅;線上的暗著,沒有額度與通知的事', () => {
        open('quota', 3)
        expect(byTestId('demo-machine-overloaded').querySelector('[data-server-state]')).toHaveAttribute('data-server-state', 'overloaded')
        expect(byTestId('demo-memory')).toHaveAttribute('data-memory', 'red')
        expect(part('machine')).toHaveAttribute('data-state', 'on')
        expect(part('builder')).toHaveAttribute('data-state', 'dim')
        expect(queryTestId('demo-quota-blue')).toBeNull()
        expect(queryTestId('demo-lost-done')).toBeNull()
    })

    it('R2c 問題:審查者頭旁冒「做完了」→ 掉到地上、旁邊紅字「漏掉了」,派工者沒收到、線上冒 zzz、線變灰', () => {
        open('quota', 4)
        expect(byTestId('demo-said-done')).toHaveAttribute('data-said-by', 'reviewer')
        expect(byTestId('demo-lost-done')).toHaveTextContent(en['demo.dispatch_flow.prop.done'])
        expect(byTestId('demo-lost-note')).toHaveAttribute('data-note', 'lose')
        expect(byTestId('demo-lost-note')).toHaveTextContent(en['demo.dispatch_flow.prop.lost'])
        expect(byTestId('demo-zzz')).toHaveTextContent('zzz')
        expect(byTestId('demo-line')).toHaveAttribute('opacity', '0.35')
        expect(part('reviewer')).toHaveAttribute('data-state', 'on')
        expect(part('dispatcher')).toHaveAttribute('data-state', 'on')
        expect(part('machine')).toBeNull()
        expect(queryTestId('demo-quota-blue')).toBeNull()
    })

    it('R3 換帳號、換一家:牌子「Claude · 帳號 1」→「帳號 2」,綠「Gemini · 帳號 1」接手;不畫帳號卡、不畫叉叉', () => {
        open('quota', 5, 'zh-TW')
        const builder = zhTW['demo.dispatch_flow.node.builder']
        expect(byTestId('demo-sign-account-1')).toHaveAttribute('data-robot-sign', `${builder}\nClaude · 帳號 1`)
        expect(byTestId('demo-sign-account-2')).toHaveAttribute('data-robot-sign', `${builder}\nClaude · 帳號 2`)
        expect(byTestId('demo-robot-green').querySelector('[data-robot-sign]')).toHaveAttribute('data-robot-sign', `${builder}\nGemini · 帳號 1`)
        expect(byTestId('demo-quota-green')).toHaveAttribute('data-quota', '0.9')
        expect(stage().textContent).not.toMatch(/[✕✗]/)
        expect(part('standby')).toBeNull()
    })

    it.each(['wide', 'tall'])('R3 退到生產線下方的藍色機器人(%s 排法):「帳號 2」那塊牌子掛在左邊,整塊在生產線下緣之下', (orientation) => {
        if (orientation === 'wide') mockViewport('desktop')
        open('quota', 5, 'zh-TW')
        const belt = DISPATCH_FLOW_GEOMETRY[orientation].belt
        const sign = byTestId('demo-sign-account-2')
        expect(sign).toHaveAttribute('data-sign-place', 'left')
        expect(Number(sign.querySelector('rect').getAttribute('y'))).toBeGreaterThan(belt.y + belt.h)
    })

    it('R4 排隊拿名額:機器旁三格名額坐滿,第四份先進排隊區;記憶體量表轉黃', () => {
        open('quota', 6)
        expect(stage().querySelectorAll('[data-slot]')).toHaveLength(3)
        expect(within(stage()).getAllByTestId('demo-slot-job').length).toBeGreaterThanOrEqual(3)
        expect(within(stage()).getAllByTestId('demo-queue-job')).toHaveLength(1)
        expect(byTestId('demo-memory')).toHaveAttribute('data-memory', 'yellow')
        expect(part('machine')).toHaveAttribute('data-state', 'on')
    })

    it('R5 看門狗:「做完了」掉在地上,看門狗叼起來送到派工站,票往下走、主線亮', () => {
        open('quota', 7)
        expect(within(part('watchdog')).getByTestId('demo-watchdog')).toBeInTheDocument()
        expect(within(part('watchdog')).getByTestId('demo-carried-done')).toHaveTextContent(en['demo.dispatch_flow.prop.done'])
        expect(part('watchdog')).toHaveTextContent(en['demo.dispatch_flow.node.watchdog'])
        expect(byTestId('demo-mainline-glow')).toBeInTheDocument()
    })

    it.each(['wide', 'tall'])('R5 看門狗叼著的「做完了」(%s 排法)接在鼻子前面,不壓到狗頭', (orientation) => {
        if (orientation === 'wide') mockViewport('desktop')
        open('quota', 7)
        const head = byTestId('demo-watchdog').querySelectorAll('circle')[0]
        const headRight = Number(head.getAttribute('cx')) + Number(head.getAttribute('r'))
        const bubble = byTestId('demo-carried-done').querySelector('rect')
        expect(Number(bubble.getAttribute('x'))).toBeGreaterThan(headRight)
    })
})

describe('動態與輔助工具', () => {
    it.each(SCENARIOS)('開「減少動態效果」(%s):每一步都沒有流動的小點、沒有掛動畫,但每一步的最後狀態照樣顯示', (id) => {
        mockReducedMotion(true)
        renderDemo({path: `/demo/dispatch-flow?scenario=${id}`})
        const finalState = {
            M2: () => {
                expect(byTestId('demo-person-leaves')).toHaveAttribute('opacity', '0.2')
                expect(byTestId('demo-line-paused')).toBeInTheDocument()
            },
            M7: () => {
                expect(byTestId('demo-review-pass')).toBeInTheDocument()
                expect(stage().querySelectorAll('[data-testid="demo-reviewed-work"]')).toHaveLength(1)
            },
            M8: () => expect(byTestId('demo-summary-card')).toBeInTheDocument(),
            M9: () => expect(within(byTestId('demo-merge-queue')).getAllByTestId('demo-queued-ticket')
                .filter(ticket => ticket.querySelector('[data-ticket]'))).toHaveLength(2),
            P2: () => {
                expect(within(stage()).getAllByTestId('demo-row-blue')).toHaveLength(2)
                expect(byTestId('demo-puzzle-broken')).toBeInTheDocument()
            },
            P6: () => {
                expect(byTestId('demo-desk-a-light')).toHaveAttribute('opacity', '0.35')
                expect(byTestId('demo-desk-b-light')).not.toHaveAttribute('opacity')
                expect(queryTestId('demo-tests-a')).toBeNull()
                expect(byTestId('demo-tests-b')).toBeInTheDocument()
            },
            R2a: () => expect(byTestId('demo-line')).toHaveAttribute('opacity', '0.35'),
            R2c: () => {
                expect(byTestId('demo-line')).toHaveAttribute('opacity', '0.35')
                expect(queryTestId('demo-said-done')).toBeNull()
                expect(byTestId('demo-lost-done')).toBeInTheDocument()
                expect(byTestId('demo-lost-note')).toBeInTheDocument()
            },
            R3: () => {
                expect(queryTestId('demo-sign-account-1')).toBeNull()
                expect(byTestId('demo-sign-account-2')).toBeInTheDocument()
            },
            R4: () => {
                expect(within(stage()).getAllByTestId('demo-slot-job')).toHaveLength(3)
                expect(queryTestId('demo-queue-job')).toBeNull()
            },
            R5: () => expect(byTestId('demo-carried-done')).toBeInTheDocument(),
        }
        const steps = scenarioOf(id).steps
        steps.forEach((step, index) => {
            expect(stage().querySelectorAll('[data-flow-dot]')).toHaveLength(0)
            stage().querySelectorAll('[style]').forEach(el => expect(el.getAttribute('style')).not.toMatch(/animation/))
            finalState[step.id]?.()
            if (index < steps.length - 1) fireEvent.click(nextButton())
        })
    })

    it.each(SCENARIOS.flatMap(id => [['zh-TW', id], ['en', id]]))('%s(%s):每一步念出「說明 + 畫面」,示意圖的可讀名稱跟著步驟換', (locale, id) => {
        const messages = messagesOf[locale]
        renderDemo({locale, path: `/demo/dispatch-flow?scenario=${id}`})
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
        dispatchFlowScript.scenarios.forEach((scenario, scenarioIndex) => {
            if (scenarioIndex > 0) fireEvent.click(screen.getByRole('link', {name: new RegExp(en[scenario.nameId])}))
            scenario.steps.forEach((_, index) => {
                expect(container.textContent).not.toMatch(cjk)
                container.querySelectorAll('[aria-label]').forEach(el => expect(el.getAttribute('aria-label')).not.toMatch(cjk))
                container.querySelectorAll('[data-robot-sign]').forEach(el => expect(el.getAttribute('data-robot-sign')).not.toMatch(cjk))
                if (index < scenario.steps.length - 1) fireEvent.click(nextButton())
            })
        })
    })

    it('劇本與場景用到的每個字在中英兩份語系檔都有', () => {
        const sceneDir = path.resolve(__dirname, '../DispatchFlow')
        const sceneSource = fs.readdirSync(sceneDir).map(file => fs.readFileSync(path.join(sceneDir, file), 'utf8')).join('\n')
        const literal = [...sceneSource.matchAll(/"(demo\.dispatch_flow\.[\w.]+)"/g)].map(match => match[1])
        const helpers = [...sceneSource.matchAll(/\b(node|prop)\("(\w+)"\)/g)].map(match => `demo.dispatch_flow.${match[1]}.${match[2]}`)
        expect(helpers.length).toBeGreaterThan(20)
        const ids = [dispatchFlowScript.nameId, ...literal, ...helpers]
        dispatchFlowScript.scenarios.forEach(scenario => {
            ids.push(scenario.nameId)
            scenario.steps.forEach(step => {
                ids.push(step.textId, step.sceneId)
                if (step.highlightId) ids.push(step.highlightId)
            })
        })
        ids.forEach(id => {
            expect(en[id], id).toBeTruthy()
            expect(zhTW[id], id).toBeTruthy()
        })
        Object.keys(en).filter(key => key.startsWith('demo.dispatch_flow.')).forEach(id => expect(zhTW[id], id).toBeTruthy())
        Object.keys(zhTW).filter(key => key.startsWith('demo.dispatch_flow.')).forEach(id => expect(en[id], id).toBeTruthy())
    })
})

describe('兩個出口', () => {
    it.each([
        ['zh-TW', 686],
        ['en', 687],
    ])('%s:「讀完整文章」在面板裡、連到那一語系的總覽(%s),返回箭頭連到「關於我」的作品集區', (locale, postId) => {
        renderDemo({locale, path: '/demo/dispatch-flow?step=2'})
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
            .toHaveAttribute('viewBox', `0 0 ${dispatchFlowScript.stage.tall.width} ${dispatchFlowScript.stage.tall.height}`)
        unmount()
        mockViewport('desktop')
        renderDemo()
        expect(within(stage()).getByRole('img'))
            .toHaveAttribute('viewBox', `0 0 ${dispatchFlowScript.stage.wide.width} ${dispatchFlowScript.stage.wide.height}`)
    })
})
