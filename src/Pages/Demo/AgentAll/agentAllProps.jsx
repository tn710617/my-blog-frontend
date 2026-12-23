import {animationStyle, useDemoMotion} from "../FlowDemo/motion";
import DocSheet from "../FlowDemo/parts/DocSheet";
import {PartLabel} from "../FlowDemo/parts/Part";
import "./agentAllMotion.css";


const AI_PURPLE = "#7c3aed"
const DIM_OPACITY = 0.3

export function AiMark({cx, cy, r, delay}) {
    const {reduced} = useDemoMotion()
    const inner = r * 0.38
    const d = `M ${cx} ${cy - r} L ${cx + inner} ${cy - inner} L ${cx + r} ${cy} L ${cx + inner} ${cy + inner} L ${cx} ${cy + r} L ${cx - inner} ${cy + inner} L ${cx - r} ${cy} L ${cx - inner} ${cy - inner} Z`
    return (
        <g data-ai-mark={true} className={"demo-anim"}
           style={delay !== undefined ? animationStyle(reduced, "demo-appear", {duration: 0.3, delay}) : undefined}>
            <circle cx={cx} cy={cy} r={r * 1.15} fill={"#ede9fe"}/>
            <path d={d} fill={AI_PURPLE}/>
        </g>
    )
}

// 模組圖示只用形狀區分,不放字(作品卡的圖也是這一套;決策 34ve4-1 第 12 點)。
export function ModuleIcon({kind, cx, cy, s}) {
    const stroke = {fill: "none", stroke: "#374151", strokeWidth: Math.max(1.5, s * 0.07), strokeLinecap: "round", strokeLinejoin: "round"}
    switch (kind) {
        case "qa":
            return (
                <g {...stroke}>
                    <path d={`M ${cx - s * 0.4} ${cy - s * 0.3} h ${s * 0.8} v ${s * 0.5} h ${-s * 0.45} l ${-s * 0.2} ${s * 0.2} v ${-s * 0.2} h ${-s * 0.15} Z`}/>
                </g>
            )
        case "data":
            return (
                <g {...stroke}>
                    <ellipse cx={cx} cy={cy - s * 0.25} rx={s * 0.32} ry={s * 0.1}/>
                    <path d={`M ${cx - s * 0.32} ${cy - s * 0.25} V ${cy + s * 0.25} A ${s * 0.32} ${s * 0.1} 0 0 0 ${cx + s * 0.32} ${cy + s * 0.25} V ${cy - s * 0.25}`}/>
                </g>
            )
        case "hr":
            return (
                <g {...stroke}>
                    <circle cx={cx} cy={cy - s * 0.15} r={s * 0.16}/>
                    <path d={`M ${cx - s * 0.32} ${cy + s * 0.35} a ${s * 0.32} ${s * 0.3} 0 0 1 ${s * 0.64} 0`}/>
                </g>
            )
        case "clock":
            return (
                <g {...stroke}>
                    <circle cx={cx} cy={cy} r={s * 0.34}/>
                    <path d={`M ${cx} ${cy - s * 0.2} V ${cy} L ${cx + s * 0.14} ${cy + s * 0.1}`}/>
                </g>
            )
        default:
            return <DocSheet x={cx - s * 0.26} y={cy - s * 0.34} w={s * 0.52} h={s * 0.68} kind={"receipt"}/>
    }
}

function moduleOpacity(dimmed) {
    return dimmed ? DIM_OPACITY : 1
}

export function Platform({g, modules, focus, aiOn = [], intro, label}) {
    const {reduced} = useDemoMotion()
    const {x, y, size, gap, font} = g.blocks
    return (
        <g data-testid={"demo-platform"}>
            <PartLabel x={g.name[0]} y={g.name[1]} text={label} size={g.nameFont}/>
            <rect x={g.base.x} y={g.base.y} width={g.base.w} height={g.base.h} rx={g.base.h / 2} fill={"#4f46e5"}/>
            {modules.map((module, index) => {
                const bx = x + index * (size + gap)
                const dimmed = !focus.includes(module.key)
                const dimStyle = intro && !reduced
                    ? (dimmed ? animationStyle(reduced, "aa-dim", {duration: 0.5, delay: intro.dimAt}) : undefined)
                    : {opacity: moduleOpacity(dimmed)}
                return (
                    <g key={module.key} data-module={module.key} data-emphasis={dimmed ? "dim" : "on"} style={dimStyle}>
                        <g className={"demo-anim"}
                           style={intro ? animationStyle(reduced, "demo-appear", {duration: 0.35, delay: intro.start + index * intro.every}) : undefined}>
                            <rect x={bx} y={y} width={size} height={size} rx={size * 0.18} fill={"#ffffff"} stroke={"#6366f1"}
                                  strokeWidth={dimmed ? 1.5 : 3}/>
                            <ModuleIcon kind={module.key} cx={bx + size / 2} cy={y + size / 2} s={size * 0.72}/>
                        </g>
                        <PartLabel x={bx + size / 2} y={g.moduleLabelY} text={module.label} size={font} maxChars={g.moduleMaxChars}/>
                        {aiOn.includes(module.key) && (
                            <AiMark cx={bx + size - 1} cy={y + 1} r={size * 0.17}
                                    delay={intro ? intro.marksAt + aiOn.indexOf(module.key) * 0.15 : undefined}/>
                        )}
                    </g>
                )
            })}
        </g>
    )
}

