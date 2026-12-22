import {useIntl} from "react-intl";
import Part, {PartLabel} from "../FlowDemo/parts/Part";
import PhoneFrame from "../FlowDemo/parts/PhoneFrame";
import Queue from "../FlowDemo/parts/Queue";
import Server from "../FlowDemo/parts/Server";
import Database from "../FlowDemo/parts/Database";
import PushTower from "../FlowDemo/parts/PushTower";
import FlowDots from "../FlowDemo/FlowDots";
import {animationStyle, useDemoMotion} from "../FlowDemo/motion";

// Choose 專屬的場景:主持人手機、參加者手機群與它們的畫面內容(決策 33ve4-1 第 3、5 點)。
// 電腦寬照流向左→右,手機寬上→下(決策 33ve4-1 第 9 點)。
const GEOMETRY = {
    wide: {
        font: 15,
        host: {x: 86, y: 30, w: 80, h: 136, label: [126, 190]},
        phones: {x: 20, y: 222, w: 44, h: 72, gap: 12, perRow: 4, label: [126, 408]},
        icons: [[262, 236], [272, 300], [262, 364]],
        ws: {cx: 470, cy: 82, w: 90, h: 96, label: [470, 156]},
        queue: {x: 340, y: 198, w: 260, h: 50, horizontal: true, label: [470, 272]},
        server: {cx: 470, cy: 350, w: 140, h: 80},
        servers: [{cx: 400, cy: 350, w: 120, h: 80}, {cx: 540, cy: 350, w: 120, h: 80}],
        serverLabel: [470, 414],
        db: {cx: 770, cy: 250, w: 130, h: 150, label: [770, 350]},
        bubble: {x: 20, y: 418, w: 212, h: 32},
        size: {width: 900, height: 460},
    },
    tall: {
        font: 12,
        host: {x: 12, y: 8, w: 44, h: 72, label: [34, 96]},
        phones: {x: 78, y: 12, w: 28, h: 48, gap: 6, perRow: 8, label: [211, 78]},
        icons: [[124, 100], [196, 100], [318, 100]],
        ws: {cx: 46, cy: 160, w: 56, h: 60, label: [8, 210], anchor: "start"},
        queue: {x: 170, y: 112, w: 36, h: 88, horizontal: false, label: [216, 150], anchor: "start"},
        server: {cx: 150, cy: 255, w: 96, h: 56},
        servers: [{cx: 95, cy: 255, w: 84, h: 56}, {cx: 205, cy: 255, w: 84, h: 56}],
        serverLabel: [150, 302],
        db: {cx: 305, cy: 250, w: 64, h: 60, label: [305, 302]},
        bubble: {x: 150, y: 84, w: 200, h: 22},
        size: {width: 360, height: 310},
    },
}

export const CHOOSE_STAGE = {wide: GEOMETRY.wide.size, tall: GEOMETRY.tall.size}

const PHONE_COUNT = 8
const LOSING_PHONE = 5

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
const topOf = (box) => [box.cx, box.cy - box.h / 2]
const leftOf = (box) => [box.cx - box.w / 2, box.cy]

function queueEnds(q) {
    return q.horizontal
        ? {tail: [q.x, q.y + q.h / 2], head: [q.x + q.w, q.y + q.h / 2]}
        : {tail: [q.x + q.w / 2, q.y], head: [q.x + q.w / 2, q.y + q.h]}
}

function RedPacket({cx, cy, size}) {
    const w = size * 0.72
    return (
        <g>
            <rect x={cx - w / 2} y={cy - size / 2} width={w} height={size} rx={size * 0.12} fill={"#dc2626"}/>
            <path d={`M ${cx - w / 2} ${cy - size / 2 + size * 0.12} Q ${cx} ${cy} ${cx + w / 2} ${cy - size / 2 + size * 0.12}`}
                  fill={"#b91c1c"}/>
            <circle cx={cx} cy={cy - size * 0.05} r={size * 0.13} fill={"#facc15"}/>
        </g>
    )
}

