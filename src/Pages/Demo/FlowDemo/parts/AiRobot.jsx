const CJK = /[\u3400-\u9fff]/

// 三種顏色代表三家 AI;顏色不同就是不同家,不畫任何廠牌標誌(決策 35ve4-1 第 4、8 點)。
export const AI_COLORS = {
    blue: {body: "#3b82f6", dark: "#1d4ed8", face: "#dbeafe"},
    orange: {body: "#f97316", dark: "#c2410c", face: "#ffedd5"},
    green: {body: "#22c55e", dark: "#15803d", face: "#dcfce7"},
    gray: {body: "#9ca3af", dark: "#4b5563", face: "#f3f4f6"},
}

export default function AiRobot({cx, cy, s, color = "blue", sign, signFont = s * 0.2, testId}) {
    const look = AI_COLORS[color] ?? AI_COLORS.blue
    const headR = s * 0.26
    const headY = cy - s * 0.2
    const signLines = sign ? String(sign).split("\n") : []
    const longest = signLines.reduce((max, line) => Math.max(max, line.length * (CJK.test(line) ? 1 : 0.58)), 0)
    const signW = signFont * (longest + 1.4)
    const signH = signFont * (signLines.length * 1.2 + 0.7)
    const signY = headY - headR - s * 0.2 - signH
    return (
        <g data-testid={testId} data-robot-color={color}>
            {sign && (
                <g data-robot-sign={true}>
                    <line x1={cx} y1={signY + signH} x2={cx} y2={headY - headR - s * 0.12} stroke={"#6b7280"} strokeWidth={1.2}/>
                    <rect x={cx - signW / 2} y={signY} width={signW} height={signH} rx={signFont * 0.35} fill={"#ffffff"}
                          stroke={look.dark} strokeWidth={1.4}/>
                    <text x={cx} y={signY + signFont * 0.35} textAnchor={"middle"} fontSize={signFont} fontWeight={700} fill={"#1f2937"}>
                        {signLines.map((line, index) => <tspan key={index} x={cx} dy={signFont * (index === 0 ? 1 : 1.2)}>{line}</tspan>)}
                    </text>
                </g>
            )}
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