export function Decider({cx, cy, s, pressAt}) {
    const {reduced} = useDemoMotion()
    const button = {cx: cx + s * 0.5, cy: cy + s * 0.18, r: s * 0.26}
    return (
        <g data-testid={"demo-decider"} data-decider={pressAt !== undefined ? "pressed" : "ready"}>
            <circle cx={cx - s * 0.08} cy={cy - s * 0.32} r={s * 0.2} fill={"#fcd34d"} stroke={"#92400e"} strokeWidth={1.5}/>
            <path d={`M ${cx - s * 0.48} ${cy + s * 0.5} a ${s * 0.4} ${s * 0.42} 0 0 1 ${s * 0.8} 0 Z`} fill={"#f59e0b"}/>
            <path d={`M ${cx + s * 0.18} ${cy + s * 0.1} L ${button.cx - button.r * 0.6} ${button.cy}`} stroke={"#92400e"}
                  strokeWidth={s * 0.08} strokeLinecap={"round"}/>
            <g className={"demo-anim"}
               style={pressAt !== undefined ? animationStyle(reduced, "aa-press", {duration: 0.35, delay: pressAt}) : undefined}>
                <circle cx={button.cx} cy={button.cy} r={button.r} fill={"#16a34a"} stroke={"#ffffff"} strokeWidth={2}/>
                <path d={`M ${button.cx - button.r * 0.45} ${button.cy} l ${button.r * 0.3} ${button.r * 0.32} l ${button.r * 0.55} ${-button.r * 0.6}`}
                      fill={"none"} stroke={"#ffffff"} strokeWidth={button.r * 0.22} strokeLinecap={"round"} strokeLinejoin={"round"}/>
            </g>
            {pressAt !== undefined && !reduced && (
                <circle className={"demo-anim"} cx={button.cx} cy={button.cy} r={button.r} fill={"none"} stroke={"#16a34a"} strokeWidth={2}
                        style={animationStyle(reduced, "demo-tap", {duration: 0.5, delay: pressAt})}/>
            )}
        </g>
    )
}

export const deciderButton = ({cx, cy, s}) => [cx + s * 0.5, cy + s * 0.18]

export function Robot({cx, cy, s, walkFrom}) {
    const {reduced} = useDemoMotion()
    const style = walkFrom ? {...animationStyle(reduced, "aa-walk", {duration: 0.8}), "--aa-dx": `${-walkFrom}px`} : undefined
    return (
        <g data-testid={"demo-robot"} className={"demo-anim"} style={style}>
            <line x1={cx} y1={cy - s * 0.5} x2={cx} y2={cy - s * 0.62} stroke={"#475569"} strokeWidth={2}/>
            <circle cx={cx} cy={cy - s * 0.66} r={s * 0.05} fill={"#f59e0b"}/>
            <rect x={cx - s * 0.26} y={cy - s * 0.5} width={s * 0.52} height={s * 0.36} rx={s * 0.08} fill={"#94a3b8"}/>
            <circle cx={cx - s * 0.1} cy={cy - s * 0.32} r={s * 0.05} fill={"#0f172a"}/>
            <circle cx={cx + s * 0.1} cy={cy - s * 0.32} r={s * 0.05} fill={"#0f172a"}/>
            <rect x={cx - s * 0.22} y={cy - s * 0.1} width={s * 0.44} height={s * 0.42} rx={s * 0.06} fill={"#64748b"}/>
            <path d={`M ${cx + s * 0.22} ${cy} H ${cx + s * 0.48}`} stroke={"#64748b"} strokeWidth={s * 0.08} strokeLinecap={"round"}/>
            <path d={`M ${cx - s * 0.12} ${cy + s * 0.32} V ${cy + s * 0.48} M ${cx + s * 0.12} ${cy + s * 0.32} V ${cy + s * 0.48}`}
                  stroke={"#475569"} strokeWidth={s * 0.08} strokeLinecap={"round"}/>
        </g>
    )
}