function ParticipantPhone({box, screenKind}) {
    const {reduced} = useDemoMotion()
    return (
        <PhoneFrame {...box}>
            {(screen) => {
                const cx = screen.x + screen.w / 2
                const cy = screen.y + screen.h / 2
                if (screenKind === "app") {
                    return (
                        <g fill={"#e5e7eb"}>
                            <rect x={screen.x + screen.w * 0.15} y={screen.y + screen.h * 0.18} width={screen.w * 0.7} height={screen.h * 0.12} rx={2}/>
                            <rect x={screen.x + screen.w * 0.15} y={screen.y + screen.h * 0.4} width={screen.w * 0.5} height={screen.h * 0.12} rx={2}/>
                            <rect x={screen.x + screen.w * 0.15} y={screen.y + screen.h * 0.62} width={screen.w * 0.6} height={screen.h * 0.12} rx={2}/>
                        </g>
                    )
                }
                return (
                    <g>
                        {screenKind === "tapping" && (
                            <circle className={"demo-anim"} cx={cx} cy={cy} r={screen.w * 0.42} fill={"none"}
                                    stroke={"#f87171"} strokeWidth={2}
                                    style={animationStyle(reduced, "demo-tap", {duration: 0.5, repeat: Infinity})}/>
                        )}
                        <RedPacket cx={cx} cy={cy} size={screen.h * 0.5}/>
                    </g>
                )
            }}
        </PhoneFrame>
    )
}

function HostPhone({box, orientation, startLabel}) {
    return (
        <PhoneFrame {...box}>
            {(screen) => {
                const bw = screen.w * 0.92
                const bh = screen.h * 0.26
                const bx = screen.x + (screen.w - bw) / 2
                const by = screen.y + screen.h * 0.56
                return (
                    <g>
                        <circle cx={screen.x + screen.w / 2} cy={screen.y + screen.h * 0.28} r={screen.w * 0.16} fill={"#fde68a"}/>
                        <rect x={bx} y={by} width={bw} height={bh} rx={bh / 2} fill={"#dc2626"}/>
                        {orientation === "wide" ? (
                            <text x={bx + bw / 2} y={by + bh / 2} dy={"0.35em"} textAnchor={"middle"} fontSize={9}
                                  fontWeight={700} fill={"#ffffff"}>{startLabel}</text>
                        ) : (
                            <path d={`M ${bx + bw / 2 - 3} ${by + bh * 0.25} L ${bx + bw / 2 + 4} ${by + bh / 2} L ${bx + bw / 2 - 3} ${by + bh * 0.75} Z`}
                                  fill={"#ffffff"}/>
                        )}
                    </g>
                )
            }}
        </PhoneFrame>
    )
}

function AppIcons({points, size}) {
    const {reduced} = useDemoMotion()
    const shapes = [
        (x, y) => (
            <g>
                <rect x={x - size / 2} y={y - size * 0.4} width={size} height={size * 0.7} rx={size * 0.2} fill={"#ffffff"} stroke={"#6366f1"} strokeWidth={2}/>
                <path d={`M ${x - size * 0.2} ${y + size * 0.3} l -${size * 0.12} ${size * 0.2} l ${size * 0.3} -${size * 0.2}`} fill={"#6366f1"}/>
                {[-0.22, 0, 0.22].map(dx => <circle key={dx} cx={x + dx * size} cy={y - size * 0.05} r={size * 0.06} fill={"#6366f1"}/>)}
            </g>
        ),
        (x, y) => (
            <g>
                <rect x={x - size * 0.42} y={y - size * 0.2} width={size * 0.84} height={size * 0.6} rx={3} fill={"#f59e0b"}/>
                <rect x={x - size * 0.48} y={y - size * 0.36} width={size * 0.96} height={size * 0.2} rx={3} fill={"#fbbf24"}/>
                <rect x={x - size * 0.07} y={y - size * 0.36} width={size * 0.14} height={size * 0.76} fill={"#b91c1c"}/>
            </g>
        ),
        (x, y) => <RedPacket cx={x} cy={y} size={size * 0.9}/>,
    ]
    return (
        <g data-testid={"demo-app-icons"}>
            {points.map(([x, y], index) => (
                <g key={index} className={"demo-anim"}
                   style={animationStyle(reduced, "demo-bob", {duration: 2.4, delay: index * 0.5, repeat: Infinity, easing: "ease-in-out"})}>
                    {shapes[index % shapes.length](x, y)}
                </g>
            ))}
        </g>
    )
}

// 每一步各部件的狀態照 demo-scripts/choose.md〈劇本(畫面版)〉的「畫面上看到什麼」(決策 33ve4-1 第 4、7 點)。
const STATES = {
    A1: {host: "on", phones: "on", ws: "dim", queue: "hidden", server: "dim", db: "dim", phoneScreen: "app", icons: true},
    A2: {host: "dim", phones: "on", ws: "dim", queue: "hidden", server: "on", db: "dim", phoneScreen: "tapping", serverState: "overloaded"},
    A5: {host: "dim", phones: "on", ws: "dim", queue: "on", server: "on", db: "dim", phoneScreen: "tapping", queueDots: 12},
    A7: {host: "dim", phones: "on", ws: "dim", queue: "on", server: "on", db: "on", phoneScreen: "packet", queueDots: 6, race: true},
}

