import {useIntl} from "react-intl";
import Part, {PartLabel} from "../FlowDemo/parts/Part";
import Laptop from "../FlowDemo/parts/Laptop";
import Queue from "../FlowDemo/parts/Queue";
import Server from "../FlowDemo/parts/Server";
import Database from "../FlowDemo/parts/Database";
import FlowDots from "../FlowDemo/FlowDots";
import {ConsoleScreen, ErrorList, ExcelIcon, LoginPhone, PhotosIcon} from "./chooseProps";

// 名單匯入:左邊主辦方後台、中間排隊區與其下伺服器、右邊資料庫(決策 33ve4-1 第 9 點)。
export const IMPORT_GEOMETRY = {
    wide: {
        font: 15,
        laptop: {x: 30, y: 40, w: 240, h: 150, label: [150, 232], button: 13},
        excel: {cx: 70, cy: 300, w: 46, h: 60},
        excelCaption: {x: 104, y: 305, anchor: "start", size: 14},
        photos: {cx: 70, cy: 392, w: 52, h: 46},
        photosCaption: {x: 104, y: 397, anchor: "start", size: 14},
        errors: {x: 140, y: 262, w: 150, h: 90, size: 13},
        queue: {x: 340, y: 198, w: 260, h: 50, horizontal: true, label: [470, 272]},
        server: {cx: 470, cy: 350, w: 140, h: 80},
        serverLabel: [470, 414],
        db: {cx: 700, cy: 250, w: 120, h: 150, label: [700, 350]},
        phone: {x: 778, y: 140, w: 112, h: 190, label: [834, 356], size: 8.5},
        size: {width: 900, height: 460},
    },
    tall: {
        font: 12,
        laptop: {x: 10, y: 10, w: 150, h: 92, label: [85, 126], button: 9},
        excel: {cx: 212, cy: 40, w: 30, h: 40},
        excelCaption: {x: 212, y: 80, anchor: "middle", size: 9, maxChars: 12},
        photos: {cx: 300, cy: 42, w: 36, h: 32},
        photosCaption: {x: 300, y: 80, anchor: "middle", size: 9, maxChars: 12},
        errors: {x: 8, y: 140, w: 120, h: 62, size: 10},
        queue: {x: 170, y: 132, w: 36, h: 76, horizontal: false, label: [216, 165], anchor: "start"},
        server: {cx: 150, cy: 255, w: 96, h: 56},
        serverLabel: [150, 302],
        db: {cx: 300, cy: 250, w: 78, h: 64, label: [300, 302]},
        phone: {x: 252, y: 6, w: 96, h: 112, label: [300, 132], size: 8},
        size: {width: 360, height: 310},
    },
}

// 每一步各部件的狀態照 demo-scripts/choose.md〈劇本(畫面版)〉情境二(決策 33ve4-1 第 4、7、8 點)。
const STATES = {
    B1: {admin: "on", files: "on", queue: "dim", server: "dim", db: "dim", console: "idle"},
    B2: {admin: "on", files: "on", queue: "dim", server: "dim", db: "dim", console: "waiting", captions: true},
    B3: {admin: "on", files: "on", queue: "dim", server: "on", db: "dim", console: "idle"},
    B4: {admin: "on", files: "dim", queue: "on", server: "on", db: "dim", console: "got", queueDots: 1},
    B5: {admin: "on", files: "hidden", queue: "on", server: "on", db: "on", console: "locked", queueDots: 4, errors: true, done: 3},
    B6: {admin: "on", files: "hidden", queue: "dim", server: "on", db: "on", console: "unlocked", errors: true, done: 10, login: true},
}

const TOTAL_BATCHES = 10

