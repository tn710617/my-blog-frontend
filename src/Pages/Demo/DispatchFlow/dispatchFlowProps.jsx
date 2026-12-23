import {animationStyle, useDemoMotion} from "../FlowDemo/motion";
import "./dispatchFlowMotion.css";

// 這張 demo 專屬的道具(決策 35ve4-1 第 8 點):生產線、主線、票卡、工作區的桌子、合併鎖、測試格、額度量表、記憶體量表與名額、看門狗。

export function Belt({x, y, w, h}) {
    const rollers = Math.max(4, Math.round(w / (h * 3)))
    return (
        <g data-testid={"demo-belt"}>
            <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={"#e5e7eb"} stroke={"#9ca3af"} strokeWidth={1.5}/>
            {Array.from({length: rollers}, (_, index) => (
                <circle key={index} cx={x + h / 2 + (index * (w - h)) / (rollers - 1)} cy={y + h / 2} r={h * 0.28} fill={"#9ca3af"}/>
            ))}
        </g>
    )
}

export function MainlineStack({cx, cy, w, h, glowAt, tone = "#4f46e5", testId = "demo-mainline"}) {
    const {reduced} = useDemoMotion()
    const sheetW = w * 0.7
    const sheetH = h * 0.72
    return (
        <g data-testid={testId}>
            {glowAt !== undefined && (
                <rect data-testid={`${testId}-glow`} className={"demo-anim"} x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={h * 0.14}
                      fill={"#fef3c7"} stroke={"#f59e0b"} strokeWidth={2.5}
                      style={animationStyle(reduced, "demo-appear", {duration: 0.4, delay: glowAt})}/>
            )}
            {[2, 1, 0].map(layer => (
                <rect key={layer} x={cx - sheetW / 2 + layer * w * 0.05} y={cy - sheetH / 2 - layer * h * 0.05} width={sheetW} height={sheetH}
                      rx={3} fill={"#ffffff"} stroke={tone} strokeWidth={1.4}/>
            ))}
            {[0.25, 0.42, 0.59].map(top => (
                <rect key={top} x={cx - sheetW / 2 + sheetW * 0.15} y={cy - sheetH / 2 + sheetH * top} width={sheetW * 0.7}
                      height={Math.max(1.5, sheetH * 0.06)} rx={1} fill={"#c7d2fe"}/>
            ))}
        </g>
    )
}

const TAG_COLORS = {frontend: "#2563eb", mobile: "#db2777", backend: "#0f766e"}

export function TicketCard({x, y, w, h, tags = [], tone = "#fde68a", testId, label, font, caption, captionFont}) {
    return (
        <g data-testid={testId} data-ticket={true}>
            <rect x={x} y={y} width={w} height={h} rx={h * 0.12} fill={tone} stroke={"#b45309"} strokeWidth={1.2}/>
            {label ? (
                <text x={x + w / 2} y={y + h / 2} dy={"0.35em"} textAnchor={"middle"} fontSize={font} fontWeight={700} fill={"#78350f"}>{label}</text>
            ) : (
                [0.3, 0.55].map(top => <rect key={top} x={x + w * 0.15} y={y + h * top} width={w * 0.55} height={Math.max(1.5, h * 0.1)} rx={1} fill={"#b45309"} opacity={0.5}/>)
            )}
            {tags.map((tag, index) => (
                <circle key={tag} data-ticket-tag={tag} cx={x + w * (0.82 - index * 0.2)} cy={y + h * 0.78} r={h * 0.12}
                        fill={TAG_COLORS[tag]}/>
            ))}
            {caption && (
                <text data-ticket-caption={caption} x={x + w / 2} y={y - captionFont * 0.45} textAnchor={"middle"} fontSize={captionFont}
                      fontWeight={700} fill={"#374151"}>{caption}</text>
            )}
        </g>
    )
}

