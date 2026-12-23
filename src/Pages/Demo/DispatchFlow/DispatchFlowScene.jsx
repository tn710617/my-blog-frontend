import {useIntl} from "react-intl";
import Part, {PartLabel} from "../FlowDemo/parts/Part";
import PhoneFrame from "../FlowDemo/parts/PhoneFrame";
import DocSheet from "../FlowDemo/parts/DocSheet";
import Queue from "../FlowDemo/parts/Queue";
import Chat, {fitLines} from "../FlowDemo/parts/Chat";
import AiRobot from "../FlowDemo/parts/AiRobot";
import FlowDots from "../FlowDemo/FlowDots";
import {animationStyle, useDemoMotion} from "../FlowDemo/motion";
import {
    AccountCard,
    Belt,
    Desk,
    deskCopyCenter,
    Fingerprint,
    MainlineStack,
    MergeLock,
    PersonWithPhone,
    QuotaGauge,
    ReturnTag,
    TestCells,
    TicketCard,
    Wall,
} from "./dispatchFlowProps";

// 電腦寬照流向左→右(人拿手機 → 生產線四站 → 主線),手機寬同一個順序上→下(決策 35ve4-1 第 7 點、33ve4-1 第 9 點)。
export const DISPATCH_FLOW_GEOMETRY = {
    wide: {
        font: 13,
        phone: {x: 24, y: 30, w: 120, h: 228, label: [84, 280]},
        chat: {font: 11.5},
        person: {cx: 84, cy: 350, s: 64, label: [84, 414]},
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
        size: {width: 900, height: 440},
    },
    tall: {
        font: 9,
        phone: {x: 12, y: 6, w: 100, h: 186, label: [62, 206]},
        chat: {font: 7.2},
        person: {cx: 176, cy: 112, s: 58, label: [176, 172]},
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
        size: {width: 360, height: 400},
    },
}