export const TYPING_BEAT = 0.5

export function TypingHand({cx, cy, s}) {
    const {reduced} = useDemoMotion()
    const kbW = s * 1.4
    const kbH = s * 0.5
    const kbX = cx - kbW / 2
    const kbY = cy + s * 0.12
    const cols = 7
    const keyRows = 3
    const gap = s * 0.035
    const keyW = (kbW - gap * (cols + 1)) / cols
    const keyH = (kbH - gap * (keyRows + 1)) / keyRows
    const keyAt = (row, col) => [kbX + gap + col * (keyW + gap), kbY + gap + row * (keyH + gap)]
    const pressed = [[0, 2], [1, 4], [0, 3]]
    const palmW = s * 0.62
    const palmX = cx - palmW / 2
    const palmY = kbY - s * 0.42
    const fingerW = palmW / 4 - s * 0.02
    return (
        <g data-testid={"demo-typing-hand"}>
            <rect x={kbX} y={kbY} width={kbW} height={kbH} rx={s * 0.06} fill={"#475569"}/>
            {Array.from({length: keyRows}, (_, row) => Array.from({length: cols}, (_, col) => {
                const [x, y] = keyAt(row, col)
                return <rect key={`${row}-${col}`} x={x} y={y} width={keyW} height={keyH} rx={s * 0.02} fill={"#e2e8f0"}/>
            }))}
            {pressed.map(([row, col], index) => {
                const [x, y] = keyAt(row, col)
                return (
                    <rect key={`lit-${index}`} data-typing-key={true} className={"demo-anim"} x={x} y={y} width={keyW} height={keyH} rx={s * 0.02}
                          fill={"#4f46e5"} opacity={0}
                          style={animationStyle(reduced, "aa-key", {duration: TYPING_BEAT * pressed.length, delay: TYPING_BEAT * index, repeat: Infinity, easing: "linear"})}/>
                )
            })}
            <g className={"demo-anim"}
               style={animationStyle(reduced, "aa-tap", {duration: TYPING_BEAT, repeat: Infinity, easing: "ease-in-out"})}>
                <rect x={cx - palmW * 0.42} y={palmY - s * 0.22} width={palmW * 0.84} height={s * 0.26} rx={s * 0.04} fill={"#60a5fa"}/>
                <rect x={palmX} y={palmY} width={palmW} height={s * 0.3} rx={s * 0.12} fill={"#fcd34d"} stroke={"#92400e"} strokeWidth={1}/>
                {[0, 1, 2, 3].map(index => (
                    <rect key={index} x={palmX + s * 0.01 + index * (fingerW + s * 0.02)} y={palmY + s * 0.18}
                          width={fingerW} height={s * (index === 1 || index === 2 ? 0.3 : 0.25)} rx={fingerW / 2}
                          fill={"#fcd34d"} stroke={"#92400e"} strokeWidth={1}/>
                ))}
            </g>
        </g>
    )
}

function CheckBadge({cx, cy, r, delay, testId}) {
    const {reduced} = useDemoMotion()
    return (
        <g data-testid={testId} className={"demo-anim"}
           style={delay !== undefined ? animationStyle(reduced, "demo-appear", {duration: 0.3, delay}) : undefined}>
            <circle cx={cx} cy={cy} r={r} fill={"#16a34a"}/>
            <path d={`M ${cx - r * 0.45} ${cy} l ${r * 0.3} ${r * 0.32} l ${r * 0.55} ${-r * 0.6}`} fill={"none"} stroke={"#ffffff"}
                  strokeWidth={r * 0.22} strokeLinecap={"round"} strokeLinejoin={"round"}/>
        </g>
    )
}

const TYPING_CHARS = 6

function typingStyle(reduced, name, extra) {
    const style = animationStyle(reduced, name, {
        duration: TYPING_BEAT * TYPING_CHARS / 0.8, repeat: Infinity, easing: `steps(${TYPING_CHARS}, end)`,
    })
    return style && {...style, ...extra}
}