export function PersonWithPhone({cx, cy, s, away}) {
    return (
        <g data-testid={"demo-person"} data-away={away ? true : undefined}>
            {away && (
                <g data-testid={"demo-road"}>
                    <line x1={cx - s * 0.8} y1={cy + s * 0.55} x2={cx + s * 0.8} y2={cy + s * 0.55} stroke={"#9ca3af"} strokeWidth={s * 0.08}
                          strokeLinecap={"round"}/>
                    <line x1={cx - s * 0.6} y1={cy + s * 0.55} x2={cx + s * 0.6} y2={cy + s * 0.55} stroke={"#ffffff"} strokeWidth={s * 0.02}
                          strokeDasharray={`${s * 0.12} ${s * 0.1}`}/>
                    <path d={`M ${cx + s * 0.62} ${cy + s * 0.5} V ${cy + s * 0.1}`} stroke={"#92400e"} strokeWidth={s * 0.06}/>
                    <circle cx={cx + s * 0.62} cy={cy} r={s * 0.17} fill={"#86efac"}/>
                </g>
            )}
            <circle cx={cx} cy={cy - s * 0.46} r={s * 0.13} fill={"#fcd34d"} stroke={"#92400e"} strokeWidth={1.2}/>
            <path d={`M ${cx - s * 0.06} ${cy - s * 0.52} h ${s * 0.001} M ${cx + s * 0.05} ${cy - s * 0.52} h ${s * 0.001}`} stroke={"#1f2937"}
                  strokeWidth={s * 0.035} strokeLinecap={"round"}/>
            <path d={`M ${cx - s * 0.13} ${cy - s * 0.52} a ${s * 0.13} ${s * 0.11} 0 0 1 ${s * 0.26} 0`} fill={"#78350f"}/>
            <rect x={cx - s * 0.14} y={cy - s * 0.3} width={s * 0.28} height={s * 0.42} rx={s * 0.08} fill={"#f59e0b"}/>
            <path d={`M ${cx - s * 0.07} ${cy + s * 0.1} V ${cy + s * 0.5} M ${cx + s * 0.07} ${cy + s * 0.1} V ${cy + s * 0.5}`}
                  stroke={"#1e3a8a"} strokeWidth={s * 0.1} strokeLinecap={"round"}/>
            <path d={`M ${cx - s * 0.13} ${cy - s * 0.24} L ${cx - s * 0.24} ${cy + s * 0.06}`} stroke={"#f59e0b"} strokeWidth={s * 0.08}
                  strokeLinecap={"round"}/>
            <path d={`M ${cx + s * 0.13} ${cy - s * 0.24} L ${cx + s * 0.24} ${cy - s * 0.04} L ${cx + s * 0.16} ${cy - s * 0.22}`}
                  fill={"none"} stroke={"#f59e0b"} strokeWidth={s * 0.08} strokeLinecap={"round"} strokeLinejoin={"round"}/>
            <rect data-testid={"demo-person-phone"} x={cx + s * 0.1} y={cy - s * 0.38} width={s * 0.13} height={s * 0.22} rx={s * 0.03}
                  fill={"#1f2937"} stroke={"#ffffff"} strokeWidth={1}/>
            <rect x={cx + s * 0.12} y={cy - s * 0.35} width={s * 0.09} height={s * 0.15} rx={s * 0.015} fill={"#bfdbfe"}/>
        </g>
    )
}

export function Desk({box, font, copyAt, otherAt, otherLabel, editAt, editColor}) {
    const {reduced} = useDemoMotion()
    const top = box.y + box.h * 0.62
    const copy = {x: box.x + box.w * 0.44, y: top - box.h * 0.38, w: box.w * 0.22, h: box.h * 0.36}
    const other = {x: box.x + box.w * 0.72, y: top - box.h * 0.3, w: box.w * 0.18, h: box.h * 0.28}
    return (
        <g data-testid={"demo-desk"}>
            <rect x={box.x} y={top} width={box.w} height={box.h * 0.07} rx={2} fill={"#a16207"}/>
            <path d={`M ${box.x + box.w * 0.08} ${top} V ${box.y + box.h} M ${box.x + box.w * 0.92} ${top} V ${box.y + box.h}`}
                  stroke={"#a16207"} strokeWidth={Math.max(2, box.w * 0.025)}/>
            <g data-testid={"demo-desk-copy"} className={"demo-anim"} style={copyAt !== undefined ? animationStyle(reduced, "demo-appear", {duration: 0.3, delay: copyAt}) : undefined}>
                <rect x={copy.x} y={copy.y} width={copy.w} height={copy.h} rx={2} fill={"#ffffff"} stroke={"#4f46e5"} strokeWidth={1.4}/>
                {[0.22, 0.42, 0.62].map(row => (
                    <rect key={row} x={copy.x + copy.w * 0.15} y={copy.y + copy.h * row} width={copy.w * 0.7} height={Math.max(1.5, copy.h * 0.07)}
                          rx={1} fill={"#c7d2fe"}/>
                ))}
                {editAt !== undefined && [0.22, 0.42, 0.62].map((row, index) => (
                    <rect key={row} data-edited-row={true} className={"demo-anim"} x={copy.x + copy.w * 0.1} y={copy.y + copy.h * row - copy.h * 0.03}
                          width={copy.w * 0.8} height={Math.max(3, copy.h * 0.13)} rx={1} fill={editColor}
                          style={animationStyle(reduced, "demo-appear", {duration: 0.3, delay: editAt + index * 0.6})}/>
                ))}
            </g>
            <g data-testid={"demo-desk-readonly"} className={"demo-anim"} style={otherAt !== undefined ? animationStyle(reduced, "demo-appear", {duration: 0.3, delay: otherAt}) : undefined}>
                <rect x={other.x} y={other.y} width={other.w} height={other.h} rx={2} fill={"#e5e7eb"} stroke={"#9ca3af"} strokeWidth={1.2}/>
                <Padlock cx={other.x + other.w / 2} cy={other.y + other.h * 0.55} s={other.w * 0.55}/>
                <text x={other.x + other.w / 2} y={other.y - font * 0.45} textAnchor={"middle"} fontSize={font * 0.85} fill={"#6b7280"}>
                    {otherLabel}
                </text>
            </g>
        </g>
    )
}

