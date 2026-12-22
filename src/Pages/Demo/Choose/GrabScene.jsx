import {useIntl} from "react-intl";
import Part, {PartLabel} from "../FlowDemo/parts/Part";
import Queue from "../FlowDemo/parts/Queue";
import Server from "../FlowDemo/parts/Server";
import Database from "../FlowDemo/parts/Database";
import PushTower from "../FlowDemo/parts/PushTower";
import Callout from "../FlowDemo/parts/Callout";
import FlowDots from "../FlowDemo/FlowDots";
import {AppIcons, Checklist, HostPhone, ParticipantPhone, RangeRuler} from "./chooseProps";

// 電腦寬照流向左→右,手機寬上→下(決策 33ve4-1 第 9 點)。
export const GRAB_GEOMETRY = {
    wide: {
        font: 15,
        host: {x: 86, y: 30, w: 80, h: 136, label: [126, 190]},
        phones: {x: 20, y: 222, w: 44, h: 72, gap: 12, perRow: 4, label: [126, 408]},
        gather: [300, 305],
        icons: [[262, 236], [272, 300], [262, 364]],
        ws: {cx: 470, cy: 82, w: 90, h: 96, label: [470, 156]},
        queue: {x: 340, y: 198, w: 260, h: 50, horizontal: true, label: [470, 272]},
        server: {cx: 470, cy: 350, w: 140, h: 80},
        servers: [{cx: 400, cy: 350, w: 120, h: 80}, {cx: 540, cy: 350, w: 120, h: 80}],
        serverLabel: [470, 414],
        checks: {x: 556, y: 330, gap: 22, size: 14},
        db: {cx: 770, cy: 250, w: 130, h: 150, label: [770, 350]},
        ruler: {x1: 710, x2: 830, y: 405, size: 13},
        bubble: {x: 20, y: 418, w: 212, h: 32},
        halfFont: 11,
        size: {width: 900, height: 460},
    },
    tall: {
        font: 12,
        host: {x: 12, y: 8, w: 44, h: 72, label: [34, 96]},
        phones: {x: 78, y: 12, w: 28, h: 48, gap: 6, perRow: 8, label: [211, 78]},
        gather: [211, 104],
        icons: [[124, 100], [196, 100], [318, 100]],
        ws: {cx: 46, cy: 160, w: 56, h: 60, label: [8, 210], anchor: "start"},
        queue: {x: 170, y: 112, w: 36, h: 88, horizontal: false, label: [216, 150], anchor: "start"},
        server: {cx: 150, cy: 255, w: 96, h: 56},
        servers: [{cx: 95, cy: 255, w: 84, h: 56}, {cx: 205, cy: 255, w: 84, h: 56}],
        serverLabel: [150, 302],
        checks: {x: 4, y: 242, gap: 15, size: 10},
        db: {cx: 305, cy: 250, w: 64, h: 60, label: [305, 302]},
        ruler: {x1: 236, x2: 350, y: 196, size: 10},
        bubble: {x: 150, y: 84, w: 200, h: 22},
        halfFont: 9.5,
        size: {width: 360, height: 310},
    },
}

const PHONE_COUNT = 8
const WINNER = 1
const LOSER = 5
const ASKER = 2

function phoneBoxes(g) {
    const {x, y, w, h, gap, perRow} = g.phones
    return Array.from({length: PHONE_COUNT}, (_, index) => ({
        x: x + (index % perRow) * (w + gap),
        y: y + Math.floor(index / perRow) * (h + gap),
        w,
        h,
    }))
}

const bottomOf = (box) => [box.x + box.w / 2, box.y + box.h]
const centerOf = (box) => [box.x + box.w / 2, box.y + box.h / 2]
const topOf = (box) => [box.cx, box.cy - box.h / 2]
const leftOf = (box) => [box.cx - box.w / 2, box.cy]
const middleOf = (box) => [box.cx, box.cy]
const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]

