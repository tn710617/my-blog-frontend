import {useIntl} from "react-intl";
import Part, {PartLabel} from "../FlowDemo/parts/Part";
import PhoneFrame from "../FlowDemo/parts/PhoneFrame";
import DocSheet from "../FlowDemo/parts/DocSheet";
import Queue from "../FlowDemo/parts/Queue";
import Chat, {fitLines} from "../FlowDemo/parts/Chat";
import Laptop from "../FlowDemo/parts/Laptop";
import Server from "../FlowDemo/parts/Server";
import AiRobot, {AI_COLORS, RobotSign} from "../FlowDemo/parts/AiRobot";
import PersonWithPhone from "../FlowDemo/parts/PersonWithPhone";
import UsageGauge from "../FlowDemo/parts/UsageGauge";
import Wall from "../FlowDemo/parts/Wall";
import FlowDots from "../FlowDemo/FlowDots";
import {animationStyle, useDemoMotion} from "../FlowDemo/motion";
import {
    Belt,
    Booklet,
    Bug,
    Desk,
    deskCopyCenter,
    Fingerprint,
    DoneBubble,
    MainlineStack,
    MemoryGauge,
    MergeLock,
    NoteTag,
    PauseIcon,
    PuzzlePiece,
    ReturnTag,
    TestCells,
    Slot,
    TicketCard,
    Watchdog,
} from "./dispatchFlowProps";

// 電腦寬照流向左→右(人拿手機 → 生產線四站 → 主線),手機寬同一個順序上→下(決策 35ve4-1 第 7 點、33ve4-1 第 9 點)。
export const DISPATCH_FLOW_GEOMETRY = {
    wide: {
        font: 13,
        phone: {x: 24, y: 30, w: 120, h: 228, label: [84, 280]},
        chat: {font: 11.5},
        person: {cx: 84, cy: 352, s: 84, label: [84, 420]},
        stations: {decision: 240, dispatcher: 360, builder: 480, reviewer: 640},
        robot: {cy: 236, s: 84, signFont: 13},
        standby: {cx: 560, cy: 254, s: 58},
        belt: {x: 180, y: 302, w: 560, h: 16, label: [180, 344]},
        mainline: {cx: 820, cy: 226, w: 110, h: 118, label: [820, 312]},
        draft: {x: 212, y: 64, w: 56, h: 70},
        ticket: {w: 30, h: 20},
        desks: {
            a: {x: 40, y: 100, w: 240, h: 220}, b: {x: 340, y: 100, w: 240, h: 220},
            wall: {x: 305, y: 50, w: 10, h: 270}, sign: {w: 76, h: 28, y: 52}, robotS: 80,
        },
        folders: {front: {cx: 712, cy: 246, w: 92, h: 96}, back: {cx: 824, cy: 246, w: 92, h: 96}, labelY: 312, label: [768, 336]},
        lock: {x1: 712, x2: 824, y: 150, s: 52, label: [768, 112]},
        tests: {x: 700, y: 384, w: 140, h: 18, label: [694, 398]},
        fingerprint: {cx: 866, cy: 393, r: 14},
        queue: {x: 420, y: 370, w: 160, h: 28, label: [412, 389]},
        laptop: {x: 20, y: 190, w: 110, h: 72}, leave: [-34, 18], solo: 420,
        log: {x: 192, y: 64, w: 96, h: 70},
        machine: {
            server: {cx: 72, cy: 112, w: 84, h: 76}, label: [72, 62], memory: {x: 124, y: 74, w: 14, h: 76}, memoryLabel: [131, 166],
            slots: {x: 20, y: 192, w: 130, h: 36}, queue: {x: 20, y: 262, w: 130, h: 26}, queueLabel: [85, 304],
        },
        dog: {s: 46, cy: 346, startX: 250},
        mergeQueue: {x: 766, y: 334, w: 108, h: 24},
        shared: {
            folder: {x: 40, y: 70, w: 480, h: 320}, label: [280, 60], file: {x: 230, y: 116, w: 100, h: 150},
            blue: [130, 300], green: [430, 300], s: 84, puzzle: {cx: 720, cy: 230, s: 80},
        },
        size: {width: 900, height: 440},
    },
    tall: {
        font: 9,
        phone: {x: 12, y: 6, w: 100, h: 186, label: [62, 206]},
        chat: {font: 7.2},
        person: {cx: 176, cy: 112, s: 74, label: [176, 176]},
        stations: {decision: 44, dispatcher: 126, builder: 208, reviewer: 312},
        robot: {cy: 266, s: 48, signFont: 7.5},
        standby: {cx: 262, cy: 278, s: 34},
        belt: {x: 6, y: 298, w: 348, h: 10, label: [8, 326]},
        mainline: {cx: 230, cy: 360, w: 70, h: 56, label: [272, 364]},
        draft: {x: 236, y: 24, w: 44, h: 56},
        ticket: {w: 22, h: 15},
        desks: {
            a: {x: 8, y: 40, w: 160, h: 140}, b: {x: 192, y: 40, w: 160, h: 140},
            wall: {x: 176, y: 10, w: 8, h: 170}, sign: {w: 56, h: 20, y: 8}, robotS: 44,
        },
        folders: {front: {cx: 120, cy: 300, w: 76, h: 66}, back: {cx: 240, cy: 300, w: 76, h: 66}, labelY: 346, label: [180, 364]},
        lock: {x1: 120, x2: 240, y: 232, s: 38, label: [262, 236]},
        tests: {x: 108, y: 376, w: 132, h: 14, label: [102, 387]},
        fingerprint: {cx: 260, cy: 383, r: 10},
        queue: {x: 196, y: 192, w: 150, h: 20, label: [190, 206]},
        laptop: {x: 12, y: 40, w: 110, h: 72}, leave: [120, 0], solo: 160,
        log: {x: 226, y: 22, w: 80, h: 58},
        machine: {
            server: {cx: 56, cy: 74, w: 64, h: 58}, label: [56, 34], memory: {x: 96, y: 45, w: 11, h: 58}, memoryLabel: [101, 116],
            slots: {x: 140, y: 40, w: 208, h: 40}, queue: {x: 140, y: 112, w: 208, h: 22}, queueLabel: [134, 127],
        },
        dog: {s: 28, cy: 326, startX: 60},
        mergeQueue: {x: 56, y: 350, w: 100, h: 20},
        shared: {
            folder: {x: 8, y: 24, w: 344, h: 236}, label: [180, 16], file: {x: 140, y: 40, w: 80, h: 110},
            blue: [60, 222], green: [300, 222], s: 56, puzzle: {cx: 180, cy: 330, s: 50},
        },
        size: {width: 360, height: 400},
    },
}

// 每一步哪些部件亮、哪些暗、哪些不在畫面上(決策 33ve4-1 第 1 點:亮與暗表示誰在動)。
const LINE_ALL_ON = {phone: "on", person: "on", decision: "on", dispatcher: "on", builder: "on", reviewer: "on", standby: "on", belt: "on", mainline: "on"}
const QUIET = {phone: "dim", person: "dim", decision: "dim", dispatcher: "dim", builder: "dim", reviewer: "dim", standby: "dim", mainline: "dim"}
const STATES = {
    M1: LINE_ALL_ON,
    M2: {person: "on", laptop: "on", solo: "on", belt: "on", mainline: "on"},
    M3: {...LINE_ALL_ON, ...QUIET, phone: "on", person: "on", decision: "on"},
    M5: {...LINE_ALL_ON, ...QUIET, decision: "on", dispatcher: "on"},
    M6: {...LINE_ALL_ON, ...QUIET, dispatcher: "on", builder: "on"},
    M7: {...LINE_ALL_ON, ...QUIET, builder: "on", reviewer: "on"},
    M8: {...LINE_ALL_ON, ...QUIET, phone: "on", person: "on", dispatcher: "on"},
    M9: {...LINE_ALL_ON, ...QUIET, dispatcher: "on", builder: "on", reviewer: "on", mainline: "on"},
    P2: {shared: "on"},
    P4: {desks: "on", wall: "on", folders: "on"},
    P5: {desks: "on", wall: "on", folders: "on", lock: "on", tests: "on", queue: "on"},
    R2a: {belt: "on", builder: "on", mainline: "dim"},
    R2b: {machine: "on", belt: "dim", builder: "dim", reviewer: "dim", mainline: "dim"},
    R2c: {belt: "on", dispatcher: "on", reviewer: "on", builder: "dim", mainline: "dim"},
    R4: {belt: "dim", decision: "dim", dispatcher: "dim", builder: "on", reviewer: "on", mainline: "dim", machine: "on"},
    R5: {...LINE_ALL_ON, phone: "dim", person: "dim", decision: "dim", standby: "dim", watchdog: "on"},
    P1: {...LINE_ALL_ON, phone: "dim", person: "dim", decision: "dim", dispatcher: "dim", standby: "dim"},
    R1: {...LINE_ALL_ON, phone: "dim", person: "dim", decision: "dim", dispatcher: "dim", mainline: "dim"},
    M4: {...LINE_ALL_ON, builder: "dim", reviewer: "dim", standby: "dim", mainline: "dim"},
    P3: {desks: "on", wall: "on", folders: "on"},
    P6: {desks: "on", wall: "on", folders: "on", lock: "on", tests: "on", queue: "on"},
    R3: {...LINE_ALL_ON, phone: "dim", person: "dim", decision: "dim", standby: "hidden"},
}

