import {useIntl} from "react-intl";
import Part, {PartLabel} from "../FlowDemo/parts/Part";
import PhoneFrame from "../FlowDemo/parts/PhoneFrame";
import Laptop from "../FlowDemo/parts/Laptop";
import FormCard from "../FlowDemo/parts/FormCard";
import FlowDots from "../FlowDemo/FlowDots";
import {animationStyle, useDemoMotion} from "../FlowDemo/motion";
import {
    AiMark,
    approveButtonCenter,
    Decider,
    deciderButton,
    ErpWindow,
    Platform,
    ReceiptStack,
    ReviewScreen,
    Robot,
    TypingHand,
} from "./agentAllProps";

// 電腦寬照流向左→右,手機寬同一個順序上→下(決策 33ve4-1 第 9 點)。
export const AGENT_ALL_GEOMETRY = {
    wide: {
        font: 14,
        phone: {x: 30, y: 46, w: 150, h: 290, label: [105, 366]},
        form: {font: 11, rowH: 26},
        platform: {
            name: [415, 70], nameFont: 15,
            blocks: {x: 230, y: 96, size: 62, gap: 15, font: 12},
            base: {x: 218, y: 166, w: 394, h: 18},
            moduleLabelY: 206, moduleMaxChars: 10,
        },
        decider: {cx: 415, cy: 318, s: 66, label: [415, 384]},
        laptop: {x: 632, y: 30, w: 252, h: 168, label: [758, 232], font: 11.5},
        robot: {cx: 646, cy: 356, s: 62, label: [646, 422]},
        erp: {x: 700, y: 270, w: 184, h: 150, font: 11},
        size: {width: 900, height: 440},
    },
    tall: {
        font: 10,
        phone: {x: 6, y: 6, w: 104, h: 186, label: [58, 206]},
        form: {font: 7, rowH: 17},
        platform: {
            name: [236, 16], nameFont: 10,
            blocks: {x: 124, y: 26, size: 40, gap: 6, font: 8},
            base: {x: 118, y: 70, w: 236, h: 10},
            moduleLabelY: 92, moduleMaxChars: 8,
        },
        decider: {cx: 50, cy: 256, s: 44, label: [52, 300]},
        laptop: {x: 148, y: 118, w: 200, h: 104, label: [248, 248], font: 7},
        robot: {cx: 128, cy: 306, s: 40, label: [128, 344]},
        erp: {x: 170, y: 262, w: 182, h: 84, font: 8},
        size: {width: 360, height: 350},
    },
}

const MODULE_KEYS = ["qa", "data", "hr", "clock", "accounting"]
// 打卡那塊刻意不掛 AI 標記(決策 34ve4-1 第 5 點;劇本〈交審時要定的三件事〉第 1 項)。
const AI_MODULES = ["qa", "data", "hr", "accounting"]

const STATES = {
    C1: {phone: "dim", platform: "on", decider: "on", laptop: "dim", robot: "dim", erp: "dim"},
    C2: {phone: "on", platform: "dim", decider: "dim", laptop: "on", robot: "hidden", erp: "on"},
    C4: {phone: "on", platform: "on", decider: "dim", laptop: "dim", robot: "dim", erp: "dim"},
    C6: {phone: "dim", platform: "on", decider: "on", laptop: "on", robot: "dim", erp: "dim"},
    C8: {phone: "dim", platform: "dim", decider: "dim", laptop: "dim", robot: "on", erp: "on"},
}

const C1_INTRO = {start: 0.2, every: 0.3, marksAt: 1.8, dimAt: 2.6}
const C4_TIMING = {dot: 0.2, fields: [0.9, 1.2, 1.5, 1.8, 2.1], ask: 2.5, askFill: 3.3}
const C6_TIMING = {apply: 0.8, decider: 1.9, approved: 2.9}
const C8_TIMING = {login: 1.0, fields: [1.4, 1.7, 2.0], done: 2.5}