function queueEnds(q) {
    return q.horizontal
        ? {tail: [q.x, q.y + q.h / 2], head: [q.x + q.w, q.y + q.h / 2]}
        : {tail: [q.x + q.w / 2, q.y], head: [q.x + q.w / 2, q.y + q.h]}
}

const halves = (box) => [
    {x: box.x, y: box.y, w: box.w / 2 - 3, h: box.h},
    {x: box.x + box.w / 2 + 3, y: box.y, w: box.w / 2 - 3, h: box.h},
]

// 每一步各部件的狀態照 demo-scripts/choose.md〈劇本(畫面版)〉的「畫面上看到什麼」;排隊區在 A5 才「出現」,之前不畫(決策 33ve4-1 第 4、7 點)。
const STATES = {
    A1: {host: "on", phones: "on", ws: "dim", queue: "hidden", server: "dim", db: "dim", phoneScreen: "app"},
    A2: {host: "dim", phones: "on", ws: "dim", queue: "hidden", server: "on", db: "dim", phoneScreen: "tapping", serverState: "overloaded"},
    A3: {host: "on", phones: "on", ws: "on", queue: "hidden", server: "on", db: "dim", phoneScreen: "packet", packetDelay: 2},
    A4: {host: "dim", phones: "on", ws: "dim", queue: "hidden", server: "dim", db: "dim", phoneScreen: "tapping"},
    A5: {host: "dim", phones: "on", ws: "dim", queue: "on", server: "on", db: "dim", phoneScreen: "tapping", queueDots: 12},
    A6: {host: "dim", phones: "dim", ws: "dim", queue: "on", server: "on", db: "on", phoneScreen: "packet", queueDots: 10},
    A7: {host: "dim", phones: "on", ws: "dim", queue: "on", server: "on", db: "on", phoneScreen: "packet", queueDots: 6, race: true},
    A8: {host: "dim", phones: "on", ws: "on", queue: "on", server: "on", db: "dim", phoneScreen: "packet", queueDots: 5},
    A9: {host: "dim", phones: "on", ws: "on", queue: "on", server: "on", db: "dim", phoneScreen: "packet", queueDots: 3},
    A10: {host: "dim", phones: "on", ws: "on", queue: "on", server: "on", db: "on", phoneScreen: "packet", queueDots: 8},
}