export const deskCopyCenter = (box) => [box.x + box.w * 0.55, box.y + box.h * 0.42]

export function Padlock({cx, cy, s, color = "#6b7280", shackleStyle}) {
    return (
        <g>
            <path className={shackleStyle ? "demo-anim" : undefined} style={shackleStyle}
                  d={`M ${cx - s * 0.28} ${cy - s * 0.05} V ${cy - s * 0.3} a ${s * 0.28} ${s * 0.28} 0 0 1 ${s * 0.56} 0 V ${cy - s * 0.05}`}
                  fill={"none"} stroke={color} strokeWidth={Math.max(1.5, s * 0.12)}/>
            <rect x={cx - s * 0.42} y={cy - s * 0.08} width={s * 0.84} height={s * 0.62} rx={s * 0.1} fill={color}/>
        </g>
    )
}

export function Wall({x, y, w, h, riseAt}) {
    const {reduced} = useDemoMotion()
    return (
        <g data-testid={"demo-wall"} className={"demo-anim"}
           style={riseAt !== undefined && !reduced ? {...animationStyle(reduced, "df-rise", {duration: 0.6, delay: riseAt}), transformOrigin: "bottom"} : undefined}>
            <rect x={x} y={y} width={w} height={h} rx={2} fill={"#94a3b8"}/>
            {Array.from({length: Math.floor(h / (w * 2.2))}, (_, index) => (
                <line key={index} x1={x} y1={y + (index + 1) * w * 2.2} x2={x + w} y2={y + (index + 1) * w * 2.2} stroke={"#64748b"} strokeWidth={1}/>
            ))}
        </g>
    )
}

export function MergeLock({x1, x2, y, s, openAt, closeAt, testId = "demo-lock"}) {
    const {reduced} = useDemoMotion()
    const cx = (x1 + x2) / 2
    const lift = s * 0.22
    const shackleStyle = reduced || closeAt === undefined ? undefined : {
        "--df-lift": `${-lift}px`,
        animation: openAt === undefined
            ? `df-shackle-close 0.5s ease-in-out ${closeAt}s 1 both`
            : `df-shackle ${closeAt - openAt + 0.6}s ease-in-out ${openAt}s 1 both`,
    }
    return (
        <g data-testid={testId}>
            <path d={`M ${x1} ${y + s * 0.5} V ${y + s * 0.1} H ${x2} V ${y + s * 0.5}`} fill={"none"} stroke={"#b45309"}
                  strokeWidth={Math.max(2, s * 0.08)} strokeDasharray={`${s * 0.14} ${s * 0.06}`}/>
            <Padlock cx={cx} cy={y + s * 0.08} s={s} color={"#b45309"} shackleStyle={shackleStyle}/>
        </g>
    )
}

