import {useIntl} from "react-intl";
import Part, {PartLabel} from "../FlowDemo/parts/Part";
import PhoneFrame from "../FlowDemo/parts/PhoneFrame";
import Laptop from "../FlowDemo/parts/Laptop";
import FormCard from "../FlowDemo/parts/FormCard";
import Database from "../FlowDemo/parts/Database";
import DocSheet from "../FlowDemo/parts/DocSheet";
import Chat, {fitLines} from "../FlowDemo/parts/Chat";
import FlowDots from "../FlowDemo/FlowDots";
import {animationStyle, useDemoMotion} from "../FlowDemo/motion";
import {
    AiMark,
    AiScan,
    approveButtonCenter,
    AttachmentCheck,
    Calendar,
    CompanyDbIcons,
    ConfirmCard,
    confirmButtonCenter,
    Decider,
    deciderButton,
    ErpWindow,
    FactCard,
    Guide,
    MiniBars,
    NoteBar,
    Person,
    PillButton,
    Platform,
    ReceiptStack,
    ReviewScreen,
    Robot,
    SpeechBubble,
    SystemScreen,
    TickingClock,
    TypingHand,
    Viewfinder,
} from "./agentAllProps";

// 電腦寬照流向左→右,手機寬同一個順序上→下(決策 33ve4-1 第 9 點)。
export const AGENT_ALL_GEOMETRY = {
    wide: {
        font: 14,
        phone: {x: 30, y: 46, w: 150, h: 290, label: [105, 366]},
        form: {font: 11, rowH: 26},
        chat: {font: 10},
        platform: {
            name: [415, 70], nameFont: 15,
            blocks: {x: 230, y: 96, size: 62, gap: 15, font: 12},
            base: {x: 218, y: 166, w: 394, h: 18},
            moduleLabelY: 206, moduleMaxChars: 10,
        },
        decider: {cx: 415, cy: 318, s: 66, label: [415, 384]},
        manager: {cx: 415, cy: 352, s: 66, label: [415, 420]},
        bubble: {x: 290, y: 236, w: 250, h: 44, font: 12, tail: [405, 304]},
        laptop: {x: 632, y: 30, w: 252, h: 168, label: [758, 232], font: 11.5},
        robot: {cx: 646, cy: 356, s: 62, label: [646, 422]},
        erp: {x: 700, y: 270, w: 184, h: 150, font: 11},
        calendar: {cx: 790, cy: 340, s: 84},
        db: {cx: 792, cy: 340, w: 120, h: 128, label: [792, 428]},
        guide: {cx: 672, cy: 236, s: 74, label: [672, 284]},
        size: {width: 900, height: 440},
    },
    tall: {
        font: 10,
        phone: {x: 6, y: 6, w: 104, h: 186, label: [58, 206]},
        form: {font: 7, rowH: 17},
        chat: {font: 6.5},
        platform: {
            name: [236, 16], nameFont: 10,
            blocks: {x: 124, y: 26, size: 40, gap: 6, font: 8},
            base: {x: 118, y: 70, w: 236, h: 10},
            moduleLabelY: 92, moduleMaxChars: 8,
        },
        decider: {cx: 50, cy: 256, s: 44, label: [52, 300]},
        manager: {cx: 52, cy: 290, s: 44, label: [52, 336]},
        bubble: {x: 6, y: 216, w: 136, h: 32, font: 7.5, tail: [52, 262]},
        laptop: {x: 148, y: 118, w: 200, h: 104, label: [248, 248], font: 7},
        robot: {cx: 128, cy: 306, s: 40, label: [128, 344]},
        erp: {x: 170, y: 262, w: 182, h: 84, font: 8},
        calendar: {cx: 262, cy: 302, s: 54},
        db: {cx: 296, cy: 290, w: 84, h: 80, label: [296, 344]},
        guide: {cx: 236, cy: 166, s: 58, label: [236, 206]},
        size: {width: 360, height: 350},
    },
}

const MODULE_KEYS = ["qa", "data", "hr", "clock", "accounting"]
// 打卡那塊刻意不掛 AI 標記(決策 34ve4-1 第 5 點;劇本〈交審時要定的三件事〉第 1 項)。
const AI_MODULES = ["qa", "data", "hr", "accounting"]