export default function ImportScene({step, orientation}) {
    const intl = useIntl()
    const t = (id, values) => intl.formatMessage({id}, values)
    const g = IMPORT_GEOMETRY[orientation]
    const s = STATES[step.id]
    const id = step.id
    const wrap = orientation === "tall"
    const serverTop = [g.server.cx, g.server.cy - g.server.h / 2]
    const serverMiddle = [g.server.cx, g.server.cy]
    const laptopOut = [g.laptop.x + g.laptop.w * 0.7, g.laptop.y + g.laptop.h]
    const queueTail = g.queue.horizontal ? [g.queue.x, g.queue.y + g.queue.h / 2] : [g.queue.x + g.queue.w / 2, g.queue.y]
    const queueHead = g.queue.horizontal ? [g.queue.x + g.queue.w, g.queue.y + g.queue.h / 2] : [g.queue.x + g.queue.w / 2, g.queue.y + g.queue.h]
    const dbLeft = [g.db.cx - g.db.w / 2, g.db.cy]
    const errorsIn = [g.errors.x + g.errors.w / 2, g.errors.y + g.errors.h / 2]

    return (
        <g>
            <Part id={"queue"} state={s.queue}>
                <Queue {...g.queue} dots={s.queueDots ?? 0}/>
                <PartLabel x={g.queue.label[0]} y={g.queue.label[1]} text={t("demo.choose.node.queue")} size={g.font}
                           anchor={g.queue.anchor} wrap={wrap}/>
            </Part>

            <Part id={"server"} state={s.server}>
                <Server {...g.server}/>
                <PartLabel x={g.serverLabel[0]} y={g.serverLabel[1]} text={t("demo.choose.node.server")} size={g.font}/>
            </Part>

            <Part id={"db"} state={s.db}>
                <Database {...g.db} fontSize={wrap ? 10 : 15}
                          counter={s.done ? [t("demo.choose.prop.imported"), t("demo.choose.prop.batches", {done: s.done, total: TOTAL_BATCHES})] : undefined}/>
                <PartLabel x={g.db.label[0]} y={g.db.label[1]} text={t("demo.choose.node.db")} size={g.font}/>
            </Part>

            <Part id={"admin"} state={s.admin}>
                <Laptop {...g.laptop}>
                    {(screen) => (
                        <ConsoleScreen screen={screen} state={s.console} size={g.laptop.button}
                                       importLabel={t("demo.choose.prop.import")} gotItLabel={t("demo.choose.prop.got_it")}
                                       gotItDelay={0.9}/>
                    )}
                </Laptop>
                <PartLabel x={g.laptop.label[0]} y={g.laptop.label[1]} text={t("demo.choose.node.admin")} size={g.font}/>
                {s.errors && (
                    <ErrorList {...g.errors} title={t("demo.choose.prop.errors")} badDelay={id === "B5" ? 2.2 : undefined}/>
                )}
            </Part>

            <Part id={"files"} state={s.files}>
                <ExcelIcon {...g.excel}/>
                <PhotosIcon {...g.photos}/>
                {s.captions && (
                    <g data-testid={"demo-file-captions"}>
                        <PartLabel {...g.excelCaption} text={t("demo.choose.prop.rows")} weight={700} color={"#b91c1c"}/>
                        <PartLabel {...g.photosCaption} text={t("demo.choose.prop.photos")} weight={700} color={"#b91c1c"}/>
                    </g>
                )}
            </Part>

            {s.login && (
                <Part id={"phones"} state={"on"}>
                    <LoginPhone box={g.phone} size={g.phone.size}
                                labels={[t("demo.choose.prop.login_company"), "Facebook", "Google", "Apple"]}/>
                    <PartLabel x={g.phone.label[0]} y={g.phone.label[1]} text={t("demo.choose.node.phones")} size={g.font}
                               anchor={"middle"}/>
                </Part>
            )}

            {id === "B3" && (
                <FlowDots paths={[{from: laptopOut, to: serverTop}]} count={3} duration={1.3} shape={"card"} color={"#16a34a"}/>
            )}

            {id === "B4" && (
                <>
                    <FlowDots paths={[{from: serverTop, to: laptopOut}]} duration={0.7} delay={0.2} loop={false} color={"#16a34a"}/>
                    <FlowDots paths={[{from: serverMiddle, to: queueTail}]} duration={0.6} delay={1.1} loop={false} shape={"card"}/>
                </>
            )}

            {id === "B5" && (
                <>
                    <FlowDots paths={[{from: queueHead, to: serverTop}]} count={2} duration={1.2} shape={"card"} color={"#16a34a"}/>
                    <FlowDots paths={[{from: serverMiddle, to: dbLeft}]} count={2} duration={1.2} delay={0.6} shape={"card"} color={"#16a34a"}/>
                    <FlowDots paths={[{from: serverMiddle, to: dbLeft}]} count={3} duration={1.5} delay={0.3} shape={"card"} color={"#0ea5e9"}/>
                    <FlowDots paths={[{from: serverMiddle, to: errorsIn}]} duration={0.9} delay={1.3} loop={false} shape={"card"} color={"#dc2626"}/>
                </>
            )}

            {id === "B6" && (
                <FlowDots paths={[{from: serverTop, to: laptopOut}]} duration={0.7} delay={0.2} loop={false} color={"#16a34a"}/>
            )}
        </g>
    )
}