// 每一步哪些部件亮、哪些暗、哪些不在畫面上(決策 33ve4-1 第 1 點:亮與暗表示誰在動)。
const LINE_ALL_ON = {phone: "on", person: "on", decision: "on", dispatcher: "on", builder: "on", reviewer: "on", standby: "on", belt: "on", mainline: "on"}
const STATES = {
    M1: LINE_ALL_ON,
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
const P6_TIMING = {testsA: 0.3, every: 0.3, openAt: 1.3, backA: 1.6, backTag: 2.3, leaveQueue: 2.3, closeAt: 3.0, testsB: 3.1, fingerprint: 4.3, merge: 4.5, glow: 5.1}
const R3_TIMING = {drain: 0.2, drainFor: 1.2, card: 1.6, cardShown: 2.2, swap: 2.8, swapFor: 0.8, ticket: 3.8}

export default function DispatchFlowScene({step, orientation}) {
    const intl = useIntl()
    const {reduced} = useDemoMotion()
    const t = (id) => intl.formatMessage({id})
    const node = (key) => t(`demo.dispatch_flow.node.${key}`)
    const prop = (key) => t(`demo.dispatch_flow.prop.${key}`)
    const appearAt = (delay) => animationStyle(reduced, "demo-appear", {duration: 0.35, delay})
    const vanishAt = (delay) => animationStyle(reduced, "demo-vanish", {duration: 0.25, delay})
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

    function station(key, color, extra) {
        return (
            <Part id={key} state={state(key)}>
                <AiRobot cx={stationX[key]} cy={g.robot.cy} s={g.robot.s} color={color} sign={node(key)} signFont={g.robot.signFont}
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
                    <Belt {...g.belt}/>
                    <PartLabel x={g.belt.label[0]} y={g.belt.label[1]} text={node("line")} size={g.font}
                               anchor={"start"}/>
                </Part>
            )}

            <Part id={"phone"} state={state("phone")}>
                <PhoneFrame {...g.phone}>{phoneContent}</PhoneFrame>
                <PartLabel x={g.phone.label[0]} y={g.phone.label[1]} text={node("phone")} size={g.font}/>
            </Part>

            <Part id={"person"} state={state("person")}>
                <PersonWithPhone cx={g.person.cx} cy={g.person.cy} s={g.person.s} away={id === "M4"}/>
                <PartLabel x={g.person.label[0]} y={g.person.label[1]} text={node("you")} size={g.font}/>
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
                    {station("builder", "blue")}
                    <Part id={"standby"} state={state("standby")}>
                        <AiRobot cx={g.standby.cx} cy={g.standby.cy} s={g.standby.s} color={"green"} testId={"demo-robot-standby"}/>
                    </Part>
                </>
            )}
            {station("reviewer", "orange")}

            <Part id={"mainline"} state={state("mainline")}>
                <MainlineStack cx={g.mainline.cx} cy={g.mainline.cy} w={g.mainline.w} h={g.mainline.h}
                               glowAt={opening ? openingGlow : id === "R3" ? R3_TIMING.ticket + 1.3 : undefined}/>
                <PartLabel x={g.mainline.label[0]} y={g.mainline.label[1]} text={node("mainline")} size={g.font}
                           anchor={orientation === "tall" ? "start" : "middle"}/>
            </Part>

            {(id === "P3" || id === "P6") && workspaces()}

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

    function quotaSwap() {
        const builder = robotAt("builder")
        const aside = orientation === "tall" ? [112, g.belt.y + g.robot.s * 0.9] : [stationX.builder - g.robot.s * 0.2, g.belt.y + g.robot.s * 0.82]
        const sz = g.robot.s
        const gauge = (cx, cy) => ({x: cx + sz * 0.36, y: cy - sz * 0.55, w: sz * 0.16, h: sz * 0.62})
        const card = (cx, cy, shift = 0) => ({x: cx - sz * 0.88 + shift, y: cy - sz * 0.05 + shift, w: sz * 0.46, h: sz * 0.3})
        const moveFrom = (from, to, extra = {}) => (reduced ? undefined : {
            "--df-dx": `${from[0] - to[0]}px`,
            "--df-dy": `${from[1] - to[1]}px`,
            animation: `df-move ${R3_TIMING.swapFor}s ease-in-out ${R3_TIMING.swap}s 1 both${extra.dim ? `, df-dim ${R3_TIMING.swapFor}s ease-in-out ${R3_TIMING.swap}s 1 both` : ""}`,
        })
        const [ax, ay] = aside
        const [bx, by] = builder
        return (
            <>
                <Part id={"builder"} state={state("builder")}>
                    <g data-testid={"demo-builder-out"} className={"demo-anim"} opacity={0.35} style={moveFrom(builder, aside, {dim: true})}>
                        <AiRobot cx={ax} cy={ay} s={sz} color={"blue"} testId={"demo-robot-blue"}/>
                        <QuotaGauge testId={"demo-quota-blue"} {...gauge(ax, ay)} fill={0.1} from={0.8} at={R3_TIMING.drain} duration={R3_TIMING.drainFor}/>
                        <AccountCard testId={"demo-account-1"} {...card(ax, ay)} empty/>
                        <g className={"demo-anim"} style={appearAt(R3_TIMING.cardShown)}>
                            <AccountCard testId={"demo-account-2"} {...card(ax, ay, sz * 0.08)} empty/>
                        </g>
                    </g>
                    <g data-testid={"demo-builder-in"} className={"demo-anim"} style={moveFrom(aside, builder)}>
                        <AiRobot cx={bx} cy={by} s={sz} color={"green"} sign={node("builder")} signFont={g.robot.signFont} testId={"demo-robot-green"}/>
                        <QuotaGauge testId={"demo-quota-green"} {...gauge(bx, by)} fill={0.9}/>
                    </g>
                </Part>
                <FlowDots paths={[{from: [stationX.dispatcher, g.robot.cy], to: [card(bx, by).x, card(bx, by).y]}]} shape={"card"} r={sz * 0.14}
                          duration={0.6} delay={R3_TIMING.card} loop={false} color={"#f8fafc"}/>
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
            <AiRobot cx={box.x + d.robotS * 0.6} cy={box.y + box.h * 0.62 - d.robotS * 0.5} s={d.robotS} color={color}/>
        )
        const f = g.folders
        const lockMid = [(g.lock.x1 + g.lock.x2) / 2, g.lock.y + g.lock.s * 0.9]
        const copyAt = id === "P3" ? P3_TIMING.copies : undefined
        const otherAt = id === "P3" ? P3_TIMING.readonly : undefined
        const queueOut = [g.queue.x + g.queue.w * 0.85, g.queue.y + g.queue.h / 2]
        const p6 = id === "P6"
        return (
            <>
                <Part id={"desk-a"} state={state("desks")}>
                    {deskSign(d.a, prop("ticket_a"))}
                    {deskRobot(d.a, "blue")}
                    <Desk box={d.a} font={g.font} copyAt={copyAt} otherAt={otherAt} otherLabel={prop("other_project")}/>
                    {p6 && (
                        <g className={"demo-anim"} style={appearAt(P6_TIMING.backTag)}>
                            <ReturnTag testId={"demo-sent-back"} x={d.a.x + d.a.w * 0.55} y={d.a.y + d.a.h * 0.85} font={g.font * 0.9}
                                       text={prop("sent_back")}/>
                        </g>
                    )}
                </Part>
                <Part id={"wall"} state={state("wall")}>
                    <Wall {...d.wall} riseAt={id === "P3" ? P3_TIMING.wall : undefined}/>
                </Part>
                <Part id={"desk-b"} state={p6 ? "dim" : state("desks")}>
                    {deskSign(d.b, prop("ticket_b"))}
                    {deskRobot(d.b, "green")}
                    <Desk box={d.b} font={g.font} copyAt={copyAt} otherAt={otherAt} otherLabel={prop("other_project")}/>
                </Part>

                <Part id={"folders"} state={state("folders")}>
                    <MainlineStack testId={"demo-folder-front"} cx={f.front.cx} cy={f.front.cy} w={f.front.w} h={f.front.h} glowAt={p6 ? P6_TIMING.glow : undefined}/>
                    <MainlineStack testId={"demo-folder-back"} cx={f.back.cx} cy={f.back.cy} w={f.back.w} h={f.back.h} tone={"#0f766e"}
                                   glowAt={p6 ? P6_TIMING.glow : undefined}/>
                    <PartLabel x={f.front.cx} y={f.labelY} text={prop("frontend")} size={g.font}/>
                    <PartLabel x={f.back.cx} y={f.labelY} text={prop("backend")} size={g.font}/>
                    <PartLabel x={f.label[0]} y={f.label[1]} text={node("mainline")} size={g.font} weight={700}/>
                </Part>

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
                            <Queue {...g.queue} horizontal dots={1} sweepDelay={P6_TIMING.leaveQueue}/>
                            <PartLabel x={g.queue.label[0]} y={g.queue.label[1]} text={node("queue")} size={g.font * 0.9} anchor={"end"}/>
                        </Part>
                        {!reduced && (
                            <g className={"demo-anim"} style={vanishAt(P6_TIMING.openAt + 0.2)}>
                                <TicketCard {...ticketBox(lockMid)} label={"A"} font={g.ticket.h * 0.6}/>
                            </g>
                        )}
                        <FlowDots paths={[{from: lockMid, to: deskCopyCenter(d.a)}]} shape={"card"} r={cardR} duration={0.7} delay={P6_TIMING.backA}
                                  loop={false} color={"#fecaca"}/>
                        <FlowDots paths={[{from: queueOut, to: lockMid}]} shape={"card"} r={cardR} duration={0.6} delay={P6_TIMING.leaveQueue}
                                  loop={false} color={"#fde68a"}/>
                        <FlowDots paths={[{from: lockMid, to: [f.front.cx, f.front.cy]}, {from: lockMid, to: [f.back.cx, f.back.cy]}]} shape={"card"}
                                  r={cardR} duration={0.6} delay={P6_TIMING.merge} loop={false} color={"#fde68a"}/>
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