export function TestCells({x, y, w, h, results, startAt, every, testId}) {
    const {reduced} = useDemoMotion()
    const gap = w * 0.04
    const cell = (w - gap * (results.length - 1)) / results.length
    return (
        <g data-testid={testId} data-test-results={results.join(",")}>
            {results.map((result, index) => (
                <g key={index}>
                    <rect x={x + index * (cell + gap)} y={y} width={cell} height={h} rx={2} fill={"#f3f4f6"} stroke={"#d1d5db"}/>
                    <rect data-test-cell={result} className={"demo-anim"} x={x + index * (cell + gap)} y={y} width={cell} height={h} rx={2}
                          fill={{pass: "#22c55e", fail: "#dc2626", run: "#fde68a"}[result]}
                          style={startAt !== undefined ? animationStyle(reduced, "demo-appear", {duration: 0.2, delay: startAt + index * every}) : undefined}/>
                </g>
            ))}
        </g>
    )
}

export function Fingerprint({cx, cy, r, checkAt, testId = "demo-fingerprint"}) {
    const {reduced} = useDemoMotion()
    return (
        <g data-testid={testId}>
            <circle cx={cx} cy={cy} r={r} fill={"#ffffff"} stroke={"#6b7280"} strokeWidth={1.2}/>
            {[0.3, 0.52, 0.74].map(k => (
                <path key={k} d={`M ${cx - r * k} ${cy + r * 0.3} V ${cy} a ${r * k} ${r * k} 0 0 1 ${r * k * 2} 0 V ${cy + r * 0.3}`}
                      fill={"none"} stroke={"#6b7280"} strokeWidth={Math.max(1, r * 0.08)}/>
            ))}
            <g data-testid={`${testId}-ok`} className={"demo-anim"}
               style={checkAt !== undefined ? animationStyle(reduced, "demo-appear", {duration: 0.3, delay: checkAt}) : undefined}>
                <circle cx={cx + r * 0.8} cy={cy - r * 0.8} r={r * 0.5} fill={"#16a34a"}/>
                <text x={cx + r * 0.8} y={cy - r * 0.8} dy={"0.35em"} textAnchor={"middle"} fontSize={r * 0.7} fontWeight={800} fill={"#ffffff"}>✓</text>
            </g>
        </g>
    )
}

export function QuotaGauge({x, y, w, h, fill, from, at = 0, duration = 1, testId}) {
    const {reduced} = useDemoMotion()
    const color = fill <= 0.2 ? "#dc2626" : fill <= 0.5 ? "#f59e0b" : "#22c55e"
    const animated = from !== undefined && !reduced
    return (
        <g data-testid={testId} data-quota={fill}>
            <rect x={x} y={y} width={w} height={h} rx={w * 0.3} fill={"#ffffff"} stroke={"#6b7280"} strokeWidth={1.2}/>
            <rect className={"demo-anim"} x={x + 1.5} y={y + 1.5 + (h - 3) * (1 - fill)} width={w - 3} height={(h - 3) * fill} rx={w * 0.2} fill={color}
                  style={animated ? {
                      "--df-from": from / fill,
                      animation: `df-gauge ${duration}s ease-in-out ${at}s 1 both`,
                      transformOrigin: "bottom",
                  } : undefined}/>
        </g>
    )
}

export function ReturnTag({x, y, font, text, testId}) {
    const w = font * (text.length * (/[\u3400-\u9fff]/.test(text) ? 1 : 0.6) + 2)
    return (
        <g data-testid={testId}>
            <rect x={x - w / 2} y={y - font} width={w} height={font * 2} rx={font} fill={"#fee2e2"} stroke={"#dc2626"} strokeWidth={1.2}/>
            <text x={x} y={y} dy={"0.35em"} textAnchor={"middle"} fontSize={font} fontWeight={700} fill={"#991b1b"}>↩ {text}</text>
        </g>
    )
}

export function Bug({cx, cy, s, testId}) {
    return (
        <g data-testid={testId} data-bug={true}>
            {[-1, 1].map(side => [-0.25, 0.05, 0.35].map(k => (
                <line key={`${side}${k}`} x1={cx} y1={cy + s * k} x2={cx + side * s * 0.55} y2={cy + s * (k + 0.12)} stroke={"#7f1d1d"}
                      strokeWidth={Math.max(1, s * 0.08)} strokeLinecap={"round"}/>
            )))}
            <ellipse cx={cx} cy={cy + s * 0.05} rx={s * 0.32} ry={s * 0.42} fill={"#dc2626"}/>
            <circle cx={cx} cy={cy - s * 0.42} r={s * 0.2} fill={"#7f1d1d"}/>
            <line x1={cx} y1={cy - s * 0.3} x2={cx} y2={cy + s * 0.45} stroke={"#7f1d1d"} strokeWidth={Math.max(1, s * 0.05)}/>
        </g>
    )
}

