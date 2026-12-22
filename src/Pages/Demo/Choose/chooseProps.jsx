import PhoneFrame from "../FlowDemo/parts/PhoneFrame";
import {animationStyle, useDemoMotion} from "../FlowDemo/motion";

// Choose 專屬的畫面內容:手機與後台一律通用示意,不照 Choose 真實 App(決策 33ve4-1 第 5 點)。

export function RedPacket({cx, cy, size}) {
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

function AppLines({screen}) {
    return (
        <g fill={"#e5e7eb"}>
            {[0.18, 0.4, 0.62].map((top, index) => (
                <rect key={top} x={screen.x + screen.w * 0.15} y={screen.y + screen.h * top}
                      width={screen.w * [0.7, 0.5, 0.6][index]} height={screen.h * 0.12} rx={2}/>
            ))}
        </g>
    )
}

export function ParticipantPhone({box, screenKind, packetDelay}) {
    const {reduced} = useDemoMotion()
    return (
        <PhoneFrame {...box}>
            {(screen) => {
                const cx = screen.x + screen.w / 2
                const cy = screen.y + screen.h / 2
                if (screenKind === "app") return <AppLines screen={screen}/>
                return (
                    <g>
                        {packetDelay !== undefined && !reduced && <AppLines screen={screen}/>}
                        <g data-phone-screen={"packet"} className={"demo-anim"}
                           style={packetDelay !== undefined ? animationStyle(reduced, "demo-appear", {duration: 0.3, delay: packetDelay}) : undefined}>
                            <rect x={screen.x} y={screen.y} width={screen.w} height={screen.h} fill={"#ffffff"}/>
                            {screenKind === "tapping" && (
                                <circle className={"demo-anim"} cx={cx} cy={cy} r={screen.w * 0.42} fill={"none"}
                                        stroke={"#f87171"} strokeWidth={2}
                                        style={animationStyle(reduced, "demo-tap", {duration: 0.5, repeat: Infinity})}/>
                            )}
                            <RedPacket cx={cx} cy={cy} size={screen.h * 0.5}/>
                        </g>
                    </g>
                )
            }}
        </PhoneFrame>
    )
}

export function HostPhone({box, orientation, startLabel}) {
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

export function AppIcons({points, size}) {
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

// 伺服器旁依序打上的勾(劇本 A6 的「重查三件事」改用畫面表現,決策 33ve4-1 第 7 點)。
export function Checklist({x, y, gap, size, items, delays}) {
    const {reduced} = useDemoMotion()
    return (
        <g data-testid={"demo-checklist"}>
            {items.map((item, index) => (
                <g key={item} data-check={true} className={"demo-anim"}
                   style={animationStyle(reduced, "demo-appear", {duration: 0.25, delay: delays[index]})}>
                    <text x={x} y={y + gap * index} fontSize={size} fontWeight={700} fill={"#15803d"}>
                        ✓ <tspan fill={"#1f2937"} fontWeight={600}>{item}</tspan>
                    </text>
                </g>
            ))}
        </g>
    )
}

export function RangeRuler({x1, x2, y, size, floor, cap, markAt = 0.62, delay}) {
    const {reduced} = useDemoMotion()
    const markX = x1 + (x2 - x1) * markAt
    return (
        <g data-testid={"demo-range-ruler"}>
            <line x1={x1} y1={y} x2={x2} y2={y} stroke={"#9ca3af"} strokeWidth={4} strokeLinecap={"round"}/>
            <line x1={x1} y1={y - 6} x2={x1} y2={y + 6} stroke={"#4b5563"} strokeWidth={2}/>
            <line x1={x2} y1={y - 6} x2={x2} y2={y + 6} stroke={"#4b5563"} strokeWidth={2}/>
            <text x={x1} y={y + size + 6} fontSize={size} fill={"#374151"} textAnchor={"start"}>{floor}</text>
            <text x={x2} y={y + size + 6} fontSize={size} fill={"#374151"} textAnchor={"end"}>{cap}</text>
            <g className={"demo-anim"} style={animationStyle(reduced, "demo-appear", {duration: 0.3, delay})}>
                <RedPacket cx={markX} cy={y - size * 0.9} size={size * 1.3}/>
            </g>
        </g>
    )
}

function Lock({x, y, size, open}) {
    return (
        <g data-lock={open ? "open" : "closed"}>
            <path d={open
                ? `M ${x - size * 0.25} ${y} V ${y - size * 0.35} a ${size * 0.25} ${size * 0.25} 0 0 1 ${size * 0.5} 0`
                : `M ${x - size * 0.25} ${y} V ${y - size * 0.25} a ${size * 0.25} ${size * 0.25} 0 0 1 ${size * 0.5} 0 V ${y}`}
                  fill={"none"} stroke={"#374151"} strokeWidth={size * 0.1}/>
            <rect x={x - size * 0.35} y={y} width={size * 0.7} height={size * 0.5} rx={size * 0.08} fill={"#374151"}/>
        </g>
    )
}

export function ConsoleScreen({screen, state, size, importLabel, gotItLabel, gotItDelay}) {
    const {reduced} = useDemoMotion()
    const bw = screen.w * 0.42
    const bh = screen.h * 0.22
    const bx = screen.x + screen.w * 0.08
    const by = screen.y + screen.h * 0.66
    const locked = state === "got" || state === "locked"
    const cy = screen.y + screen.h * 0.36
    const r = screen.h * 0.13
    return (
        <g data-console={state}>
            <g fill={"#e5e7eb"}>
                <rect x={bx} y={screen.y + screen.h * 0.12} width={screen.w * 0.4} height={screen.h * 0.08} rx={2}/>
                <rect x={bx} y={screen.y + screen.h * 0.28} width={screen.w * 0.3} height={screen.h * 0.08} rx={2}/>
            </g>
            <rect x={bx} y={by} width={bw} height={bh} rx={bh / 2} fill={locked ? "#d1d5db" : "#4f46e5"}/>
            <text x={bx + bw / 2} y={by + bh / 2} dy={"0.35em"} textAnchor={"middle"} fontSize={size} fontWeight={700}
                  fill={locked ? "#6b7280" : "#ffffff"}>{importLabel}</text>
            {(locked || state === "unlocked") && <Lock x={bx + bw + size * 1.2} y={by + bh * 0.45} size={bh * 0.9} open={!locked}/>}
            {state === "waiting" && (
                <g data-testid={"demo-waiting"}>
                    <circle className={"demo-anim"} cx={screen.x + screen.w * 0.62} cy={cy} r={r} fill={"none"} stroke={"#6366f1"}
                            strokeWidth={r * 0.3} strokeDasharray={`${r * 4} ${r * 2.3}`}
                            style={animationStyle(reduced, "demo-spin", {duration: 1, repeat: Infinity, easing: "linear"})}/>
                    <circle cx={screen.x + screen.w * 0.84} cy={cy} r={r} fill={"#ffffff"} stroke={"#374151"} strokeWidth={r * 0.18}/>
                    <g className={"demo-anim"} style={animationStyle(reduced, "demo-spin", {duration: 3, repeat: Infinity, easing: "linear"})}>
                        <circle cx={screen.x + screen.w * 0.84} cy={cy} r={r} fill={"none"}/>
                        <line x1={screen.x + screen.w * 0.84} y1={cy} x2={screen.x + screen.w * 0.84} y2={cy - r * 0.75}
                              stroke={"#dc2626"} strokeWidth={r * 0.18} strokeLinecap={"round"}/>
                    </g>
                </g>
            )}
            {state === "got" && (
                <g data-testid={"demo-got-it"} className={"demo-anim"}
                   style={animationStyle(reduced, "demo-appear", {duration: 0.3, delay: gotItDelay})}>
                    <text x={screen.x + screen.w * 0.62} y={cy} dy={"0.35em"} fontSize={size * 1.1} fontWeight={700} fill={"#15803d"}>
                        ✓ {gotItLabel}
                    </text>
                </g>
            )}
        </g>
    )
}

export function ExcelIcon({cx, cy, w, h}) {
    const x = cx - w / 2
    const y = cy - h / 2
    return (
        <g data-testid={"demo-excel"}>
            <rect x={x} y={y} width={w} height={h} rx={3} fill={"#ffffff"} stroke={"#15803d"} strokeWidth={2}/>
            <rect x={x} y={y} width={w} height={h * 0.16} fill={"#16a34a"}/>
            {[0.32, 0.48, 0.64, 0.8].map(top => (
                <line key={top} x1={x + w * 0.12} y1={y + h * top} x2={x + w * 0.88} y2={y + h * top} stroke={"#86efac"} strokeWidth={2}/>
            ))}
        </g>
    )
}

export function PhotosIcon({cx, cy, w, h}) {
    return (
        <g data-testid={"demo-photos"}>
            {[2, 1, 0].map(offset => {
                const x = cx - w / 2 + offset * w * 0.08
                const y = cy - h / 2 - offset * h * 0.1
                return (
                    <g key={offset}>
                        <rect x={x} y={y} width={w * 0.84} height={h * 0.8} rx={3} fill={"#ffffff"} stroke={"#0ea5e9"} strokeWidth={1.5}/>
                        <circle cx={x + w * 0.3} cy={y + h * 0.3} r={h * 0.1} fill={"#fbbf24"}/>
                        <path d={`M ${x + w * 0.08} ${y + h * 0.7} L ${x + w * 0.35} ${y + h * 0.42} L ${x + w * 0.6} ${y + h * 0.7} Z`} fill={"#38bdf8"}/>
                    </g>
                )
            })}
        </g>
    )
}

// 錯誤清單:有錯的那一張照片跳過、列在這裡,其餘照常匯入(劇本 B5 改用畫面表現,決策 33ve4-1 第 7 點)。
export function ErrorList({x, y, w, h, size, title, badDelay}) {
    const {reduced} = useDemoMotion()
    const rowH = (h - size * 1.8) / 3
    return (
        <g data-testid={"demo-error-list"}>
            <rect x={x} y={y} width={w} height={h} rx={6} fill={"#ffffff"} stroke={"#9ca3af"} strokeWidth={1.5}/>
            <text x={x + 8} y={y + size * 1.2} fontSize={size} fontWeight={700} fill={"#374151"}>{title}</text>
            <g data-error-row={true} className={"demo-anim"} style={animationStyle(reduced, "demo-appear", {duration: 0.3, delay: badDelay})}>
                <text x={x + 8} y={y + size * 1.8 + rowH * 0.7} fontSize={size} fontWeight={700} fill={"#dc2626"}>✕</text>
                <rect x={x + 8 + size * 1.2} y={y + size * 1.8 + rowH * 0.3} width={w * 0.55} height={rowH * 0.5} rx={2} fill={"#fecaca"}/>
            </g>
        </g>
    )
}

export function LoginPhone({box, size, labels}) {
    return (
        <PhoneFrame {...box}>
            {(screen) => {
                const bw = screen.w * 0.84
                const bh = Math.min(screen.h * 0.17, size * 2.1)
                const gap = (screen.h - bh * labels.length) / (labels.length + 1)
                return (
                    <g data-testid={"demo-login"}>
                        {labels.map((label, index) => {
                            const by = screen.y + gap + index * (bh + gap)
                            return (
                                <g key={label}>
                                    <rect x={screen.x + (screen.w - bw) / 2} y={by} width={bw} height={bh} rx={bh / 2}
                                          fill={"#ffffff"} stroke={"#6b7280"} strokeWidth={1.2}/>
                                    <text x={screen.x + screen.w / 2} y={by + bh / 2} dy={"0.35em"} textAnchor={"middle"}
                                          fontSize={size} fontWeight={600} fill={"#1f2937"}>{label}</text>
                                </g>
                            )
                        })}
                    </g>
                )
            }}
        </PhoneFrame>
    )
}