const STATES = {
    C1: {phone: "dim", platform: "on", decider: "on", laptop: "dim", robot: "dim", erp: "dim"},
    C2: {phone: "on", platform: "dim", decider: "dim", laptop: "on", erp: "on"},
    C3: {phone: "on", platform: "on", decider: "dim", laptop: "dim", robot: "dim", erp: "dim"},
    C4: {phone: "on", platform: "on", decider: "dim", laptop: "dim", robot: "dim", erp: "dim"},
    C5: {phone: "on", platform: "on", decider: "dim", laptop: "on", robot: "dim", erp: "dim"},
    C6: {phone: "dim", platform: "on", decider: "on", laptop: "on", robot: "dim", erp: "dim"},
    C7: {phone: "dim", platform: "dim", decider: "on", laptop: "on", robot: "dim", erp: "dim"},
    C8: {phone: "dim", platform: "dim", decider: "dim", laptop: "dim", robot: "on", erp: "on"},
    L1: {phone: "dim", platform: "on", decider: "on", laptop: "dim"},
    L2: {phone: "on", platform: "dim", decider: "dim", laptop: "on"},
    L3: {phone: "on", platform: "on", decider: "dim", laptop: "dim"},
    L4: {phone: "on", platform: "on", decider: "dim", laptop: "dim"},
    L5: {phone: "dim", platform: "on", decider: "dim", laptop: "on"},
    L6: {phone: "on", platform: "dim", decider: "on", laptop: "dim"},
    Q1: {phone: "dim", platform: "on", decider: "on", db: "dim"},
    Q2: {phone: "dim", platform: "dim", manager: "on", laptop: "on", calendar: "on"},
    Q3: {phone: "dim", platform: "on", decider: "dim", db: "on", guide: "on"},
    Q4: {phone: "on", platform: "on", decider: "dim", db: "on", guide: "on"},
    Q5: {phone: "on", platform: "dim", decider: "dim", db: "dim", guide: "dim"},
}

const PLATFORM = {
    C1: {focus: ["accounting"], aiOn: AI_MODULES, intro: true},
    L1: {focus: ["hr"], aiOn: AI_MODULES, intro: true},
    Q1: {focus: ["qa", "data"], aiOn: AI_MODULES, intro: true},
    C2: {focus: MODULE_KEYS, aiOn: []},
    C3: {focus: ["accounting"], aiOn: []},
    C4: {focus: ["accounting"], aiOn: ["accounting"]},
    C5: {focus: ["accounting"], aiOn: ["accounting"]},
    C6: {focus: ["accounting"], aiOn: ["accounting"]},
    C7: {focus: ["accounting"], aiOn: []},
    C8: {focus: ["accounting"], aiOn: []},
    L2: {focus: MODULE_KEYS, aiOn: []},
    L3: {focus: ["hr"], aiOn: ["hr"]},
    L4: {focus: ["hr"], aiOn: ["hr"]},
    L5: {focus: ["hr"], aiOn: ["hr"]},
    L6: {focus: ["hr"], aiOn: []},
    Q2: {focus: MODULE_KEYS, aiOn: []},
    Q3: {focus: ["qa", "data"], aiOn: []},
    Q4: {focus: ["qa", "data"], aiOn: ["qa"]},
    Q5: {focus: ["qa", "data"], aiOn: ["qa"]},
}

const LAPTOP_LABEL = {C: "demo.agent_all.node.reviewer", L: "demo.agent_all.node.manager_console", Q: "demo.agent_all.node.colleague_computer"}

const C1_INTRO = {start: 0.2, every: 0.3, marksAt: 1.8, dimAt: 2.6}
const C3_TIMING = {shutter: 0.3, fly: 0.9}
const C4_TIMING = {dot: 0.2, fields: [0.9, 1.2, 1.5, 1.8, 2.1], ask: 2.5, askFill: 3.3}
const C5_TIMING = {submit: 0.3, scan: 0.6, submitGone: 1.4, note: 1.6, anyway: 2.3, card: 2.7, sticky: 3.4}
const C6_TIMING = {apply: 0.8, decider: 1.9, approved: 2.9}
const C7_TIMING = {decider: 0.7, press: 1.6, done: 2.1}
const C8_TIMING = {login: 1.0, fields: [1.4, 1.7, 2.0], done: 2.5}
const L2_TIMING = {doc: 0.3, open: 1.0, back: 2.4, backLabel: 3.0}
const L3_TIMING = {fly: 0.5, fields: [1.4, 1.8], reason: 2.6}
const L4_TIMING = {start: 0.4, every: 0.35, buttons: 2.0, anyway: 2.6}
const L5_TIMING = {ai: 1.0}
const L6_TIMING = {press: 0.6, dot: 0.9, approved: 1.6}
const Q2_TIMING = {bubble: 0.2, dot: 0.6, report: 1.6}
const Q3_TIMING = {line: 0.3, guide: 1.0, dots: 1.4}
const Q4_TIMING = {ask: 0.2, dot: 0.6, mark: 1.3, slip: 1.6, out: 2.0, back: 2.8}
const Q5_TIMING = {reply: 0.4}