export default function ChooseScene({step, orientation}) {
    const intl = useIntl()
    const t = (id, values) => intl.formatMessage({id}, values)
    const g = GEOMETRY[orientation]
    const s = STATES[step.id]
    const phones = phoneBoxes(g)
    const ends = queueEnds(g.queue)
    const servers = s.race ? g.servers : [g.server]
    const serverTop = topOf(g.server)
    const wrap = orientation === "tall"
    const bypassPhone = wrap ? phones[0] : phones[PHONE_COUNT - 1]

    return (
        <g fontFamily={"inherit"}>
            <Part id={"ws"} state={s.ws}>
                <PushTower {...g.ws}/>
                <PartLabel x={g.ws.label[0]} y={g.ws.label[1]} text={t("demo.choose.node.ws")} size={g.font}
                           anchor={g.ws.anchor} wrap={wrap}/>
            </Part>

            <Part id={"queue"} state={s.queue}>
                <Queue {...g.queue} dots={s.queueDots}/>
                <PartLabel x={g.queue.label[0]} y={g.queue.label[1]} text={t("demo.choose.node.queue")} size={g.font}
                           anchor={g.queue.anchor} wrap={wrap}/>
            </Part>

            <Part id={"server"} state={s.server}>
                {step.id === "A5" && (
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
            </Part>

            <Part id={"db"} state={s.db}>
                <Database {...g.db} fontSize={g.font}
                          counter={s.race ? t("demo.choose.prop.packets_left", {count: 1}) : undefined}/>
                <PartLabel x={g.db.label[0]} y={g.db.label[1]} text={t("demo.choose.node.db")} size={g.font}/>
            </Part>

            <Part id={"host"} state={s.host}>
                <HostPhone box={g.host} orientation={orientation} startLabel={t("demo.choose.prop.start")}/>
                <PartLabel x={g.host.label[0]} y={g.host.label[1]} text={t("demo.choose.node.host")} size={g.font}/>
            </Part>

            <Part id={"phones"} state={s.phones}>
                {phones.map((box, index) => <ParticipantPhone key={index} box={box} screenKind={s.phoneScreen}/>)}
                <PartLabel x={g.phones.label[0]} y={g.phones.label[1]} text={t("demo.choose.node.phones")} size={g.font}/>
            </Part>

            {s.icons && <AppIcons points={g.icons} size={orientation === "wide" ? 34 : 20}/>}

            {step.id === "A2" && (
                <FlowDots paths={phones.map(box => ({from: bottomOf(box), to: serverTop}))}
                          count={2} duration={1.1} stagger={0.12}/>
            )}

            {step.id === "A5" && (
                <>
                    <FlowDots paths={phones.map(box => ({from: bottomOf(box), to: ends.tail}))}
                              count={1} duration={1.3} stagger={0.16}/>
                    <FlowDots paths={[{from: ends.head, to: serverTop}]} count={1} duration={1.4}/>
                </>
            )}

            {s.race && (
                <>
                    <FlowDots paths={servers.map(box => ({from: ends.head, to: topOf(box)}))} duration={0.6} delay={0.2} loop={false}/>
                    <FlowDots paths={servers.map(box => ({from: [box.cx, box.cy], to: leftOf(g.db)}))} duration={0.6} delay={0.85} loop={false}/>
                    <FlowDots paths={[{from: topOf(servers[1]), to: bottomOf(phones[LOSING_PHONE])}]} duration={0.8} delay={1.8}
                              loop={false} color={"#dc2626"}/>
                    <LoseBubble box={g.bubble} size={g.font} text={t("demo.choose.prop.not_fast_enough")}/>
                </>
            )}
        </g>
    )
}

function LoseBubble({box, size, text}) {
    const {reduced} = useDemoMotion()
    return (
        <g data-testid={"demo-lose-bubble"} className={"demo-anim"}
           style={animationStyle(reduced, "demo-appear", {duration: 0.3, delay: 2.6})}>
            <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={box.h / 2} fill={"#fee2e2"} stroke={"#dc2626"} strokeWidth={1.5}/>
            <text x={box.x + box.w / 2} y={box.y + box.h / 2} dy={"0.35em"} textAnchor={"middle"} fontSize={size}
                  fontWeight={700} fill={"#991b1b"}>{text}</text>
        </g>
    )
}