// 通用的 ERP 視窗:標題列寫部件名、一格登入、三格欄位;沒有品牌(決策 33ve4-1 第 5 點)。
export function ErpWindow({box, mode = "idle", title, loginLabel, font, steps}) {
    const {reduced} = useDemoMotion()
    const bar = font * 1.7
    const rowH = (box.h - bar) / 4
    const rowX = box.x + box.w * 0.08
    const rowW = box.w * 0.62
    const rows = [0, 1, 2]
    const filledAt = (index) => {
        if (mode === "robot") return steps.fields[index]
        if (mode === "manual") return index === 0 ? null : undefined
        return undefined
    }
    return (
        <g data-testid={"demo-erp"} data-erp={mode}>
            <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={6} fill={"#f8fafc"} stroke={"#64748b"} strokeWidth={1.5}/>
            <rect x={box.x} y={box.y} width={box.w} height={bar} rx={6} fill={"#64748b"}/>
            {[0, 1, 2].map(index => <circle key={index} cx={box.x + font * (0.8 + index * 0.8)} cy={box.y + bar / 2} r={font * 0.22} fill={"#e2e8f0"}/>)}
            <text x={box.x + font * 3.2} y={box.y + bar / 2} dy={"0.35em"} fontSize={font} fontWeight={700} fill={"#ffffff"}>{title}</text>
            <g data-erp-login={true}>
                <text x={rowX} y={box.y + bar + rowH / 2} dy={"0.35em"} fontSize={font * 0.9} fontWeight={600} fill={"#334155"}>{loginLabel}</text>
                <rect x={rowX + rowW * 0.5} y={box.y + bar + rowH * 0.2} width={rowW * 0.5} height={rowH * 0.6} rx={3} fill={"#ffffff"} stroke={"#cbd5e1"}/>
                {mode === "robot" && (
                    <CheckBadge cx={rowX + rowW + rowH * 0.45} cy={box.y + bar + rowH / 2} r={rowH * 0.3} delay={steps.login}/>
                )}
            </g>
            {rows.map(index => {
                const top = box.y + bar + rowH * (index + 1)
                const at = filledAt(index)
                return (
                    <g key={index}>
                        <rect x={rowX} y={top + rowH * 0.2} width={rowW} height={rowH * 0.6} rx={3} fill={"#ffffff"} stroke={"#cbd5e1"}/>
                        {at !== undefined && (
                            <rect data-erp-filled={true} className={"demo-anim"} x={rowX + 2} y={top + rowH * 0.2 + 2} width={rowW * 0.7} height={rowH * 0.6 - 4}
                                  rx={2} fill={"#94a3b8"}
                                  style={at !== null ? animationStyle(reduced, "demo-appear", {duration: 0.25, delay: at}) : undefined}/>
                        )}
                        {mode === "manual" && index === 1 && (
                            <g data-erp-typing={true}>
                                <rect className={"demo-anim"} x={rowX + 2} y={top + rowH * 0.2 + 2} width={rowW * 0.7} height={rowH * 0.6 - 4} rx={2}
                                      fill={"#94a3b8"}
                                      style={typingStyle(reduced, "aa-type", {transformOrigin: "left center"})}/>
                                <rect className={"demo-anim"} x={rowX + 2 + rowW * 0.7} y={top + rowH * 0.28} width={1.5} height={rowH * 0.44} fill={"#0f172a"}
                                      style={typingStyle(reduced, "aa-caret", {"--aa-dx": `${-rowW * 0.7}px`})}/>
                            </g>
                        )}
                    </g>
                )
            })}
            {mode === "robot" && (
                <CheckBadge testId={"demo-erp-done"} cx={box.x + box.w * 0.86} cy={box.y + bar + rowH * 2.5} r={Math.min(rowH * 0.9, box.w * 0.1)}
                            delay={steps.done}/>
            )}
        </g>
    )
}

