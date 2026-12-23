const CJK = /[\u3400-\u9fff]/

// 三種顏色代表三家 AI;顏色不同就是不同家,不畫任何廠牌標誌(決策 35ve4-1 第 4、8 點)。
export const AI_COLORS = {
    blue: {body: "#3b82f6", dark: "#1d4ed8", face: "#dbeafe"},
    orange: {body: "#f97316", dark: "#c2410c", face: "#ffedd5"},
    green: {body: "#22c55e", dark: "#15803d", face: "#dcfce7"},
    gray: {body: "#9ca3af", dark: "#4b5563", face: "#f3f4f6"},
}

// 頭上那塊小牌子;單獨畫是為了讓場景在同一個機器人頭上換牌子(決策 36ve4-1 第 2 點)。
export function RobotSign({cx, cy, s, color = "blue", text, font = s * 0.2, place = "above", className, style, testId}) {
    const look = AI_COLORS[color] ?? AI_COLORS.blue
    const headR = s * 0.26
    const headY = cy - s * 0.2
    const lines = String(text).split("\n")
    const longest = lines.reduce((max, line) => Math.max(max, [...line].reduce((sum, char) => sum + (CJK.test(char) ? 1 : 0.58), 0)), 0)
    const w = font * (longest + 1.4)
    const h = font * (lines.length * 1.2 + 0.7)
    const left = place === "left"
    const midX = left ? cx - s * 0.4 - w / 2 : cx
    const y = left ? cy - h / 2 : headY - headR - s * 0.2 - h
    return (
        <g data-robot-sign={text} data-sign-place={place} data-testid={testId} className={className} style={style}>
            {left
                ? <line x1={midX + w / 2} y1={cy} x2={cx - s * 0.24} y2={cy} stroke={"#6b7280"} strokeWidth={1.2}/>
                : <line x1={cx} y1={y + h} x2={cx} y2={headY - headR - s * 0.12} stroke={"#6b7280"} strokeWidth={1.2}/>}
            <rect x={midX - w / 2} y={y} width={w} height={h} rx={font * 0.35} fill={"#ffffff"} stroke={look.dark} strokeWidth={1.4}/>
            <text x={midX} y={y + font * 0.35} textAnchor={"middle"} fontSize={font} fontWeight={700} fill={"#1f2937"}>
                {lines.map((line, index) => <tspan key={index} x={midX} dy={font * (index === 0 ? 1 : 1.2)}>{line}</tspan>)}
            </text>
        </g>
    )
}

export default function AiRobot({cx, cy, s, color = "blue", sign, signFont = s * 0.2, testId}) {
    const look = AI_COLORS[color] ?? AI_COLORS.blue
    const headR = s * 0.26
    const headY = cy - s * 0.2
    return (
        <g data-testid={testId} data-robot-color={color}>
            {sign && <RobotSign cx={cx} cy={cy} s={s} color={color} text={sign} font={signFont}/>}
            <line x1={cx} y1={headY - headR} x2={cx} y2={headY - headR - s * 0.1} stroke={look.dark} strokeWidth={Math.max(1.5, s * 0.03)}/>
            <circle cx={cx} cy={headY - headR - s * 0.12} r={s * 0.045} fill={look.body}/>
            <circle cx={cx} cy={headY} r={headR} fill={look.body}/>
            <rect x={cx - headR * 0.72} y={headY - headR * 0.42} width={headR * 1.44} height={headR * 0.84} rx={headR * 0.4} fill={look.face}/>
            <circle cx={cx - headR * 0.32} cy={headY} r={s * 0.04} fill={"#0f172a"}/>
            <circle cx={cx + headR * 0.32} cy={headY} r={s * 0.04} fill={"#0f172a"}/>
            <rect x={cx - s * 0.2} y={cy + s * 0.08} width={s * 0.4} height={s * 0.34} rx={s * 0.08} fill={look.body}/>
            <path d={`M ${cx - s * 0.2} ${cy + s * 0.16} l ${-s * 0.12} ${s * 0.14} M ${cx + s * 0.2} ${cy + s * 0.16} l ${s * 0.12} ${s * 0.14}`}
                  stroke={look.dark} strokeWidth={s * 0.07} strokeLinecap={"round"}/>
            <path d={`M ${cx - s * 0.1} ${cy + s * 0.42} V ${cy + s * 0.5} M ${cx + s * 0.1} ${cy + s * 0.42} V ${cy + s * 0.5}`}
                  stroke={look.dark} strokeWidth={s * 0.07} strokeLinecap={"round"}/>
        </g>
    )
}