const OPENING = {start: 0.4, leg: 0.6}
const M4_TIMING = {ask: 0.3, like: 1.0, reply: 1.5, dot: 1.6, draftGone: 2.2, card: 2.3, parked: 3.0}
const P3_TIMING = {fly: 0.3, copies: 1.0, wall: 1.3, readonly: 1.9}
const P6_TIMING = {testsA: 0.3, every: 0.3, openAt: 1.3, backA: 1.5, backTag: 2.2, bPath: 6, closeAt: 3.2, testsB: 3.4, fingerprint: 4.5, glow: 5.5}
const R3_TIMING = {drain: 0.2, drainFor: 1.0, account2: 1.5, drain2: 1.7, swap: 2.8, swapFor: 0.8, ticket: 3.8}
const M2_TIMING = {stamp: 0.4, bug: 0.9, bugFor: 0.8, ask: 2.0, leave: 2.6, leaveFor: 0.7, pause: 3.4}
const M3_TIMING = {request: 0.2, dot: 0.6, q1: 1.2, a1: 1.8, line1: 2.1, q2: 2.6, a2: 3.2, line2: 3.5}
const M5_TIMING = {page: 0.3, struck: 0.9, print: 1.4, move: 1.9, moveFor: 0.7}
const M6_TIMING = {briefs: 0.3, move: 1.2, moveFor: 0.8}
const M7_TIMING = {toReview: 0.3, stamp: 1.0, back: 1.6, fixed: 2.2, again: 2.8, check: 3.5}
const M8_TIMING = {dot: 0.2, q1: 0.6, a1: 1.1, q2: 1.6, a2: 2.1, summary: 2.7}
const M9_TIMING = {join: 0.3, merge: 0.9, glow: 1.5, next: 2.1, nextFor: 0.7}
const P2_TIMING = {greenDot: 0.3, greenRows: 0.8, blueDot: 1.3, blueRows: 1.8, join: 2.6, joinFor: 0.6, broken: 3.3}
const P5_TIMING = {aMove: 0.3, moveFor: 0.6, lockClose: 1.0, bMove: 1.0, mainDot: 1.6, tests: 2.2, every: 0.35}
const R2A_TIMING = {drain: 0.2, drainFor: 1.0, stop: 1.3}
const R2B_TIMING = {tests: 0.3, hot: 1.0}
const R2C_TIMING = {done: 0.3, fall: 1.0, lost: 1.6, zzz: 2.2}
const R4_TIMING = {fill: [0.4, 0.8, 1.2], queue: [1.6], yellow: 2.2, free: 3.2, enter: 3.5, enterFor: 0.6}
const R5_TIMING = {done: 0.3, fall: 0.7, dogPath: 5, pick: 2.7, ticket: 4.7}

// 施工者、審查者頭上寫廠牌,配色固定(決策 36ve4-1 第 1、3 點)。
const BRAND = {blue: "Claude", orange: "Codex", green: "Gemini"}