export function ReviewScreen({screen, labels, font, timing}) {
    const {reduced} = useDemoMotion()
    const pad = screen.w * 0.04
    const colW = (screen.w - pad * 3) / 2
    const head = font * 1.8
    const buttonH = font * 2
    const rowsTop = screen.y + pad + head
    const rowH = (screen.h - pad * 3 - head - buttonH) / 3
    const cols = [screen.x + pad, screen.x + pad * 2 + colW]
    const diff = [0, 1]
    const original = "#e5e7eb"
    const suggested = "#ddd6fe"
    const bar = (cx, index, fill, style, extra = {}) => (
        <rect key={`${cx}-${index}-${fill}`} className={"demo-anim"} x={cx + colW * 0.36} y={rowsTop + rowH * index + rowH * 0.2}
              width={colW * 0.56} height={rowH * 0.6} rx={2} fill={fill} style={style} {...extra}/>
    )
    const buttonY = screen.y + screen.h - pad - buttonH
    return (
        <g data-testid={"demo-review"}>
            {cols.map((cx, col) => (
                <g key={col}>
                    <text x={cx} y={screen.y + pad + head / 2} dy={"0.35em"} fontSize={font} fontWeight={700}
                          fill={col === 0 ? "#374151" : AI_PURPLE}>{col === 0 ? labels.original : labels.suggested}</text>
                    {[0, 1, 2].map(index => (
                        <g key={index}>
                            {diff.includes(index) && (
                                <rect x={cx - 2} y={rowsTop + rowH * index + 1} width={colW + 4} height={rowH - 2} rx={3} fill={"#fef3c7"}/>
                            )}
                            <text x={cx + 2} y={rowsTop + rowH * index + rowH / 2} dy={"0.35em"} fontSize={font * 0.9} fill={"#4b5563"}>
                                {labels.rows[index]}
                            </text>
                        </g>
                    ))}
                </g>
            ))}
            {[0, 1, 2].map(index => bar(cols[1], index, diff.includes(index) ? suggested : original))}
            {[0, 1, 2].map(index => {
                if (!diff.includes(index)) return bar(cols[0], index, original)
                return (
                    <g key={`left-${index}`} data-review-row={index} data-review-applied={true}>
                        {!reduced && bar(cols[0], index, original, animationStyle(reduced, "demo-vanish", {duration: 0.2, delay: timing.apply + 0.2}))}
                        {bar(cols[0], index, suggested, animationStyle(reduced, "demo-appear", {duration: 0.3, delay: timing.apply + 0.2}))}
                    </g>
                )
            })}
            <g data-testid={"demo-apply"}>
                <rect x={cols[1]} y={buttonY} width={colW} height={buttonH} rx={buttonH / 2} fill={"#ffffff"} stroke={AI_PURPLE} strokeWidth={1.5}/>
                <text x={cols[1] + colW / 2} y={buttonY + buttonH / 2} dy={"0.35em"} textAnchor={"middle"} fontSize={font} fontWeight={700}
                      fill={AI_PURPLE}>{labels.apply}</text>
                {!reduced && (
                    <circle className={"demo-anim"} cx={cols[1] + colW / 2} cy={buttonY + buttonH / 2} r={buttonH * 0.6} fill={"none"}
                            stroke={AI_PURPLE} strokeWidth={2} style={animationStyle(reduced, "demo-tap", {duration: 0.5, delay: timing.apply})}/>
                )}
            </g>
            <g data-testid={"demo-approve"}>
                <rect x={cols[0]} y={buttonY} width={colW} height={buttonH} rx={buttonH / 2} fill={"#16a34a"}/>
                <text x={cols[0] + colW / 2} y={buttonY + buttonH / 2} dy={"0.35em"} textAnchor={"middle"} fontSize={font} fontWeight={700}
                      fill={"#ffffff"}>{labels.approve}</text>
                <CheckBadge testId={"demo-approved"} cx={cols[0] + colW} cy={buttonY} r={buttonH * 0.42} delay={timing.approved}/>
            </g>
        </g>
    )
}

export const approveButtonCenter = ({screen, font}) => {
    const pad = screen.w * 0.04
    const colW = (screen.w - pad * 3) / 2
    const buttonH = font * 2
    return [screen.x + pad + colW / 2, screen.y + screen.h - pad - buttonH / 2]
}

export function ReceiptStack({screen}) {
    const {reduced} = useDemoMotion()
    const w = Math.min(screen.w * 0.3, screen.h * 0.6)
    const h = w * 1.3
    const x = screen.x + screen.w * 0.22
    const y = screen.y + (screen.h - h) / 2
    return (
        <g data-testid={"demo-receipt-stack"}>
            {[2, 1].map(index => (
                <DocSheet key={index} x={x + index * 4} y={y - index * 4} w={w} h={h} kind={"receipt"}/>
            ))}
            <g className={"demo-anim"}
               style={reduced ? undefined : {...animationStyle(reduced, "aa-flip", {duration: 1.4, repeat: Infinity, easing: "ease-in-out"}), "--aa-dx": `${w * 1.4}px`}}>
                <DocSheet x={x} y={y} w={w} h={h} kind={"receipt"}/>
            </g>
        </g>
    )
}
