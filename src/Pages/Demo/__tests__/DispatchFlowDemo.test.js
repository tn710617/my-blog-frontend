import React from 'react'
import {render, screen, within, fireEvent} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import {MemoryRouter, Route, Routes} from 'react-router'
import en from '../../../locales/en.json'
import zhTW from '../../../locales/zh-TW.json'
import {dispatchFlowScript} from '../scripts/dispatchFlow'
import DispatchFlowDemo from '../DispatchFlow'

// /demo/dispatch-flow,決策 35ve4;版型照決策 33ve4。粗樣品五步(35ve4-1 第 12 點)。
const messagesOf = {en, 'zh-TW': zhTW}

const renderDemo = ({locale = 'zh-TW', path = '/demo/dispatch-flow'} = {}) => render(
    <IntlProvider locale={locale} messages={messagesOf[locale]}>
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/demo/:name" element={<DispatchFlowDemo/>}/>
            </Routes>
        </MemoryRouter>
    </IntlProvider>,
)

const stage = () => screen.getByTestId('demo-stage')
const stepText = () => screen.getByTestId('demo-step-text')

describe('/demo/dispatch-flow 粗樣品', () => {
    it.each([
        ['release', ['一句需求進去,一群 AI 把它做到上線;人只在手機上做決定。', '問題送到手機,回一句或按個讚,事情就往下走。']],
        ['parallel', ['每張票一個獨立的工作區,桌與桌互相看不到。', '一張紅了立刻放鎖退回,另一張照樣進主線。']],
        ['quota', ['額度快用完,就換帳號;換不了,改由另一家 AI 接手。']],
    ])('%s 情境照劇本的說明依序演', (id, texts) => {
        renderDemo({path: `/demo/dispatch-flow?scenario=${id}`})
        texts.forEach((text, index) => {
            expect(stepText()).toHaveTextContent(text)
            if (index < texts.length - 1) fireEvent.click(screen.getByRole('button', {name: zhTW['demo.layout.next']}))
        })
    })

    it('每一步畫面上都有東西,劇本用到的字中英都有', () => {
        dispatchFlowScript.scenarios.forEach(scenario => scenario.steps.forEach(step => {
            [step.textId, step.sceneId, step.highlightId].filter(Boolean).forEach(id => {
                expect(en[id], id).toBeTruthy()
                expect(zhTW[id], id).toBeTruthy()
            })
        }))
        renderDemo()
        expect(within(stage()).getAllByTestId(/demo-robot-/).length).toBeGreaterThan(3)
    })
})