export default function DispatchFlowScene({step, orientation}) {
    const intl = useIntl()
    const {reduced} = useDemoMotion()
    const t = (id) => intl.formatMessage({id})
    const node = (key) => t(`demo.dispatch_flow.node.${key}`)
    const prop = (key) => t(`demo.dispatch_flow.prop.${key}`)
    const appearAt = (delay) => animationStyle(reduced, "demo-appear", {duration: 0.35, delay})
    const vanishAt = (delay) => animationStyle(reduced, "demo-vanish", {duration: 0.25, delay})
    const moveFrom = ([fx, fy], [tx, ty], delay, duration = 0.6) => (reduced ? undefined : {
        "--df-dx": `${fx - tx}px`,
        "--df-dy": `${fy - ty}px`,
        animation: `df-move ${duration}s ease-in-out ${delay}s 1 both`,
    })
    const dimAt = (delay) => (reduced ? undefined : {animation: `df-dim 0.5s ease-in-out ${delay}s 1 both`})
    const undimAt = (delay) => (reduced ? undefined : {animation: `df-undim 0.5s ease-in-out ${delay}s 1 both`})
    const g = DISPATCH_FLOW_GEOMETRY[orientation]
    const id = step.id
    const s = STATES[id]
    const state = (part) => s[part] ?? "hidden"
    const opening = id === "M1" || id === "P1" || id === "R1"

    const stationX = g.stations
    const robotAt = (key) => [stationX[key], g.robot.cy]
    const onBelt = (key) => [stationX[key], g.belt.y - g.ticket.h * 0.6]
    const phoneScreen = phoneScreenOf(g.phone)
    const phoneOut = [phoneScreen.x + phoneScreen.w * 0.8, phoneScreen.y + phoneScreen.h * 0.4]
    const mainlineIn = [g.mainline.cx, g.mainline.cy]
    const belowBelt = g.belt.y + g.belt.h + g.font * 0.6
    const note = (testId, cx, text, tone, delay) => (
        <g className={"demo-anim"} style={appearAt(delay)}>
            <NoteTag testId={testId} cx={cx} y={belowBelt} font={g.font * 0.85} text={text} tone={tone} stageW={g.size.width}/>
        </g>
    )

    const quotaBox = ([cx, cy]) => ({x: cx + g.robot.s * 0.36, y: cy - g.robot.s * 0.55, w: g.robot.s * 0.16, h: g.robot.s * 0.62})
    const signOf = (key, color) => (key === "builder" || key === "reviewer" ? `${node(key)}\n${BRAND[color]}` : node(key))
    const accountSign = (color, n) => `${node("builder")}\n${intl.formatMessage({id: "demo.dispatch_flow.prop.account"}, {brand: BRAND[color], n})}`

    function station(key, color, extra, sign = signOf(key, color)) {
        return (
            <Part id={key} state={state(key)}>
                <AiRobot cx={stationX[key]} cy={g.robot.cy} s={g.robot.s} color={color} sign={sign} signFont={g.robot.signFont}
                         testId={`demo-robot-${key}`}/>
                {extra}
            </Part>
        )
    }

    const chatFont = g.chat.font
    const chatX = phoneScreen.x + phoneScreen.w * 0.05
    const chatW = phoneScreen.w * 0.9
    const chatTop = phoneScreen.y + chatFont * 1.5

    function phoneContent() {
        if (opening) {
            const w = chatW * 0.6
            return <Chat x={chatX} y={chatTop} w={chatW} fontSize={chatFont}
                         messages={[{side: "me", width: w, delay: 0.2, lines: fitLines(prop("request"), w - chatFont * 1.2, chatFont)}]}/>
        }
        if (id === "M4") {
            const askW = chatW * 0.86
            const askLines = fitLines(prop("suggest"), askW - chatFont * 1.2, chatFont)
            const askH = chatFont * 1.2 + askLines.length * chatFont * 1.3
            const replyW = chatW * 0.8
            const like = [chatX + askW - chatFont * 0.4, chatTop + askH]
            return (
                <g>
                    <Chat x={chatX} y={chatTop} w={chatW} fontSize={chatFont} gap={chatFont * 2.2} messages={[
                        {side: "them", width: askW, delay: M4_TIMING.ask, lines: askLines},
                        {side: "me", width: replyW, delay: M4_TIMING.reply, lines: fitLines(prop("go_ahead"), replyW - chatFont * 1.2, chatFont)},
                    ]}/>
                    <g data-testid={"demo-thumbs-up"} className={"demo-anim"} style={appearAt(M4_TIMING.like)}>
                        <circle cx={like[0]} cy={like[1]} r={chatFont * 1.1} fill={"#ffffff"} stroke={"#d1d5db"}/>
                        <text x={like[0]} y={like[1]} dy={"0.35em"} textAnchor={"middle"} fontSize={chatFont * 1.2}>👍</text>
                    </g>
                    {!reduced && (
                        <circle className={"demo-anim"} cx={like[0]} cy={like[1]} r={chatFont * 1.4} fill={"none"} stroke={"#2563eb"} strokeWidth={2}
                                style={animationStyle(reduced, "demo-tap", {duration: 0.5, delay: M4_TIMING.like})}/>
                    )}
                </g>
            )
        }
        if (id === "M3" || id === "M8") {
            const times = id === "M3" ? M3_TIMING : M8_TIMING
            const qW = chatW * 0.78
            const aW = chatW * 0.82
            const ask = (n, delay) => ({side: "them", width: qW, delay,
                lines: fitLines(intl.formatMessage({id: "demo.dispatch_flow.prop.question"}, {n}), qW - chatFont * 1.2, chatFont)})
            const reply = (delay) => ({side: "me", width: aW, delay, lines: fitLines(`${prop("reply")}${id === "M8" ? " ✓" : ""}`, aW - chatFont * 1.2, chatFont)})
            const gap = chatFont * 0.35
            const messages = [
                ...(id === "M3" ? [{side: "me", width: chatW * 0.5, delay: M3_TIMING.request, lines: [prop("request")]}] : []),
                ask(1, times.q1), reply(times.a1), ask(2, times.q2), reply(times.a2),
            ]
            const used = messages.reduce((sum, message) => sum + chatFont * 1.2 + message.lines.length * chatFont * 1.3 + gap, 0)
            const card = {x: chatX, y: chatTop + used, w: chatW * 0.9, h: chatFont * 3.4}
            return (
                <g>
                    <Chat x={chatX} y={chatTop} w={chatW} fontSize={chatFont} gap={gap} messages={messages}/>
                    {id === "M8" && (
                        <g data-testid={"demo-summary-card"} className={"demo-anim"} style={appearAt(M8_TIMING.summary)}>
                            <rect x={card.x} y={card.y} width={card.w} height={card.h} rx={chatFont * 0.6} fill={"#fffbeb"} stroke={"#f59e0b"}
                                  strokeWidth={1.3}/>
                            <text x={card.x + chatFont * 0.6} y={card.y + chatFont * 1.5} fontSize={chatFont} fontWeight={700} fill={"#92400e"}>
                                {prop("summary")}
                            </text>
                            {[2.1, 2.7].map(row => (
                                <rect key={row} x={card.x + chatFont * 0.6} y={card.y + chatFont * row} width={card.w * (row > 2.5 ? 0.55 : 0.8)}
                                      height={chatFont * 0.35} rx={1} fill={"#fcd34d"}/>
                            ))}
                        </g>
                    )}
                </g>
            )
        }
        return null
    }

    const ticketBox = ([cx, cy]) => ({x: cx - g.ticket.w / 2, y: cy - g.ticket.h / 2, w: g.ticket.w, h: g.ticket.h})
    const cardR = g.ticket.w * 0.4

    const openingLegs = [phoneOut, onBelt("decision"), onBelt("dispatcher"), onBelt("builder"), onBelt("reviewer"), mainlineIn]
        .reduce((legs, point, index, points) => (index === 0 ? legs : [...legs, {from: points[index - 1], to: point}]), [])
    const openingGlow = OPENING.start + openingLegs.length * OPENING.leg

    return (
        <g>
            {state("belt") !== "hidden" && (
                <Part id={"belt"} state={state("belt")}>
                    <g data-testid={"demo-line"} className={"demo-anim"} opacity={id === "R2a" || id === "R2c" ? 0.35 : undefined}
                       style={{R2a: dimAt(R2A_TIMING.stop), R2c: dimAt(R2C_TIMING.zzz)}[id]}>
                        <Belt {...g.belt}/>
                        <PartLabel x={g.belt.label[0]} y={g.belt.label[1]} text={node("line")} size={g.font}
                                   anchor={"start"}/>
                    </g>
                </Part>
            )}

            <Part id={"phone"} state={state("phone")}>
                <PhoneFrame {...g.phone}>{phoneContent}</PhoneFrame>
                <PartLabel x={g.phone.label[0]} y={g.phone.label[1]} text={node("phone")} size={g.font}/>
            </Part>

            <Part id={"laptop"} state={state("laptop")}>
                <Laptop {...g.laptop}/>
            </Part>
            <Part id={"person"} state={state("person")}>
                {id === "M2" ? (
                    <g data-testid={"demo-person-leaves"} className={"demo-anim"} opacity={0.2}
                       style={reduced ? undefined : {
                           "--df-dx": `${-g.leave[0]}px`,
                           "--df-dy": `${-g.leave[1]}px`,
                           animation: `df-leave ${M2_TIMING.leaveFor}s ease-in-out ${M2_TIMING.leave}s 1 both`,
                       }}>
                        <PersonWithPhone cx={g.person.cx + g.leave[0]} cy={g.person.cy + g.leave[1]} s={g.person.s}/>
                    </g>
                ) : (
                    <>
                        <PersonWithPhone cx={g.person.cx} cy={g.person.cy} s={g.person.s} away={id === "M4"}/>
                        <PartLabel x={g.person.label[0]} y={g.person.label[1]} text={node("you")} size={g.font}/>
                    </>
                )}
            </Part>


            {station("decision", "blue", id === "M4" && (
                <g data-testid={"demo-draft"} className={"demo-anim"} style={vanishAt(M4_TIMING.draftGone)}>
                    {!reduced && <DocSheet {...g.draft} kind={"paper"}/>}
                </g>
            ))}
            {station("dispatcher", "blue", id === "M4" && (
                <g className={"demo-anim"} style={appearAt(M4_TIMING.parked)}>
                    <TicketCard testId={"demo-ticket-parked"} {...ticketBox(onBelt("dispatcher"))}/>
                </g>
            ))}

            {id === "R3" ? quotaSwap() : (
                <>
                    {station("builder", "blue", id === "R2a" && (
                        <UsageGauge testId={"demo-quota-blue"} {...quotaBox(robotAt("builder"))} fill={0.05} from={0.8} at={R2A_TIMING.drain}
                                    duration={R2A_TIMING.drainFor}/>
                    ), id === "R2a" ? accountSign("blue", 1) : undefined)}
                    <Part id={"standby"} state={state("standby")}>
                        <AiRobot cx={g.standby.cx} cy={g.standby.cy} s={g.standby.s} color={"green"} sign={BRAND.green}
                                 signFont={Math.max(6, g.robot.signFont * g.standby.s / g.robot.s)} testId={"demo-robot-standby"}/>
                    </Part>
                </>
            )}
            {station("reviewer", "orange")}

            <Part id={"mainline"} state={state("mainline")}>
                <MainlineStack cx={g.mainline.cx} cy={g.mainline.cy} w={g.mainline.w} h={g.mainline.h}
                               glowAt={opening ? openingGlow : {R3: R3_TIMING.ticket + 1.3, R5: R5_TIMING.ticket + 1.2, M9: M9_TIMING.glow}[id]}/>
                <PartLabel x={g.mainline.label[0]} y={g.mainline.label[1]} text={node("mainline")} size={g.font}
                           anchor={orientation === "tall" ? "start" : "middle"}/>
            </Part>

            {id === "M2" && solo()}
            {["P3", "P4", "P5", "P6"].includes(id) && workspaces()}
            {id === "P2" && sharedFolder()}
            {(id === "R2b" || id === "R4") && machine()}
            {lineExtras()}

            {opening && (
                <FlowDots paths={openingLegs} shape={"card"} r={cardR} duration={OPENING.leg} stagger={OPENING.leg} delay={OPENING.start}
                          loop={false} color={"#fde68a"}/>
            )}
            {id === "M4" && (
                <>
                    <FlowDots paths={[{from: phoneOut, to: robotAt("decision")}]} duration={0.6} delay={M4_TIMING.dot} loop={false} color={"#16a34a"}/>
                    <FlowDots paths={[{from: [g.draft.x + g.draft.w / 2, g.draft.y + g.draft.h / 2], to: onBelt("dispatcher")}]} shape={"card"}
                              r={cardR} duration={0.7} delay={M4_TIMING.card} loop={false} color={"#fde68a"}/>
                </>
            )}
        </g>
    )

    function solo() {
        const sz = g.robot.s
        const cx = g.solo
        const sheet = {x: cx + sz * 0.45, y: g.belt.y - sz * 0.42, w: sz * 0.3, h: sz * 0.38}
        const bugEnd = [g.mainline.cx - g.mainline.w * 0.3, g.mainline.cy + g.mainline.h * 0.32]
        const bugStart = [sheet.x + sheet.w / 2, sheet.y + sheet.h / 2]
        return (
            <Part id={"solo"} state={state("solo")}>
                <AiRobot cx={cx} cy={g.robot.cy} s={sz} color={"gray"} testId={"demo-robot-solo"}/>
                <DocSheet {...sheet}/>
                <g className={"demo-anim"} style={appearAt(M2_TIMING.stamp)}>
                    <NoteTag testId={"demo-self-done"} cx={sheet.x + sheet.w / 2} y={sheet.y - g.font * 2.4} font={g.font} text={prop("done")} tone={"win"}
                             stageW={g.size.width}/>
                </g>
                <g className={"demo-anim"} style={moveFrom(bugStart, bugEnd, M2_TIMING.bug, M2_TIMING.bugFor)}>
                    <Bug testId={"demo-bug"} cx={bugEnd[0]} cy={bugEnd[1]} s={sz * 0.2}/>
                </g>
                <g className={"demo-anim"} style={appearAt(M2_TIMING.ask)}>
                    <NoteTag testId={"demo-robot-asks"} cx={cx - sz * 0.42} y={g.robot.cy - sz * 1.05} font={g.font * 1.3} text={"?"} tone={"plain"}/>
                </g>
                <g className={"demo-anim"} style={appearAt(M2_TIMING.pause)}>
                    <PauseIcon testId={"demo-line-paused"} cx={g.belt.x + g.belt.w * 0.18} cy={g.belt.y + g.belt.h / 2} r={g.belt.h * 1.3}/>
                </g>
            </Part>
        )
    }

    function lineExtras() {
        const sz = g.robot.s
        const tw = g.ticket.w * 1.2
        const th = g.ticket.h * 1.2
        const card = ([cx, cy], extra = {}) => ({x: cx - tw / 2, y: cy - th / 2, w: tw, h: th, ...extra})
        const beltY = g.belt.y - th / 2 - 1
        const groundY = g.belt.y + g.belt.h + g.font * 1.6
        if (id === "M3") {
            const lines = [M3_TIMING.line1, M3_TIMING.line2]
            return (
                <>
                    <g data-testid={"demo-draft"}>
                        <rect x={g.draft.x} y={g.draft.y} width={g.draft.w} height={g.draft.h} rx={3} fill={"#ffffff"} stroke={"#9ca3af"} strokeWidth={1.2}/>
                        {lines.map((delay, index) => (
                            <rect key={index} data-testid={"demo-draft-line"} className={"demo-anim"} x={g.draft.x + g.draft.w * 0.14}
                                  y={g.draft.y + g.draft.h * (0.2 + index * 0.2)} width={g.draft.w * 0.72} height={Math.max(2, g.draft.h * 0.06)} rx={1}
                                  fill={"#4f46e5"} style={appearAt(delay)}/>
                        ))}
                    </g>
                    <PartLabel x={g.draft.x + g.draft.w / 2} y={g.draft.y - g.font * 0.4} text={prop("draft")} size={g.font * 0.9}/>
                    <FlowDots paths={[{from: phoneOut, to: robotAt("decision")}]} duration={0.6} delay={M3_TIMING.dot} loop={false} color={"#16a34a"}/>
                    <FlowDots paths={[{from: robotAt("decision"), to: phoneOut}]} count={1} duration={0.5} delay={M3_TIMING.q1 - 0.5} loop={false}
                              color={"#6b7280"}/>
                    <FlowDots paths={[{from: robotAt("decision"), to: phoneOut}]} count={1} duration={0.5} delay={M3_TIMING.q2 - 0.5} loop={false}
                              color={"#6b7280"}/>
                </>
            )
        }
        if (id === "M5") {
            const from = [g.log.x + g.log.w / 2, g.log.y + g.log.h]
            const spots = [-0.6, 0.6].map(k => [stationX.dispatcher + sz * k, beltY])
            return (
                <>
                    <Booklet {...g.log} newPageAt={M5_TIMING.page} struckAt={M5_TIMING.struck}/>
                    <PartLabel x={g.log.x + g.log.w / 2} y={g.log.y - g.font * 0.4} text={prop("decision_log")} size={g.font * 0.9}/>
                    {spots.map((spot, index) => (
                        <g key={index} className={"demo-anim"} style={appearAt(M5_TIMING.print + index * 0.15)}>
                            <g className={"demo-anim"} style={moveFrom(from, spot, M5_TIMING.move + index * 0.15, M5_TIMING.moveFor)}>
                                <TicketCard testId={"demo-ticket-printed"} {...card(spot)}/>
                            </g>
                        </g>
                    ))}
                    {note("demo-to-tickets", (stationX.decision + stationX.dispatcher) / 2, prop("to_tickets"), "info", M5_TIMING.print)}
                </>
            )
        }
        if (id === "M6") {
            const from = [stationX.dispatcher + sz * 0.6, beltY]
            const to = [stationX.builder - sz * 0.72, beltY]
            const briefs = [prop("brief")]
            return (
                <>
                <g data-testid={"demo-handoff"} className={"demo-anim"} style={moveFrom(from, to, M6_TIMING.move, M6_TIMING.moveFor)}>
                    {briefs.map((text, index) => {
                        const bw = tw * 1.15
                        const bh = th * 1.1
                        const bx = to[0] - bw / 2 - tw * 0.12 * (index + 1)
                        const by = to[1] - th / 2 - bh * 0.92 * (index + 1)
                        const font = Math.min(bh * 0.45, (bw * 0.9) / ([...text].length * (/[\u3400-\u9fff]/.test(text) ? 1 : 0.58)))
                        return (
                            <g key={text} data-testid={"demo-brief"} className={"demo-anim"} style={appearAt(M6_TIMING.briefs + index * 0.25)}>
                                <TicketCard x={bx} y={by} w={bw} h={bh} tone={"#ffffff"} label={text} font={font}/>
                            </g>
                        )
                    })}
                    <TicketCard testId={"demo-ticket-handed"} {...card(to)} tags={["frontend", "mobile"]}/>
                </g>
                {note("demo-handoff-note", (stationX.dispatcher + stationX.builder) / 2, prop("handoff"), "info", M6_TIMING.move)}
                </>
            )
        }
        if (id === "M7") {
            const sw = tw * 1.05
            const sh = th * 1.5
            const at = (key, side) => [stationX[key] + side * sz * 0.62, g.belt.y - sh / 2 - 1]
            const atBuilder = at("builder", -1)
            const atReviewer = at("reviewer", 1)
            const sheet = ([cx, cy], children, testId) => (
                <g data-testid={testId}>
                    <DocSheet x={cx - sw / 2} y={cy - sh / 2} w={sw} h={sh}/>
                    {children}
                </g>
            )
            const stamp = ([cx, cy]) => (
                <text x={cx} y={cy + sh * 0.25} textAnchor={"middle"} fontSize={sh * 0.42} fontWeight={800} fill={"#dc2626"}>✕</text>
            )
            const check = ([cx, cy]) => (
                <g data-testid={"demo-review-pass"} className={"demo-anim"} style={appearAt(M7_TIMING.check)}>
                    <circle cx={cx + sw * 0.45} cy={cy - sh * 0.45} r={sh * 0.3} fill={"#16a34a"}/>
                    <text x={cx + sw * 0.45} y={cy - sh * 0.45} dy={"0.35em"} textAnchor={"middle"} fontSize={sh * 0.4} fontWeight={800}
                          fill={"#ffffff"}>✓</text>
                </g>
            )
            return (
                <>
                    <FlowDots paths={[{from: atBuilder, to: atReviewer}]} shape={"card"} r={cardR} duration={0.6} delay={M7_TIMING.toReview} loop={false}
                              color={"#ffffff"}/>
                    {!reduced && (
                        <g className={"demo-anim"} style={appearAt(M7_TIMING.toReview + 0.6)}>
                            <g className={"demo-anim"} style={vanishAt(M7_TIMING.back)}>
                                {sheet(atReviewer, <g className={"demo-anim"} style={appearAt(M7_TIMING.stamp)}>{stamp(atReviewer)}</g>)}
                            </g>
                        </g>
                    )}
                    <g className={"demo-anim"} style={appearAt(M7_TIMING.stamp)}>
                        <NoteTag testId={"demo-blocked"} cx={stationX.reviewer} y={g.belt.y + g.belt.h + g.font * 0.6} font={g.font * 0.85}
                                 text={prop("block_reason")} tone={"lose"} stageW={g.size.width}/>
                    </g>
                    <FlowDots paths={[{from: atReviewer, to: atBuilder}]} shape={"card"} r={cardR} duration={0.6} delay={M7_TIMING.back} loop={false}
                              color={"#fecaca"}/>
                    {note("demo-fixing", stationX.builder, prop("fixing"), "info", M7_TIMING.fixed)}
                    {!reduced && (
                        <g className={"demo-anim"} style={appearAt(M7_TIMING.fixed)}>
                            <g className={"demo-anim"} style={vanishAt(M7_TIMING.again)}>{sheet(atBuilder)}</g>
                        </g>
                    )}
                    <FlowDots paths={[{from: atBuilder, to: atReviewer}]} shape={"card"} r={cardR} duration={0.6} delay={M7_TIMING.again} loop={false}
                              color={"#ffffff"}/>
                    <g className={"demo-anim"} style={appearAt(M7_TIMING.again + 0.6)}>
                        {sheet(atReviewer, check(atReviewer), "demo-reviewed-work")}
                    </g>
                </>
            )
        }
        if (id === "M8") {
            return <FlowDots paths={[{from: robotAt("dispatcher"), to: phoneOut}]} count={2} duration={0.6} delay={M8_TIMING.dot} loop={false}
                             color={"#6b7280"}/>
        }
        if (id === "M9") {
            const waiting = [stationX.dispatcher - sz * 0.62, beltY]
            const next = [stationX.builder - sz * 0.62, beltY]
            const q = g.mergeQueue
            const slot = (k) => [q.x + q.w * (0.8 - k * 0.3), q.y + q.h / 2]
            return (
                <>
                    <g data-testid={"demo-merge-queue"}>
                        <Queue {...q} horizontal dots={0}/>
                        <g data-testid={"demo-queued-ticket"} className={"demo-anim"} style={vanishAt(M9_TIMING.merge)}>
                            {reduced ? null : <TicketCard {...card(slot(0))}/>}
                        </g>
                        <g data-testid={"demo-queued-ticket"} className={"demo-anim"} style={moveFrom(slot(1), slot(0), M9_TIMING.merge + 0.3, 0.4)}>
                            <TicketCard {...card(slot(0))}/>
                        </g>
                        <g data-testid={"demo-queued-ticket"} className={"demo-anim"} style={moveFrom(onBelt("reviewer"), slot(1), M9_TIMING.join, 0.5)}>
                            <TicketCard {...card(slot(1))}/>
                        </g>
                        <NoteTag testId={"demo-one-at-a-time"} cx={q.x + q.w / 2} y={q.y + q.h + g.font * 0.5} font={g.font * 0.85}
                                 text={prop("one_at_a_time")} tone={"info"} stageW={g.size.width}/>
                    </g>
                    <FlowDots paths={[{from: slot(0), to: mainlineIn}]} shape={"card"} r={cardR} duration={0.5} delay={M9_TIMING.merge}
                              loop={false} color={"#fde68a"}/>
                    <TicketCard testId={"demo-ticket-waiting"} {...card([waiting[0] - tw * 0.12, waiting[1] - th * 0.12])}/>
                    <g data-testid={"demo-ticket-next"} className={"demo-anim"} style={moveFrom(waiting, next, M9_TIMING.next, M9_TIMING.nextFor)}>
                        <TicketCard {...card(next)}/>
                    </g>
                    {note("demo-next-handoff", (stationX.dispatcher + stationX.builder) / 2, prop("next_handoff"), "info", M9_TIMING.next)}
                </>
            )
        }
        if (id === "R2c") {
            const reviewer = robotAt("reviewer")
            const side = orientation === "tall" ? -1 : 1
            const ground = [reviewer[0], groundY]
            const beside = [reviewer[0] + side * sz * 0.75, reviewer[1] - sz * 0.15]
            const bubbleFont = g.font * 0.9
            return (
                <>
                    {!reduced && (
                        <g className={"demo-anim"} style={appearAt(R2C_TIMING.done)}>
                            <g data-testid={"demo-said-done"} data-said-by={"reviewer"} className={"demo-anim"} style={vanishAt(R2C_TIMING.fall)}>
                                <line x1={beside[0] - side * sz * 0.28} y1={beside[1] + bubbleFont * 0.6} x2={reviewer[0] + side * sz * 0.3}
                                      y2={reviewer[1]} stroke={"#16a34a"} strokeWidth={1.4}/>
                            </g>
                        </g>
                    )}
                    <g className={"demo-anim"} style={appearAt(R2C_TIMING.done)}>
                        <g className={"demo-anim"} style={moveFrom(beside, ground, R2C_TIMING.fall, 0.5)}>
                            <DoneBubble testId={"demo-lost-done"} cx={ground[0]} cy={ground[1]} font={bubbleFont} text={prop("done")}/>
                        </g>
                    </g>
                    <g className={"demo-anim"} style={appearAt(R2C_TIMING.lost)}>
                        <NoteTag testId={"demo-lost-note"} cx={reviewer[0] + side * sz * 0.95}
                                 y={ground[1] - g.font * 0.85} font={g.font * 0.85} text={prop("lost")} tone={"lose"} stageW={g.size.width}/>
                    </g>
                    <g data-testid={"demo-zzz"} className={"demo-anim"} style={appearAt(R2C_TIMING.zzz)}>
                        <text x={stationX.dispatcher + sz * 0.55} y={g.robot.cy - sz * 0.45} textAnchor={"start"} fontSize={g.font * 1.5}
                              fontWeight={700} fill={"#6b7280"} fontStyle={"italic"}>zzz</text>
                    </g>
                </>
            )
        }
        if (id === "R5") {
            const d = g.dog
            const builder = robotAt("builder")
            const above = [builder[0] + sz * 0.5, builder[1] - sz * 0.75]
            const bubbleAt = [builder[0] + d.s * 0.2, d.cy - d.s * 0.05]
            const start = [d.startX, d.cy]
            const pick = [builder[0] - d.s * 0.7, d.cy]
            const end = [stationX.dispatcher + d.s * 0.2, d.cy]
            const dogStyle = reduced ? undefined : {
                "--df-ax": `${start[0] - end[0]}px`, "--df-ay": "0px",
                "--df-bx": `${pick[0] - end[0]}px`, "--df-by": "0px",
                animation: `df-three-stop ${R5_TIMING.dogPath}s ease-in-out 0s 1 both`,
            }
            const mouth = [end[0] + d.s * 0.68, d.cy - d.s * 0.2]
            return (
                <>
                    {!reduced && (
                        <g className={"demo-anim"} style={appearAt(R5_TIMING.done)}>
                            <g className={"demo-anim"} style={vanishAt(R5_TIMING.pick)}>
                                <g className={"demo-anim"} style={moveFrom(above, bubbleAt, R5_TIMING.fall, 0.5)}>
                                    <DoneBubble cx={bubbleAt[0]} cy={bubbleAt[1]} font={g.font * 0.85} text={prop("done")}/>
                                </g>
                            </g>
                        </g>
                    )}
                    <Part id={"watchdog"} state={state("watchdog")}>
                        <g className={"demo-anim"} style={dogStyle}>
                            <Watchdog cx={end[0]} cy={end[1]} s={d.s}>
                                <g className={"demo-anim"} style={appearAt(R5_TIMING.pick)}>
                                    <DoneBubble testId={"demo-carried-done"} cx={mouth[0]} cy={mouth[1]} font={g.font * 0.85} text={prop("done")} anchor={"start"}/>
                                </g>
                            </Watchdog>
                            <PartLabel x={end[0]} y={end[1] + d.s * 0.62 + g.font * 0.6} text={node("watchdog")} size={g.font * 0.85}/>
                        </g>
                    </Part>
                    <FlowDots paths={[{from: onBelt("builder"), to: onBelt("reviewer")}, {from: onBelt("reviewer"), to: mainlineIn}]} shape={"card"}
                              r={cardR} duration={0.6} stagger={0.6} delay={R5_TIMING.ticket} loop={false} color={"#fde68a"}/>
                </>
            )
        }
        return null
    }

    function sharedFolder() {
        const sh = g.shared
        const f = sh.file
        const rows = [0.18, 0.36, 0.54, 0.72]
        const fileIn = [f.x + f.w / 2, f.y + f.h / 2]
        const rowRect = (row) => ({x: f.x + f.w * 0.12, y: f.y + f.h * row - f.h * 0.03, width: f.w * 0.76, height: Math.max(3, f.h * 0.08), rx: 1})
        const signFont = g.robot.signFont * sh.s / g.robot.s
        const {cx, cy, s: ps} = sh.puzzle
        const pieceY = cy - ps / 2
        const piece = (side, broken) => (
            <PuzzlePiece side={side} broken={broken} x={side === "left" ? cx - ps : cx} y={pieceY} s={ps}
                         testId={broken ? undefined : `demo-puzzle-${side}`}/>
        )
        return (
            <Part id={"shared"} state={state("shared")}>
                <rect data-testid={"demo-shared-folder"} x={sh.folder.x} y={sh.folder.y} width={sh.folder.w} height={sh.folder.h} rx={14}
                      fill={"#fefce8"} stroke={"#ca8a04"} strokeWidth={2}/>
                <PartLabel x={sh.label[0]} y={sh.label[1]} text={prop("one_folder")} size={g.font}/>
                <rect x={f.x} y={f.y} width={f.w} height={f.h} rx={4} fill={"#ffffff"} stroke={"#6b7280"} strokeWidth={1.4}/>
                {rows.map(row => <rect key={row} {...rowRect(row)} fill={"#e5e7eb"}/>)}
                {!reduced && (
                    <g className={"demo-anim"} style={vanishAt(P2_TIMING.blueRows)}>
                        {rows.slice(0, 2).map((row, index) => (
                            <rect key={row} {...rowRect(row)} fill={AI_COLORS.green.body} className={"demo-anim"}
                                  style={appearAt(P2_TIMING.greenRows + index * 0.2)}/>
                        ))}
                    </g>
                )}
                {rows.slice(2).map((row, index) => (
                    <rect key={row} data-testid={"demo-row-blue"} {...rowRect(row)} fill={AI_COLORS.blue.body} className={"demo-anim"}
                          style={appearAt(P2_TIMING.blueRows + index * 0.2)}/>
                ))}
                <AiRobot cx={sh.blue[0]} cy={sh.blue[1]} s={sh.s} color={"blue"} sign={`${node("builder")}\n${BRAND.blue}`} signFont={signFont}/>
                <AiRobot cx={sh.green[0]} cy={sh.green[1]} s={sh.s} color={"green"} sign={`${node("builder")}\n${BRAND.green}`} signFont={signFont}/>
                <FlowDots paths={[{from: sh.green, to: fileIn}]} duration={0.5} delay={P2_TIMING.greenDot} loop={false} color={AI_COLORS.green.body}/>
                <FlowDots paths={[{from: sh.blue, to: fileIn}]} duration={0.5} delay={P2_TIMING.blueDot} loop={false} color={AI_COLORS.blue.body}/>
                <g className={"demo-anim"} style={moveFrom([-ps * 0.6, 0], [0, 0], P2_TIMING.join, P2_TIMING.joinFor)}>{piece("left", false)}</g>
                <g className={"demo-anim"} style={moveFrom([ps * 0.6, 0], [0, 0], P2_TIMING.join, P2_TIMING.joinFor)}>{piece("right", false)}</g>
                <g data-testid={"demo-puzzle-broken"} className={"demo-anim"} style={appearAt(P2_TIMING.broken)}>
                    {piece("left", true)}
                    {piece("right", true)}
                </g>
            </Part>
        )
    }

    function machine() {
        const m = g.machine
        const r2 = id === "R2b"
        const slotW = (m.slots.w - m.slots.h * 0.4) / 3
        const slotAt = (index) => ({x: m.slots.x + index * (slotW + m.slots.h * 0.2), y: m.slots.y, w: slotW, h: m.slots.h})
        const slotMid = (index) => [slotAt(index).x + slotW / 2, m.slots.y + m.slots.h / 2]
        const job = ([cx, cy], testId) => {
            const jh = m.slots.h * 0.6
            const jw = Math.min(slotW * 0.7, jh * 1.5)
            return <TicketCard testId={testId} x={cx - jw / 2} y={cy - jh / 2} w={jw} h={jh} tone={"#bfdbfe"}/>
        }
        const queueAt = (index) => [m.queue.x + m.queue.w - m.queue.h * (0.9 + index * 1.4), m.queue.y + m.queue.h / 2]
        const fromLine = (index) => onBelt(index % 2 === 0 ? "builder" : "reviewer")
        return (
            <>
                <Part id={"machine"} state={state("machine")}>
                    <Server {...m.server}/>
                    {r2 && (
                        <g data-testid={"demo-machine-overloaded"} className={"demo-anim"} style={appearAt(R2B_TIMING.hot)}>
                            <Server {...m.server} state={"overloaded"}/>
                        </g>
                    )}
                    <PartLabel x={m.label[0]} y={m.label[1]} text={node("machine")} size={g.font}/>
                    <MemoryGauge {...m.memory} level={r2 ? "red" : "yellow"}
                                 steps={[{tone: r2 ? "red" : "yellow", at: r2 ? R2B_TIMING.hot : R4_TIMING.yellow}]}/>
                    <PartLabel x={m.memoryLabel[0]} y={m.memoryLabel[1]} text={prop("memory")} size={g.font * 0.8}/>
                    {!r2 && (
                        <>
                            {[0, 1, 2].map(index => <Slot key={index} {...slotAt(index)}/>)}
                            {R4_TIMING.fill.map((delay, index) => (index === 0 && reduced ? null : (
                                <g key={index} className={"demo-anim"} style={appearAt(delay + 0.5)}>
                                    <g className={"demo-anim"} style={index === 0 ? vanishAt(R4_TIMING.free) : undefined}>
                                        {job(slotMid(index), "demo-slot-job")}
                                    </g>
                                </g>
                            )))}
                            <g className={"demo-anim"} style={appearAt(R4_TIMING.enter + R4_TIMING.enterFor)}>
                                {job(slotMid(0), "demo-slot-job")}
                            </g>
                        </>
                    )}
                </Part>
                {r2 && (
                    <FlowDots paths={[0, 1, 2].map(index => ({from: fromLine(index), to: [m.server.cx, m.server.cy]}))} shape={"card"} r={cardR}
                              duration={0.6} stagger={0.15} delay={R2B_TIMING.tests} loop={false} color={"#bfdbfe"}/>
                )}
                {!r2 && (
                    <>
                        <Part id={"queue"} state={"on"}>
                            <Queue {...m.queue} horizontal dots={0}/>
                            <PartLabel x={m.queueLabel[0]} y={m.queueLabel[1]} text={node("queue")} size={g.font * 0.9}
                                       anchor={orientation === "tall" ? "end" : "middle"}/>
                            {R4_TIMING.queue.map((delay, index) => (index === 0 && reduced ? null : (
                                <g key={index} className={"demo-anim"} style={appearAt(delay + 0.5)}>
                                    <g className={"demo-anim"} style={index === 0 ? vanishAt(R4_TIMING.enter) : undefined}>
                                        {job(queueAt(index), "demo-queue-job")}
                                    </g>
                                </g>
                            )))}
                        </Part>
                        <FlowDots paths={[...R4_TIMING.fill.map((_, index) => ({from: fromLine(index), to: slotMid(index)})),
                            ...R4_TIMING.queue.map((_, index) => ({from: fromLine(index + 1), to: queueAt(index)}))]}
                                  shape={"card"} r={cardR} duration={0.5} stagger={0.4} delay={R4_TIMING.fill[0]} loop={false} color={"#bfdbfe"}/>
                        <FlowDots paths={[{from: queueAt(0), to: slotMid(0)}]} shape={"card"} r={cardR} duration={R4_TIMING.enterFor}
                                  delay={R4_TIMING.enter} loop={false} color={"#bfdbfe"}/>
                    </>
                )}
            </>
        )
    }

    function quotaSwap() {
        const builder = robotAt("builder")
        const aside = orientation === "tall" ? [112, g.belt.y + g.robot.s * 0.9] : [stationX.builder - g.robot.s * 0.2, g.belt.y + g.robot.s * 0.82]
        const sz = g.robot.s
        const gauge = (cx, cy) => ({x: cx + sz * 0.36, y: cy - sz * 0.55, w: sz * 0.16, h: sz * 0.62})
        const moveFrom = (from, to, extra = {}) => (reduced ? undefined : {
            "--df-dx": `${from[0] - to[0]}px`,
            "--df-dy": `${from[1] - to[1]}px`,
            animation: `df-move ${R3_TIMING.swapFor}s ease-in-out ${R3_TIMING.swap}s 1 both${extra.dim ? `, df-dim ${R3_TIMING.swapFor}s ease-in-out ${R3_TIMING.swap}s 1 both` : ""}`,
        })
        const [ax, ay] = aside
        const [bx, by] = builder
        const signProps = {cx: ax, cy: ay, s: sz, color: "blue", font: g.robot.signFont}
        return (
            <>
                <Part id={"builder"} state={state("builder")}>
                    <g data-testid={"demo-builder-out"} className={"demo-anim"} opacity={0.35} style={moveFrom(builder, aside, {dim: true})}>
                        <AiRobot cx={ax} cy={ay} s={sz} color={"blue"} testId={"demo-robot-blue"}/>
                        {!reduced && (
                            <g className={"demo-anim"} style={vanishAt(R3_TIMING.account2)}>
                                <RobotSign {...signProps} text={accountSign("blue", 1)} testId={"demo-sign-account-1"}/>
                                <UsageGauge testId={"demo-quota-blue-1"} {...gauge(ax, ay)} fill={0.1} from={0.8} at={R3_TIMING.drain} duration={R3_TIMING.drainFor}/>
                            </g>
                        )}
                        {!reduced && (
                            <g className={"demo-anim"} style={appearAt(R3_TIMING.account2)}>
                                <g className={"demo-anim"} style={vanishAt(R3_TIMING.swap)}>
                                    <RobotSign {...signProps} text={accountSign("blue", 2)} testId={"demo-sign-account-2-at-station"}/>
                                </g>
                            </g>
                        )}
                        <g className={"demo-anim"} style={appearAt(R3_TIMING.swap + R3_TIMING.swapFor)}>
                            <RobotSign {...signProps} place={"left"} text={accountSign("blue", 2)} testId={"demo-sign-account-2"}/>
                        </g>
                        <g className={"demo-anim"} style={appearAt(R3_TIMING.account2)}>
                            <UsageGauge testId={"demo-quota-blue-2"} {...gauge(ax, ay)} fill={0.05} from={0.6} at={R3_TIMING.drain2} duration={R3_TIMING.drainFor}/>
                        </g>
                    </g>
                    <g data-testid={"demo-builder-in"} className={"demo-anim"} style={moveFrom(aside, builder)}>
                        <AiRobot cx={bx} cy={by} s={sz} color={"green"} sign={accountSign("green", 1)} signFont={g.robot.signFont} testId={"demo-robot-green"}/>
                        <UsageGauge testId={"demo-quota-green"} {...gauge(bx, by)} fill={0.9}/>
                    </g>
                </Part>
                <FlowDots paths={[{from: onBelt("builder"), to: onBelt("reviewer")}, {from: onBelt("reviewer"), to: mainlineIn}]} shape={"card"}
                          r={cardR} duration={0.6} stagger={0.6} delay={R3_TIMING.ticket} loop={false} color={"#fde68a"}/>
            </>
        )
    }

    function workspaces() {
        const d = g.desks
        const deskSign = (box, label) => (
            <TicketCard {...{x: box.x + box.w / 2 - d.sign.w / 2, y: d.sign.y, w: d.sign.w, h: d.sign.h}} label={label} font={g.font}/>
        )
        const deskRobot = (box, color) => (
            <AiRobot cx={box.x + d.robotS * 0.6} cy={box.y + box.h * 0.62 - d.robotS * 0.5} s={d.robotS} color={color}
                     sign={`${node("builder")}\n${BRAND[color]}`} signFont={g.robot.signFont * 0.9}/>
        )
        const f = g.folders
        const lockMid = [(g.lock.x1 + g.lock.x2) / 2, g.lock.y + g.lock.s * 0.9]
        const copyAt = id === "P3" ? P3_TIMING.copies : undefined
        const otherAt = id === "P3" ? P3_TIMING.readonly : undefined
        const queueIn = [g.queue.x + g.queue.w * 0.2, g.queue.y + g.queue.h / 2]
        const deskA = [d.a.x + d.a.w * 0.3, d.a.y + d.a.h * 0.85]
        const merged = [(f.front.cx + f.back.cx) / 2, f.front.cy]
        const big = {w: g.ticket.w * 1.5, h: g.ticket.h * 1.5}
        const movingTicket = (testId, label, [cx, cy], style, bothProjects, light) => (
            <g data-testid={testId} className={"demo-anim"} style={style}>
                <g className={"demo-anim"} opacity={light?.opacity} style={light?.style}>
                    <TicketCard x={cx - big.w / 2} y={cy - big.h / 2} w={big.w} h={big.h} label={label} font={big.h * 0.55}
                                tags={bothProjects ? ["frontend", "backend"] : []}/>
                </g>
            </g>
        )
        const p5 = id === "P5"
        const p6 = id === "P6"
        const editAt = id === "P4" ? 0.3 : undefined
        const deskB = [d.b.x + d.b.w * 0.3, d.b.y + d.b.h * 0.85]
        const queueSpot = [g.queue.x + g.queue.w * 0.75, g.queue.y + g.queue.h / 2]
        const handoff = {aDim: P6_TIMING.backA + 0.6, bLit: P6_TIMING.backTag + 0.2}
        return (
            <>
                <Part id={"desk-a"} state={state("desks")}>
                    <g data-testid={"demo-desk-a-light"} data-final-light={p6 ? "dim" : "on"} className={"demo-anim"} opacity={p6 ? 0.35 : undefined}
                       style={p6 ? dimAt(handoff.aDim) : undefined}>
                        {deskSign(d.a, prop("ticket_a"))}
                        {deskRobot(d.a, "blue")}
                        <Desk box={d.a} font={g.font} copyAt={copyAt} otherAt={otherAt} otherLabel={prop("other_project")} editAt={editAt}
                              editColor={"#93c5fd"}/>
                    </g>
                    {p6 && (
                        <g className={"demo-anim"} style={appearAt(P6_TIMING.backTag)}>
                            <ReturnTag testId={"demo-sent-back"} x={d.a.x + d.a.w * 0.6} y={d.a.y + d.a.h * 0.85} font={g.font * 0.9}
                                       text={prop("sent_back")}/>
                        </g>
                    )}
                </Part>
                <Part id={"wall"} state={state("wall")}>
                    <Wall {...d.wall} riseAt={id === "P3" ? P3_TIMING.wall : undefined}/>
                </Part>
                <Part id={"desk-b"} state={state("desks")}>
                    <g data-testid={"demo-desk-b-light"} data-final-light={p5 ? "dim" : "on"} className={"demo-anim"} opacity={p5 ? 0.35 : undefined}
                       style={p6 ? undimAt(handoff.bLit) : undefined}>
                        {deskSign(d.b, prop("ticket_b"))}
                        {deskRobot(d.b, "green")}
                        <Desk box={d.b} font={g.font} copyAt={copyAt} otherAt={otherAt} otherLabel={prop("other_project")} editAt={editAt}
                              editColor={"#86efac"}/>
                    </g>
                </Part>

                <Part id={"folders"} state={state("folders")}>
                    <MainlineStack testId={"demo-folder-front"} cx={f.front.cx} cy={f.front.cy} w={f.front.w} h={f.front.h} glowAt={p6 ? P6_TIMING.glow : undefined}/>
                    <MainlineStack testId={"demo-folder-back"} cx={f.back.cx} cy={f.back.cy} w={f.back.w} h={f.back.h} tone={"#0f766e"}
                                   glowAt={p6 ? P6_TIMING.glow : undefined}/>
                    <PartLabel x={f.front.cx} y={f.labelY} text={prop("frontend")} size={g.font}/>
                    <PartLabel x={f.back.cx} y={f.labelY} text={prop("backend")} size={g.font}/>
                    <PartLabel x={f.label[0]} y={f.label[1]} text={node("mainline")} size={g.font} weight={700}/>
                </Part>

                {p5 && (
                    <>
                        <Part id={"lock"} state={state("lock")}>
                            <MergeLock x1={g.lock.x1} x2={g.lock.x2} y={g.lock.y} s={g.lock.s} closeAt={P5_TIMING.lockClose}/>
                            <PartLabel x={g.lock.label[0]} y={g.lock.label[1]} text={node("lock")} size={g.font}
                                       anchor={orientation === "tall" ? "start" : "middle"}/>
                        </Part>
                        <Part id={"tests"} state={state("tests")}>
                            <TestCells testId={"demo-tests-a"} {...g.tests} results={["pass", "pass", "run", "run", "run"]} startAt={P5_TIMING.tests}
                                       every={P5_TIMING.every}/>
                            <PartLabel x={g.tests.label[0]} y={g.tests.label[1]} text={node("tests")} size={g.font * 0.9} anchor={"end"}/>
                        </Part>
                        <Part id={"queue"} state={state("queue")}>
                            <Queue {...g.queue} horizontal dots={0}/>
                            <PartLabel x={g.queue.label[0]} y={g.queue.label[1]} text={node("queue")} size={g.font * 0.9} anchor={"end"}/>
                        </Part>
                        <FlowDots paths={[{from: [f.front.cx, f.front.cy], to: lockMid}, {from: [f.back.cx, f.back.cy], to: lockMid}]} shape={"card"}
                                  r={cardR} duration={0.5} delay={P5_TIMING.mainDot} loop={false} color={"#ffffff"}/>
                        {movingTicket("demo-ticket-a", "A", lockMid, moveFrom(deskA, lockMid, P5_TIMING.aMove, P5_TIMING.moveFor), true)}
                        <g data-testid={"demo-ticket-a-projects"} className={"demo-anim"} style={appearAt(P5_TIMING.lockClose)}>
                            <PartLabel x={g.lock.label[0]} y={g.lock.label[1] + (orientation === "tall" ? g.font * 1.4 : -g.font * 1.4)}
                                       text={`A = ${prop("frontend")} + ${prop("backend")}`} size={g.font * 0.85} color={"#b45309"}
                                       anchor={orientation === "tall" ? "start" : "middle"}/>
                        </g>
                        {movingTicket("demo-ticket-b", "B", queueSpot, moveFrom(deskB, queueSpot, P5_TIMING.bMove, P5_TIMING.moveFor), false, {opacity: 0.35})}
                    </>
                )}
                {p6 && (
                    <>
                        <Part id={"lock"} state={state("lock")}>
                            <MergeLock x1={g.lock.x1} x2={g.lock.x2} y={g.lock.y} s={g.lock.s} openAt={P6_TIMING.openAt} closeAt={P6_TIMING.closeAt}/>
                            <PartLabel x={g.lock.label[0]} y={g.lock.label[1]} text={node("lock")} size={g.font}
                                       anchor={orientation === "tall" ? "start" : "middle"}/>
                        </Part>
                        <Part id={"tests"} state={state("tests")}>
                            {!reduced && (
                                <g className={"demo-anim"} style={vanishAt(P6_TIMING.backA)}>
                                    <TestCells testId={"demo-tests-a"} {...g.tests} results={["pass", "pass", "fail"]} startAt={P6_TIMING.testsA}
                                               every={P6_TIMING.every}/>
                                </g>
                            )}
                            <g className={"demo-anim"} style={appearAt(P6_TIMING.testsB - 0.1)}>
                                <TestCells testId={"demo-tests-b"} {...g.tests} results={["pass", "pass", "pass", "pass", "pass"]}
                                           startAt={P6_TIMING.testsB} every={0.2}/>
                            </g>
                            <PartLabel x={g.tests.label[0]} y={g.tests.label[1]} text={node("tests")} size={g.font * 0.9} anchor={"end"}/>
                            <Fingerprint {...g.fingerprint} checkAt={P6_TIMING.fingerprint}/>
                        </Part>
                        <Part id={"queue"} state={state("queue")}>
                            <Queue {...g.queue} horizontal dots={0}/>
                            <PartLabel x={g.queue.label[0]} y={g.queue.label[1]} text={node("queue")} size={g.font * 0.9} anchor={"end"}/>
                        </Part>
                        {movingTicket("demo-ticket-a", "A", deskA, reduced ? undefined : {
                            "--df-dx": `${lockMid[0] - deskA[0]}px`,
                            "--df-dy": `${lockMid[1] - deskA[1]}px`,
                            animation: `df-move 0.6s ease-in-out ${P6_TIMING.backA}s 1 both`,
                        }, false, {opacity: 0.35, style: dimAt(handoff.aDim)})}
                        {movingTicket("demo-ticket-b", "B", merged, reduced ? undefined : {
                            "--df-ax": `${queueIn[0] - merged[0]}px`,
                            "--df-ay": `${queueIn[1] - merged[1]}px`,
                            "--df-bx": `${lockMid[0] - merged[0]}px`,
                            "--df-by": `${lockMid[1] - merged[1]}px`,
                            animation: `df-three-stop ${P6_TIMING.bPath}s ease-in-out 0s 1 both`,
                        }, false, {style: undimAt(handoff.bLit)})}
                    </>
                )}
                {id === "P3" && (
                    <FlowDots paths={[{from: [f.front.cx, f.front.cy], to: deskCopyCenter(d.a)}, {from: [f.back.cx, f.back.cy], to: deskCopyCenter(d.b)}]}
                              shape={"card"} r={cardR} duration={0.7} delay={P3_TIMING.fly} loop={false} color={"#ffffff"}/>
                )}
            </>
        )
    }
}

function phoneScreenOf(box) {
    const inset = Math.max(2, box.w * 0.07)
    return {x: box.x + inset, y: box.y + inset * 1.6, w: box.w - inset * 2, h: box.h - inset * 3.2}
}