const blockCenter = (g, key) => {
    const {x, y, size, gap} = g.platform.blocks
    const index = MODULE_KEYS.indexOf(key)
    return [x + index * (size + gap) + size / 2, y + size / 2]
}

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
    const t = (id, values) => intl.formatMessage({id}, values)
    const g = AGENT_ALL_GEOMETRY[orientation]
    const s = STATES[step.id]
    const id = step.id
    const field = (key) => t(`demo.agent_all.field.${key}`)
    const modules = MODULE_KEYS.map(key => ({key, label: t(`demo.agent_all.module.${key}`)}))
    const phoneScreen = phoneScreenOf(g.phone)
    const laptopScreen = laptopScreenOf(g.laptop)
    const formBox = {x: phoneScreen.x + phoneScreen.w * 0.06, y: phoneScreen.y + g.form.rowH * 0.6, w: phoneScreen.w * 0.9}
    const aiMark = (_, [cx, cy]) => <AiMark cx={cx} cy={cy} r={g.form.font * 0.55}/>
    const decider = g.decider

    const platformProps = {
        C1: {focus: ["accounting"], aiOn: AI_MODULES, intro: C1_INTRO},
        C2: {focus: MODULE_KEYS, aiOn: []},
        C4: {focus: ["accounting"], aiOn: ["accounting"]},
        C6: {focus: ["accounting"], aiOn: ["accounting"]},
        C8: {focus: ["accounting"], aiOn: []},
    }[id]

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
    }[id]

    return (
        <g>
            <Part id={"platform"} state={s.platform}>
                <Platform g={g.platform} modules={modules} label={t("demo.agent_all.node.platform")} {...platformProps}/>
            </Part>

            <Part id={"decider"} state={s.decider}>
                <g className={id === "C1" || id === "C6" ? "demo-anim" : undefined}
                   style={id === "C1" ? appearAt(C1_INTRO.dimAt + 0.2) : id === "C6" ? appearAt(C6_TIMING.decider - 0.3) : undefined}>
                    <Decider {...decider} pressAt={id === "C6" ? C6_TIMING.decider + 0.3 : undefined}/>
                </g>
                <PartLabel x={decider.label[0]} y={decider.label[1]} text={t("demo.agent_all.node.decider")} size={g.font} maxChars={12}/>
            </Part>

            <Part id={"phone"} state={s.phone}>
                <PhoneFrame {...g.phone}>
                    {() => formFields && (
                        <FormCard {...formBox} fields={formFields} rowH={g.form.rowH} fontSize={g.form.font} mark={aiMark}
                                  askDelay={C4_TIMING.ask} askFillDelay={C4_TIMING.askFill}/>
                    )}
                </PhoneFrame>
                <PartLabel x={g.phone.label[0]} y={g.phone.label[1]} text={t("demo.agent_all.node.phone")} size={g.font}/>
            </Part>

            <Part id={"laptop"} state={s.laptop}>
                <Laptop {...g.laptop}>
                    {(screen) => {
                        if (id === "C2") return <ReceiptStack screen={screen}/>
                        if (id === "C6") {
                            return (
                                <ReviewScreen screen={screen} font={g.laptop.font} timing={C6_TIMING} labels={{
                                    original: t("demo.agent_all.prop.original_entry"),
                                    suggested: t("demo.agent_all.prop.suggested_entry"),
                                    rows: [field("account"), field("category"), field("amount")],
                                    apply: t("demo.agent_all.prop.apply"),
                                    approve: t("demo.agent_all.prop.approve"),
                                }}/>
                            )
                        }
                        return null
                    }}
                </Laptop>
                <PartLabel x={g.laptop.label[0]} y={g.laptop.label[1]} text={t("demo.agent_all.node.reviewer")} size={g.font}/>
            </Part>

            <Part id={"robot"} state={s.robot}>
                <Robot cx={g.robot.cx} cy={g.robot.cy} s={g.robot.s} walkFrom={id === "C8" ? g.robot.s * 1.2 : undefined}/>
                <PartLabel x={g.robot.label[0]} y={g.robot.label[1]} text={t("demo.agent_all.node.robot")} size={g.font}/>
            </Part>

            <Part id={"erp"} state={s.erp}>
                <ErpWindow box={g.erp} font={g.erp.font} title={t("demo.agent_all.node.erp")} loginLabel={t("demo.agent_all.prop.login")}
                           mode={id === "C8" ? "robot" : id === "C2" ? "manual" : "idle"} steps={C8_TIMING}/>
                {id === "C2" && <TypingHand cx={g.robot.cx} cy={g.robot.cy - g.robot.s * 0.2} s={g.robot.s * 0.9}/>}
            </Part>

            {id === "C4" && (
                <FlowDots paths={[{from: blockCenter(g, "accounting"), to: [phoneScreen.x + phoneScreen.w * 0.9, formBox.y + g.form.rowH]}]}
                          duration={0.6} delay={C4_TIMING.dot} loop={false} color={"#7c3aed"}/>
            )}

            {id === "C6" && (
                <FlowDots paths={[{from: deciderButton(decider), to: approveButtonCenter({screen: laptopScreen, font: g.laptop.font})}]}
                          duration={0.6} delay={C6_TIMING.decider + 0.4} loop={false} color={"#16a34a"}/>
            )}

        </g>
    )
}