const blockCenter = (g, key) => {
    const {x, y, size, gap} = g.platform.blocks
    const index = MODULE_KEYS.indexOf(key)
    return [x + index * (size + gap) + size / 2, y + size / 2]
}

const center = (box) => [box.x + box.w / 2, box.y + box.h / 2]

function phoneScreenOf(box) {
    const inset = Math.max(2, box.w * 0.07)
    return {x: box.x + inset, y: box.y + inset * 1.6, w: box.w - inset * 2, h: box.h - inset * 3.2}
}

function laptopScreenOf(box) {
    const bezel = Math.max(4, box.w * 0.03)
    return {x: box.x + bezel, y: box.y + bezel, w: box.w - bezel * 2, h: box.h - bezel * 2}
}

export default function AgentAllScene({step, orientation}) {
    const intl = useIntl()
    const {reduced} = useDemoMotion()
    const appearAt = (delay) => animationStyle(reduced, "demo-appear", {duration: 0.35, delay})
    const vanishAt = (delay) => animationStyle(reduced, "demo-vanish", {duration: 0.2, delay})
    const t = (id) => intl.formatMessage({id})
    const g = AGENT_ALL_GEOMETRY[orientation]
    const id = step.id
    const s = STATES[id]
    const state = (part) => s[part] ?? "hidden"
    const field = (key) => t(`demo.agent_all.field.${key}`)
    const prop = (key) => t(`demo.agent_all.prop.${key}`)
    const modules = MODULE_KEYS.map(key => ({key, label: t(`demo.agent_all.module.${key}`)}))
    const phoneScreen = phoneScreenOf(g.phone)
    const laptopScreen = laptopScreenOf(g.laptop)
    const formBox = {x: phoneScreen.x + phoneScreen.w * 0.06, y: phoneScreen.y + g.form.rowH * 0.6, w: phoneScreen.w * 0.9}
    const aiMark = (_, [cx, cy]) => <AiMark cx={cx} cy={cy} r={g.form.font * 0.55}/>
    const decider = g.decider
    const platformProps = {...PLATFORM[id], intro: PLATFORM[id].intro ? C1_INTRO : undefined}
    const phoneInner = {x: phoneScreen.x + phoneScreen.w * 0.06, w: phoneScreen.w * 0.88}

    const formFields = {
        C2: [
            {key: "date", label: field("date"), state: "filled", fill: "#d1d5db"},
            {key: "amount", label: field("amount"), state: "filled", fill: "#d1d5db"},
            {key: "account", label: field("account"), state: "question"},
            {key: "category", label: field("category"), state: "question"},
        ],
        C4: [
            ...["payee", "date", "amount", "category", "purpose"].map((key, index) => ({
                key, label: field(key), state: "filled", marked: true, delay: C4_TIMING.fields[index],
            })),
            {key: "department", label: field("department"), state: "ask"},
            {key: "paid_by", label: field("paid_by"), state: "ask"},
        ],
        C5: [
            ...["payee", "date", "amount", "category", "purpose"].map(key => ({key, label: field(key), state: "filled", marked: true})),
            ...["department", "paid_by"].map(key => ({key, label: field(key), state: "filled", fill: "#d1d5db"})),
        ],
        L2: [
            {key: "leave_type", label: field("leave_type"), state: "question"},
            {key: "dates", label: field("dates"), state: "empty"},
            {key: "reason", label: field("reason"), state: "empty"},
        ],
        L3: [
            {key: "leave_type", label: field("leave_type"), state: "filled", marked: true, delay: L3_TIMING.fields[0]},
            {key: "dates", label: field("dates"), state: "filled", marked: true, delay: L3_TIMING.fields[1]},
            {key: "reason", label: field("reason"), state: "filled", fill: "#d1d5db", delay: L3_TIMING.reason},
        ],
        L6: [
            {key: "leave_type", label: field("leave_type"), state: "filled"},
            {key: "dates", label: field("dates"), state: "filled"},
            {key: "reason", label: field("reason"), state: "filled", fill: "#d1d5db"},
        ],
    }[id]

    const compact = id === "C5"
    const formRowH = compact ? g.form.rowH * 0.72 : g.form.rowH
    const formFont = compact ? g.form.font * 0.85 : g.form.font
    const formTop = id === "L3" ? phoneScreen.y + phoneScreen.w * 0.62 : formBox.y
    const formBottom = formTop + (formFields?.length ?? 0) * formRowH

    const phoneContent = () => (
        <>
            {id === "C3" && <Viewfinder screen={phoneScreen} delay={C3_TIMING.shutter}/>}
            {id === "L3" && (
                <DocSheet x={phoneScreen.x + phoneScreen.w * 0.34} y={phoneScreen.y + phoneScreen.w * 0.08} w={phoneScreen.w * 0.32}
                          h={phoneScreen.w * 0.42} kind={"paper"} testId={"demo-proof"}/>
            )}
            {formFields && (
                <FormCard {...formBox} y={formTop} fields={formFields} rowH={formRowH} fontSize={formFont} mark={aiMark} labelShare={0.5}
                          askDelay={C4_TIMING.ask} askFillDelay={C4_TIMING.askFill}/>
            )}
            {id === "L2" && leaveTypeDropdown()}
            {id === "C5" && submitReview(formBottom + formRowH * 0.4)}
            {id === "L4" && attachmentStep()}
            {id === "L6" && (
                <NoteBar testId={"demo-approved-banner"} tone={"ok"} x={phoneInner.x} y={formBottom + g.form.rowH * 0.6} w={phoneInner.w}
                         h={g.form.rowH * 1.2} delay={L6_TIMING.approved}>
                    <text x={phoneInner.x + phoneInner.w / 2} y={formBottom + g.form.rowH * 1.2} dy={"0.35em"} textAnchor={"middle"}
                          fontSize={g.form.font * 1.1} fontWeight={700} fill={"#166534"}>{prop("approved")}</text>
                </NoteBar>
            )}
            {(id === "Q4" || id === "Q5") && chatScreen()}
        </>
    )

    function leaveTypeDropdown() {
        const labelW = formBox.w * 0.42
        const x = formBox.x + labelW
        const w = formBox.w - labelW - g.form.font * 1.3
        const top = formTop + g.form.rowH * 0.85
        return (
            <g data-testid={"demo-leave-dropdown"}>
                <rect x={x} y={top} width={w} height={g.form.rowH * 2.1} rx={3} fill={"#ffffff"} stroke={"#9ca3af"}/>
                {[0, 1, 2].map(index => (
                    <text key={index} x={x + w / 2} y={top + g.form.rowH * (0.4 + index * 0.65)} dy={"0.35em"} textAnchor={"middle"}
                          fontSize={g.form.font * 1.1} fontWeight={800} fill={"#dc2626"} className={"demo-anim"}
                          style={animationStyle(reduced, "demo-ask-flash", {duration: 1, delay: index * 0.2, repeat: Infinity, easing: "ease-in-out"})}>
                        ?
                    </text>
                ))}
            </g>
        )
    }

    function submitReview(top) {
        const h = formRowH * 1.5
        const buttonFont = formFont
        const anywayLines = fitLines(prop("submit_anyway"), phoneInner.w * 0.92, buttonFont)
        const anywayH = Math.max(h, anywayLines.length * buttonFont * 1.2 + buttonFont)
        return (
            <g>
                {!reduced && (
                    <g className={"demo-anim"} style={vanishAt(C5_TIMING.submitGone)}>
                        <PillButton x={phoneInner.x} y={top} w={phoneInner.w} h={h} font={buttonFont} label={prop("submit")} tapAt={C5_TIMING.submit}/>
                    </g>
                )}
                <AiScan x={formBox.x} y={formBox.y} w={formBox.w} h={formBottom - formBox.y} delay={C5_TIMING.scan}/>
                <NoteBar testId={"demo-ai-comment"} x={phoneInner.x} y={top} w={phoneInner.w} h={h} delay={C5_TIMING.note}>
                    <text x={phoneInner.x + buttonFont * 0.8} y={top + h / 2} dy={"0.35em"} fontSize={buttonFont * 1.2} fontWeight={800} fill={"#b45309"}>!</text>
                    <rect x={phoneInner.x + buttonFont * 1.8} y={top + h * 0.4} width={phoneInner.w * 0.6} height={h * 0.2} rx={1} fill={"#fcd34d"}/>
                </NoteBar>
                <g className={"demo-anim"} style={appearAt(C5_TIMING.anyway - 0.3)}>
                    <PillButton testId={"demo-submit-anyway"} x={phoneInner.x} y={top + h + formRowH * 0.3} w={phoneInner.w} h={anywayH}
                                font={buttonFont} lines={anywayLines} tone={"outline"} tapAt={C5_TIMING.anyway}/>
                </g>
            </g>
        )
    }

    function attachmentStep() {
        const font = g.form.font
        const rowH = g.form.rowH * 0.9
        const top = phoneScreen.y + rowH * 0.5
        const rows = [
            {key: "name", result: "ok"},
            {key: "date", result: "ok"},
            {key: "doc_type", result: "doubt"},
            {key: "legible", result: "ok"},
        ].map(row => ({...row, label: t(`demo.agent_all.check.${row.key}`)}))
        const buttonsTop = top + rowH * 4.6
        const fixLines = fitLines(prop("fix_attachment"), phoneInner.w * 0.92, font)
        const anywayLines = fitLines(prop("submit_anyway"), phoneInner.w * 0.92, font)
        const heightOf = (lines) => Math.max(rowH * 1.2, lines.length * font * 1.2 + font)
        const fixH = heightOf(fixLines)
        return (
            <g>
                <AttachmentCheck x={phoneInner.x} y={top} w={phoneInner.w} rows={rows} font={font} rowH={rowH}
                                 startAt={L4_TIMING.start} every={L4_TIMING.every}/>
                <g className={"demo-anim"} style={appearAt(L4_TIMING.buttons)}>
                    <PillButton testId={"demo-fix-attachment"} x={phoneInner.x} y={buttonsTop} w={phoneInner.w} h={fixH} font={font}
                                lines={fixLines} tone={"outline"}/>
                    <PillButton testId={"demo-submit-anyway"} x={phoneInner.x} y={buttonsTop + fixH + rowH * 0.3} w={phoneInner.w}
                                h={heightOf(anywayLines)} font={font} lines={anywayLines} tapAt={L4_TIMING.anyway}/>
                </g>
            </g>
        )
    }

    function chatScreen() {
        const font = g.chat.font
        const header = font * 2.2
        const x = phoneScreen.x + phoneScreen.w * 0.05
        const w = phoneScreen.w * 0.9
        const pad = font * 0.6
        const question = {side: "me", width: w * 0.82, lines: fitLines(prop("question"), w * 0.82 - pad * 2, font)}
        const replyW = w * 0.96
        const chartH = font * 5
        const reply = {
            side: "them", width: replyW, delay: Q5_TIMING.reply, lines: fitLines(prop("answer"), replyW - pad * 2, font), extraH: chartH + font * 0.6,
            extra: (box) => <MiniBars box={{...box, h: chartH}} font={font} labels={[prop("month_1"), prop("month_2"), prop("month_3")]}/>,
        }
        return (
            <g>
                <rect x={phoneScreen.x} y={phoneScreen.y} width={phoneScreen.w} height={header} rx={phoneScreen.w * 0.08} fill={"#e5e7eb"}/>
                <text x={phoneScreen.x + phoneScreen.w / 2} y={phoneScreen.y + header / 2} dy={"0.35em"} textAnchor={"middle"} fontSize={font}
                      fontWeight={700} fill={"#374151"}>{t("demo.agent_all.node.chat")}</text>
                <Chat x={x} y={phoneScreen.y + header + font} w={w} fontSize={font}
                      messages={id === "Q4" ? [{...question, delay: Q4_TIMING.ask}] : [question, reply]}/>
            </g>
        )
    }

    const laptopContent = (screen) => {
        if (id === "C2") return <ReceiptStack screen={screen}/>
        if (id === "C5") {
            const w = Math.min(screen.w * 0.3, screen.h * 0.6)
            const x = screen.x + screen.w * 0.18
            const y = screen.y + (screen.h - w * 1.3) / 2
            const noteW = screen.w * 0.42
            return (
                <g>
                    <DocSheet testId={"demo-voucher"} x={x} y={y} w={w} h={w * 1.3} kind={"paper"}/>
                    <NoteBar testId={"demo-accounting-note"} x={x + w * 0.7} y={y + w * 0.5} w={noteW} h={g.laptop.font * 2.2} delay={C5_TIMING.sticky}>
                        <text x={x + w * 0.7 + noteW / 2} y={y + w * 0.5 + g.laptop.font * 1.1} dy={"0.35em"} textAnchor={"middle"}
                              fontSize={g.laptop.font * 0.9} fontWeight={700} fill={"#92400e"}>{prop("accounting_note")}</text>
                    </NoteBar>
                </g>
            )
        }
        if (id === "C6") {
            return (
                <ReviewScreen screen={screen} font={g.laptop.font} timing={C6_TIMING} labels={{
                    original: prop("original_entry"),
                    suggested: prop("suggested_entry"),
                    rows: [field("account"), field("category"), field("amount")],
                    apply: prop("apply"),
                    approve: prop("approve"),
                }}/>
            )
        }
        if (id === "C7") {
            return (
                <ConfirmCard screen={screen} font={g.laptop.font} timing={C7_TIMING} labels={{
                    title: prop("robot_will_enter"),
                    rows: ["date", "account", "amount"].map(key => ({key, label: field(key)})),
                    dispatch: prop("dispatch"),
                }}/>
            )
        }
        if (id === "L2") {
            const w = Math.min(screen.w * 0.3, screen.h * 0.6)
            const x = screen.x + screen.w * 0.2
            const y = screen.y + (screen.h - w * 1.3) / 2
            return (
                <g className={"demo-anim"} style={appearAt(L2_TIMING.open)}>
                    <DocSheet testId={"demo-proof"} x={x} y={y} w={w} h={w * 1.3} kind={"paper"}/>
                    <TickingClock cx={screen.x + screen.w * 0.72} cy={screen.y + screen.h / 2} r={Math.min(screen.h * 0.22, screen.w * 0.12)}/>
                </g>
            )
        }
        if (id === "L5") {
            return (
                <FactCard screen={screen} font={g.laptop.font} aiDelay={L5_TIMING.ai} labels={{
                    programHead: prop("program_checked"),
                    facts: [prop("fact_balance"), prop("fact_overlap"), prop("fact_cover")],
                    aiHead: prop("ai_summary"),
                }}/>
            )
        }
        if (id === "Q2") return <SystemScreen screen={screen} report={Q2_TIMING.report}/>
        return null
    }

    const dbTop = [g.db.cx, g.db.cy - g.db.h / 2]
    const guideAt = [g.guide.cx, g.guide.cy]
    const dataBlock = blockCenter(g, "data")
    const labelFont = g.platform.blocks.font
    const underData = [dataBlock[0], g.platform.moduleLabelY + labelFont * 1.8]
    const elbow = [dataBlock[0], Math.max(underData[1], g.guide.cy)]
    const qaBlock = blockCenter(g, "qa")

    return (
        <g>
            <Part id={"platform"} state={state("platform")}>
                <Platform g={g.platform} modules={modules} label={t("demo.agent_all.node.platform")} {...platformProps}/>
            </Part>

            {(id === "Q3" || id === "Q4" || id === "Q5") && (
                <g data-testid={"demo-db-link"} className={"demo-anim"} style={id === "Q3" ? appearAt(Q3_TIMING.line) : undefined}
                   opacity={id === "Q5" ? 0.3 : 1}>
                    <polyline points={[underData, elbow, guideAt, dbTop].map(point => point.join(",")).join(" ")} fill={"none"} stroke={"#6366f1"}
                              strokeWidth={2} strokeDasharray={"5 4"}/>
                </g>
            )}

            <Part id={"decider"} state={state("decider")}>
                <g className={["C1", "L1", "Q1", "C6", "C7"].includes(id) ? "demo-anim" : undefined}
                   style={id.endsWith("1") ? appearAt(C1_INTRO.dimAt + 0.2) : id === "C6" ? appearAt(C6_TIMING.decider - 0.3) : id === "C7" ? appearAt(C7_TIMING.decider - 0.3) : undefined}>
                    <Decider {...decider}
                             pressAt={{C6: C6_TIMING.decider + 0.3, C7: C7_TIMING.decider + 0.3, L6: L6_TIMING.press}[id]}/>
                </g>
                <PartLabel x={decider.label[0]} y={decider.label[1]} text={t("demo.agent_all.node.decider")} size={g.font} maxChars={12}/>
            </Part>

            <Part id={"manager"} state={state("manager")}>
                <Person cx={g.manager.cx} cy={g.manager.cy} s={g.manager.s}/>
                <PartLabel x={g.manager.label[0]} y={g.manager.label[1]} text={t("demo.agent_all.node.manager")} size={g.font}/>
                <SpeechBubble testId={"demo-question-bubble"} box={g.bubble} font={g.bubble.font} tailTo={g.bubble.tail} delay={Q2_TIMING.bubble}
                              lines={fitLines(prop("question"), g.bubble.w - g.bubble.font * 1.6, g.bubble.font)}/>
            </Part>

            <Part id={"phone"} state={state("phone")}>
                <PhoneFrame {...g.phone}>{phoneContent}</PhoneFrame>
                <PartLabel x={g.phone.label[0]} y={g.phone.label[1]} text={t("demo.agent_all.node.phone")} size={g.font}/>
            </Part>

            <Part id={"laptop"} state={state("laptop")}>
                <Laptop {...g.laptop}>{laptopContent}</Laptop>
                <PartLabel x={g.laptop.label[0]} y={g.laptop.label[1]} text={t(LAPTOP_LABEL[id[0]])} size={g.font}/>
            </Part>

            <Part id={"robot"} state={state("robot")}>
                <Robot cx={g.robot.cx} cy={g.robot.cy} s={g.robot.s} walkFrom={id === "C8" ? g.robot.s * 1.2 : undefined}/>
                <PartLabel x={g.robot.label[0]} y={g.robot.label[1]} text={t("demo.agent_all.node.robot")} size={g.font}/>
            </Part>

            <Part id={"erp"} state={state("erp")}>
                <ErpWindow box={g.erp} font={g.erp.font} title={t("demo.agent_all.node.erp")} loginLabel={prop("login")}
                           mode={id === "C8" ? "robot" : id === "C2" ? "manual" : "idle"} steps={C8_TIMING}/>
                {id === "C2" && <TypingHand cx={g.robot.cx} cy={g.robot.cy - g.robot.s * 0.2} s={g.robot.s * 0.9}/>}
            </Part>

            <Part id={"calendar"} state={state("calendar")}>
                <Calendar cx={g.calendar.cx} cy={g.calendar.cy} s={g.calendar.s}/>
            </Part>

            <Part id={"db"} state={state("db")}>
                <Database cx={g.db.cx} cy={g.db.cy} w={g.db.w} h={g.db.h}/>
                <CompanyDbIcons cx={g.db.cx} cy={g.db.cy + g.db.h * 0.08} s={g.db.w * 0.55}/>
                <PartLabel x={g.db.label[0]} y={g.db.label[1]} text={t("demo.agent_all.node.db")} size={g.font}/>
            </Part>

            <Part id={"guide"} state={state("guide")}>
                <Guide cx={g.guide.cx} cy={g.guide.cy} s={g.guide.s} delay={id === "Q3" ? Q3_TIMING.guide : undefined}/>
                <PartLabel x={g.guide.label[0]} y={g.guide.label[1]} text={t("demo.agent_all.node.guide")} size={g.font}/>
                {id === "Q4" && (
                    <>
                        <AiMark cx={g.guide.cx + g.guide.s * 0.42} cy={g.guide.cy - g.guide.s * 0.3} r={g.guide.s * 0.12} delay={Q4_TIMING.mark}/>
                        <g data-testid={"demo-query-slip"} className={"demo-anim"} style={appearAt(Q4_TIMING.slip)}>
                            <DocSheet x={g.guide.cx + g.guide.s * 0.3} y={g.guide.cy - g.guide.s * 0.05} w={g.guide.s * 0.32} h={g.guide.s * 0.4}
                                      kind={"paper"}/>
                        </g>
                    </>
                )}
            </Part>

            {id === "C3" && (
                <FlowDots paths={[{from: center(phoneScreen), to: blockCenter(g, "accounting")}]} shape={"card"} r={g.form.font * 0.6}
                          duration={0.8} delay={C3_TIMING.fly} loop={false} color={"#ffffff"}/>
            )}
            {id === "C4" && (
                <FlowDots paths={[{from: blockCenter(g, "accounting"), to: [phoneScreen.x + phoneScreen.w * 0.9, formBox.y + g.form.rowH]}]}
                          duration={0.6} delay={C4_TIMING.dot} loop={false} color={"#7c3aed"}/>
            )}
            {id === "C5" && (
                <FlowDots paths={[{from: blockCenter(g, "accounting"), to: center(laptopScreen)}]} shape={"card"} r={g.form.font * 0.6}
                          duration={0.7} delay={C5_TIMING.card} loop={false} color={"#fcd34d"}/>
            )}
            {id === "C6" && (
                <FlowDots paths={[{from: deciderButton(decider), to: approveButtonCenter({screen: laptopScreen, font: g.laptop.font})}]}
                          duration={0.6} delay={C6_TIMING.decider + 0.4} loop={false} color={"#16a34a"}/>
            )}
            {id === "C7" && (
                <FlowDots paths={[{from: deciderButton(decider), to: confirmButtonCenter({screen: laptopScreen, font: g.laptop.font})}]}
                          duration={0.6} delay={C7_TIMING.decider + 0.4} loop={false} color={"#16a34a"}/>
            )}
            {id === "L2" && (
                <>
                    <FlowDots paths={[{from: center(phoneScreen), to: center(laptopScreen)}]} shape={"card"} r={g.form.font * 0.6}
                              duration={0.7} delay={L2_TIMING.doc} loop={false} color={"#ffffff"}/>
                    <FlowDots paths={[{from: center(laptopScreen), to: center(phoneScreen)}]} duration={0.7} delay={L2_TIMING.back} loop={false}
                              color={"#dc2626"} r={g.form.font * 0.5}/>
                    <g data-testid={"demo-sent-back"} className={"demo-anim"} style={appearAt(L2_TIMING.backLabel)}>
                        <ReturnTag x={phoneScreen.x + phoneScreen.w / 2} y={phoneScreen.y + phoneScreen.h * 0.78} font={g.form.font * 1.1}
                                   text={prop("sent_back")}/>
                    </g>
                </>
            )}
            {id === "L3" && (
                <FlowDots paths={[{from: center(phoneScreen), to: blockCenter(g, "hr")}]} shape={"card"} r={g.form.font * 0.6}
                          duration={0.8} delay={L3_TIMING.fly} loop={false} color={"#ffffff"}/>
            )}
            {id === "L6" && (
                <FlowDots paths={[{from: deciderButton(decider), to: center(phoneScreen)}]} duration={0.7} delay={L6_TIMING.dot} loop={false}
                          color={"#16a34a"}/>
            )}
            {id === "Q2" && (
                <FlowDots paths={[{from: [g.bubble.x + g.bubble.w, g.bubble.y + g.bubble.h / 2], to: center(laptopScreen)}]} duration={0.8}
                          delay={Q2_TIMING.dot} loop={false} color={"#2563eb"}/>
            )}
            {id === "Q3" && (
                <FlowDots paths={[{from: dbTop, to: dataBlock}]} count={2} duration={1.4} delay={Q3_TIMING.dots} color={"#6366f1"}/>
            )}
            {id === "Q4" && (
                <>
                    <FlowDots paths={[{from: center(phoneScreen), to: qaBlock}]} duration={0.7} delay={Q4_TIMING.dot} loop={false} color={"#16a34a"}/>
                    <FlowDots paths={[{from: guideAt, to: dbTop}]} duration={0.7} delay={Q4_TIMING.out} loop={false} color={"#7c3aed"}/>
                    <FlowDots paths={[{from: dbTop, to: qaBlock}]} duration={0.8} delay={Q4_TIMING.back} loop={false} color={"#f59e0b"}/>
                </>
            )}
        </g>
    )
}

function ReturnTag({x, y, font, text}) {
    const w = font * (text.length * (/[\u3400-\u9fff]/.test(text) ? 1 : 0.6) + 2)
    return (
        <g>
            <rect x={x - w / 2} y={y - font} width={w} height={font * 2} rx={font} fill={"#fee2e2"} stroke={"#dc2626"} strokeWidth={1.2}/>
            <text x={x} y={y} dy={"0.35em"} textAnchor={"middle"} fontSize={font} fontWeight={700} fill={"#991b1b"}>↩ {text}</text>
        </g>
    )
}