export function PauseIcon({cx, cy, r, testId}) {
    return (
        <g data-testid={testId}>
            <circle cx={cx} cy={cy} r={r} fill={"#ffffff"} stroke={"#6b7280"} strokeWidth={2}/>
            <rect x={cx - r * 0.38} y={cy - r * 0.42} width={r * 0.24} height={r * 0.84} rx={r * 0.06} fill={"#6b7280"}/>
            <rect x={cx + r * 0.14} y={cy - r * 0.42} width={r * 0.24} height={r * 0.84} rx={r * 0.06} fill={"#6b7280"}/>
        </g>
    )
}

const CJK = /[\u3400-\u9fff]/
const textWidth = (line, font) => [...line].reduce((sum, char) => sum + (CJK.test(char) ? 1 : 0.58), 0) * font

// 一塊帶字的小標籤,字可以用 \n 分行;放不下時往舞台內推(決策 33ve4-1 第 9 點:手機寬整張圖一個畫面放得下)。
export function NoteTag({cx, y, font, text, tone = "info", stageW, testId}) {
    const look = {info: ["#e0e7ff", "#4f46e5", "#3730a3"], lose: ["#fee2e2", "#dc2626", "#991b1b"], win: ["#dcfce7", "#16a34a", "#166534"],
        plain: ["#ffffff", "#9ca3af", "#1f2937"]}[tone]
    const lines = String(text).split("\n")
    const w = Math.max(...lines.map(line => textWidth(line, font))) + font * 1.2
    const h = font * (lines.length * 1.25 + 0.6)
    const x = Math.min(Math.max(cx - w / 2, 2), (stageW ?? Infinity) - w - 2)
    return (
        <g data-testid={testId} data-note={tone}>
            <rect x={x} y={y} width={w} height={h} rx={font * 0.5} fill={look[0]} stroke={look[1]} strokeWidth={1.3}/>
            <text x={x + w / 2} y={y + font * 0.3} textAnchor={"middle"} fontSize={font} fontWeight={700} fill={look[2]}>
                {lines.map((line, index) => <tspan key={index} x={x + w / 2} dy={font * (index === 0 ? 1 : 1.25)}>{line}</tspan>)}
            </text>
        </g>
    )
}

export function Booklet({x, y, w, h, newPageAt, struckAt, testId = "demo-decision-log"}) {
    const {reduced} = useDemoMotion()
    const page = {x: x + w * 0.5, y: y + h * 0.04, w: w * 0.48, h: h * 0.92}
    const rows = [0.2, 0.38, 0.56, 0.74]
    return (
        <g data-testid={testId}>
            <rect x={x} y={y} width={w} height={h} rx={3} fill={"#e0e7ff"} stroke={"#4f46e5"} strokeWidth={1.4}/>
            <rect x={x + w * 0.02} y={page.y} width={w * 0.46} height={page.h} rx={2} fill={"#ffffff"}/>
            {rows.slice(0, 3).map(row => (
                <rect key={row} x={x + w * 0.08} y={y + h * row} width={w * 0.34} height={Math.max(1.5, h * 0.05)} rx={1} fill={"#c7d2fe"}/>
            ))}
            <g data-testid={`${testId}-new-page`} className={"demo-anim"} style={animationStyle(reduced, "demo-appear", {duration: 0.35, delay: newPageAt})}>
                <rect x={page.x} y={page.y} width={page.w} height={page.h} rx={2} fill={"#ffffff"} stroke={"#a5b4fc"}/>
                {rows.map(row => (
                    <rect key={row} x={page.x + page.w * 0.12} y={y + h * row} width={page.w * 0.76} height={Math.max(1.5, h * 0.05)} rx={1}
                          fill={"#c7d2fe"}/>
                ))}
                <line data-testid={`${testId}-struck`} className={"demo-anim"} x1={page.x + page.w * 0.06} y1={y + h * 0.585}
                      x2={page.x + page.w * 0.94} y2={y + h * 0.585} stroke={"#dc2626"} strokeWidth={Math.max(1.5, h * 0.035)}
                      style={animationStyle(reduced, "demo-appear", {duration: 0.3, delay: struckAt})}/>
            </g>
        </g>
    )
}