export default function GrabScene({step, orientation}) {
    const intl = useIntl()
    const t = (id, values) => intl.formatMessage({id}, values)
    const g = GRAB_GEOMETRY[orientation]
    const s = STATES[step.id]
    const id = step.id
    const phones = phoneBoxes(g)
    const ends = queueEnds(g.queue)
    const servers = s.race ? g.servers : [g.server]
    const serverTop = topOf(g.server)
    const tower = middleOf(g.ws)
    const wrap = orientation === "tall"
    const bypassPhone = wrap ? phones[0] : phones[PHONE_COUNT - 1]
    const [leftHalf, rightHalf] = halves(g.bubble)
    const counter = {
        A6: t("demo.choose.prop.packets_left", {count: 9}),
        A7: t("demo.choose.prop.packets_left", {count: 1}),
        A10: t("demo.choose.prop.packets_left", {count: 0}),
    }[id]

    return (
        <g>
            {(id === "A8" || id === "A9") && (
                <g aria-hidden={true}>
                    {id === "A8" ? (
                        <line x1={tower[0]} y1={tower[1]} x2={centerOf(phones[WINNER])[0]} y2={centerOf(phones[WINNER])[1]}
                              stroke={"#7c3aed"} strokeWidth={1.5}/>
                    ) : (
                        <>
                            <line x1={tower[0]} y1={tower[1]} x2={lerp(tower, centerOf(phones[ASKER]), 0.4)[0]}
                                  y2={lerp(tower, centerOf(phones[ASKER]), 0.4)[1]}
                                  stroke={"#a78bfa"} strokeWidth={1.5} strokeDasharray={"5 4"}/>
                            <line x1={lerp(tower, centerOf(phones[ASKER]), 0.6)[0]} y1={lerp(tower, centerOf(phones[ASKER]), 0.6)[1]}
                                  x2={centerOf(phones[ASKER])[0]} y2={centerOf(phones[ASKER])[1]}
                                  stroke={"#a78bfa"} strokeWidth={1.5} strokeDasharray={"5 4"}/>
                        </>
                    )}
                </g>
            )}

            <Part id={"ws"} state={s.ws}>
                <PushTower {...g.ws}/>
                <PartLabel x={g.ws.label[0]} y={g.ws.label[1]} text={t("demo.choose.node.ws")} size={g.font}
                           anchor={g.ws.anchor} wrap={wrap}/>
            </Part>

            <Part id={"queue"} state={s.queue}>
                <Queue {...g.queue} dots={s.queueDots} sweepDelay={id === "A10" ? 1.3 : undefined}/>
                <PartLabel x={g.queue.label[0]} y={g.queue.label[1]} text={t("demo.choose.node.queue")} size={g.font}
                           anchor={g.queue.anchor} wrap={wrap}/>
            </Part>

            <Part id={"server"} state={s.server}>
                {id === "A5" && (
                    <line x1={bottomOf(bypassPhone)[0]} y1={bottomOf(bypassPhone)[1]}
                          x2={serverTop[0]} y2={serverTop[1]} stroke={"#d1d5db"} strokeWidth={2} strokeDasharray={"4 5"}/>
                )}
                {s.race && servers.map((box, index) => (
                    <line key={index} x1={box.cx} y1={box.cy} x2={leftOf(g.db)[0]} y2={leftOf(g.db)[1]}
                          stroke={"#a5b4fc"} strokeWidth={2}/>
                ))}
                {servers.map((box, index) => (
                    <Server key={index} {...box} state={s.serverState}
                            badge={s.race ? (index === 0 ? "win" : "lose") : undefined} badgeDelay={1.5}/>
                ))}
                <PartLabel x={g.serverLabel[0]} y={g.serverLabel[1]} text={t("demo.choose.node.server")} size={g.font}/>
                {id === "A6" && (
                    <Checklist {...g.checks} delays={[0.9, 1.2, 1.5]}
                               items={[t("demo.choose.prop.check_open"), t("demo.choose.prop.check_pool"), t("demo.choose.prop.check_not_won")]}/>
                )}
            </Part>

            <Part id={"db"} state={s.db}>
                <Database {...g.db} fontSize={g.font} counter={counter}
                          counterBefore={id === "A6" ? t("demo.choose.prop.packets_left", {count: 10}) : undefined} swapDelay={2.3}/>
                <PartLabel x={g.db.label[0]} y={g.db.label[1]} text={t("demo.choose.node.db")} size={g.font}/>
                {id === "A6" && (
                    <RangeRuler {...g.ruler} floor={t("demo.choose.prop.floor")} cap={t("demo.choose.prop.cap")} delay={2.6}/>
                )}
            </Part>

            <Part id={"host"} state={s.host}>
                <HostPhone box={g.host} orientation={orientation} startLabel={t("demo.choose.prop.start")}/>
                <PartLabel x={g.host.label[0]} y={g.host.label[1]} text={t("demo.choose.node.host")} size={g.font}/>
            </Part>

            <Part id={"phones"} state={s.phones}>
                {phones.map((box, index) => (
                    <ParticipantPhone key={index} box={box} screenKind={s.phoneScreen} packetDelay={s.packetDelay}/>
                ))}
                <PartLabel x={g.phones.label[0]} y={g.phones.label[1]} text={t("demo.choose.node.phones")} size={g.font}/>
            </Part>

            {id === "A1" && <AppIcons points={g.icons} size={orientation === "wide" ? 34 : 20}/>}

            {id === "A2" && (
                <FlowDots paths={phones.map(box => ({from: bottomOf(box), to: serverTop}))} count={2} duration={1.1} stagger={0.12}/>
            )}

            {id === "A3" && (
                <>
                    <FlowDots paths={[{from: centerOf(g.host), to: serverTop}]} duration={0.6} delay={0.1} loop={false}/>
                    <FlowDots paths={[{from: middleOf(g.server), to: tower}]} duration={0.6} delay={0.75} loop={false}/>
                    <FlowDots paths={phones.map(box => ({from: tower, to: centerOf(box)}))} duration={0.6} delay={1.4} loop={false}
                              color={"#7c3aed"}/>
                </>
            )}

            {id === "A4" && (
                <FlowDots paths={phones.map(box => ({from: bottomOf(box), to: g.gather}))} count={3} duration={0.9}/>
            )}

            {id === "A5" && (
                <>
                    <FlowDots paths={phones.map(box => ({from: bottomOf(box), to: ends.tail}))} count={1} duration={1.3} stagger={0.16}/>
                    <FlowDots paths={[{from: ends.head, to: serverTop}]} count={1} duration={1.4}/>
                </>
            )}

            {id === "A6" && (
                <>
                    <FlowDots paths={[{from: ends.head, to: serverTop}]} duration={0.6} delay={0.2} loop={false}/>
                    <FlowDots paths={[{from: middleOf(g.server), to: leftOf(g.db)}]} duration={0.5} delay={1.8} loop={false}/>
                </>
            )}

            {s.race && (
                <>
                    <FlowDots paths={servers.map(box => ({from: ends.head, to: topOf(box)}))} duration={0.6} delay={0.2} loop={false}/>
                    <FlowDots paths={servers.map(box => ({from: [box.cx, box.cy], to: leftOf(g.db)}))} duration={0.6} delay={0.85} loop={false}/>
                    <FlowDots paths={[{from: topOf(servers[1]), to: bottomOf(phones[LOSER])}]} duration={0.8} delay={1.8}
                              loop={false} color={"#dc2626"}/>
                    <Callout testId={"demo-lose-bubble"} box={g.bubble} size={g.font} tone={"lose"} delay={2.6}
                             text={t("demo.choose.prop.not_fast_enough")}/>
                </>
            )}

            {id === "A8" && (
                <>
                    <FlowDots paths={[{from: middleOf(g.server), to: tower}]} duration={0.6} delay={0.2} loop={false}/>
                    <FlowDots paths={[{from: tower, to: centerOf(phones[WINNER])}]} duration={0.6} delay={0.9} loop={false} color={"#7c3aed"}/>
                    <FlowDots paths={[{from: bottomOf(phones[WINNER]), to: ends.tail}]} count={2} duration={1.4} delay={2} color={"#9ca3af"}/>
                    <Callout testId={"demo-win-bubble"} box={leftHalf} size={g.halfFont} tone={"win"} delay={1.5}
                             text={t("demo.choose.prop.you_got_one")}/>
                    <Callout testId={"demo-lose-bubble"} box={rightHalf} size={g.halfFont} tone={"lose"} delay={1.7}
                             text={t("demo.choose.prop.not_fast_enough")}/>
                </>
            )}

            {id === "A9" && (
                <>
                    <FlowDots paths={[{from: centerOf(phones[ASKER]), to: serverTop}]} duration={0.8} delay={0.3} loop={false}/>
                    <FlowDots paths={[{from: serverTop, to: centerOf(phones[ASKER])}]} duration={0.8} delay={1.2} loop={false} color={"#16a34a"}/>
                    <Callout testId={"demo-win-bubble"} box={g.bubble} size={g.font} tone={"win"} delay={2}
                             text={t("demo.choose.prop.you_got_one")}/>
                </>
            )}

            {id === "A10" && (
                <>
                    <FlowDots paths={[{from: middleOf(g.server), to: tower}]} duration={0.5} delay={0.1} loop={false}/>
                    <FlowDots paths={phones.map(box => ({from: tower, to: centerOf(box)}))} duration={0.7} delay={0.6} loop={false}
                              color={"#7c3aed"}/>
                    <Callout testId={"demo-all-gone"} box={g.bubble} size={g.font} tone={"info"} delay={1.2}
                             text={t("demo.choose.prop.all_gone")}/>
                </>
            )}
        </g>
    )
}