export function PuzzlePiece({x, y, s, side, broken, testId}) {
    const knob = s * 0.18
    const edgeX = side === "left" ? x + s : x
    return (
        <g data-testid={testId} data-puzzle={side}>
            <rect x={x} y={y} width={s} height={s} rx={s * 0.08} fill={broken ? "#fecaca" : "#dcfce7"} stroke={broken ? "#dc2626" : "#16a34a"}
                  strokeWidth={2}/>
            {side === "left" && <circle cx={edgeX} cy={y + s / 2} r={knob} fill={broken ? "#fecaca" : "#dcfce7"} stroke={broken ? "#dc2626" : "#16a34a"}
                                        strokeWidth={2}/>}
            <text x={x + s / 2} y={y + s / 2} dy={"0.35em"} textAnchor={"middle"} fontSize={s * 0.42} fontWeight={800}
                  fill={broken ? "#dc2626" : "#16a34a"}>{broken ? "✕" : "✓"}</text>
        </g>
    )
}

export function MemoryGauge({x, y, w, h, level, steps = [], testId = "demo-memory"}) {
    const {reduced} = useDemoMotion()
    const COLORS = {green: "#22c55e", yellow: "#f59e0b", red: "#dc2626"}
    const FILL = {green: 0.35, yellow: 0.65, red: 0.95}
    const bar = (tone) => ({x: x + 2, y: y + 2 + (h - 4) * (1 - FILL[tone]), width: w - 4, height: (h - 4) * FILL[tone]})
    return (
        <g data-testid={testId} data-memory={level}>
            <rect x={x} y={y} width={w} height={h} rx={w * 0.3} fill={"#ffffff"} stroke={"#6b7280"} strokeWidth={1.2}/>
            <rect {...bar(steps.length ? "green" : level)} rx={w * 0.2} fill={COLORS[steps.length ? "green" : level]}/>
            {steps.map(({tone, at}) => (
                <rect key={tone} {...bar(tone)} rx={w * 0.2} fill={COLORS[tone]} className={"demo-anim"}
                      style={animationStyle(reduced, "demo-appear", {duration: 0.4, delay: at})}/>
            ))}
        </g>
    )
}

export function Slot({x, y, w, h, testId}) {
    return <rect data-testid={testId} data-slot={true} x={x} y={y} width={w} height={h} rx={h * 0.18} fill={"#f8fafc"} stroke={"#64748b"}
                 strokeWidth={1.5} strokeDasharray={"5 3"}/>
}

export function DoneBubble({cx, cy, font, text, testId, anchor = "middle"}) {
    const w = textWidth(text, font) + font * 1.4
    const h = font * 1.9
    const mid = anchor === "start" ? cx + w / 2 : cx
    return (
        <g data-testid={testId} data-done-bubble={true}>
            <rect x={mid - w / 2} y={cy - h / 2} width={w} height={h} rx={h / 2} fill={"#ffffff"} stroke={"#16a34a"} strokeWidth={1.4}/>
            <text x={mid} y={cy} dy={"0.35em"} textAnchor={"middle"} fontSize={font} fontWeight={700} fill={"#166534"}>{text}</text>
        </g>
    )
}

export function Watchdog({cx, cy, s, testId = "demo-watchdog", children}) {
    const body = "#a16207"
    return (
        <g data-testid={testId}>
            <path d={`M ${cx - s * 0.42} ${cy - s * 0.05} q ${-s * 0.2} ${-s * 0.2} ${-s * 0.12} ${-s * 0.38}`} fill={"none"} stroke={body}
                  strokeWidth={s * 0.08} strokeLinecap={"round"}/>
            <ellipse cx={cx - s * 0.05} cy={cy} rx={s * 0.42} ry={s * 0.2} fill={body}/>
            {[-0.32, -0.12, 0.08, 0.26].map(k => (
                <line key={k} x1={cx + s * k} y1={cy + s * 0.12} x2={cx + s * k} y2={cy + s * 0.42} stroke={body} strokeWidth={s * 0.08}
                      strokeLinecap={"round"}/>
            ))}
            <circle cx={cx + s * 0.4} cy={cy - s * 0.2} r={s * 0.2} fill={body}/>
            <path d={`M ${cx + s * 0.3} ${cy - s * 0.36} l ${-s * 0.06} ${s * 0.2} l ${s * 0.12} ${-s * 0.04} Z`} fill={"#713f12"}/>
            <circle cx={cx + s * 0.45} cy={cy - s * 0.24} r={s * 0.035} fill={"#111827"}/>
            <circle cx={cx + s * 0.6} cy={cy - s * 0.16} r={s * 0.05} fill={"#111827"}/>
            {children}
        </g>
    )
}
