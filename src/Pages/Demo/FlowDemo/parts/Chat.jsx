import {animationStyle, useDemoMotion} from "../motion";

const CJK = /[\u3400-\u9fff]/

export function fitLines(text, width, fontSize) {
    return wrapText(text, Math.max(1, Math.floor(width / (fontSize * (CJK.test(text) ? 1 : 0.55)))))
}

export function wrapText(text, maxChars) {
    if (text.length <= maxChars) return [text]
    if (CJK.test(text)) {
        return Array.from({length: Math.ceil(text.length / maxChars)}, (_, index) => text.slice(index * maxChars, (index + 1) * maxChars).trim())
    }
    return text.split(" ").reduce((lines, word) => {
        const last = lines[lines.length - 1]
        if (last && (last + " " + word).length <= maxChars) lines[lines.length - 1] = last + " " + word
        else lines.push(word)
        return lines
    }, [])
}

// 對話泡泡一問一答,不畫任何通訊軟體的外觀(決策 33ve4-1 第 5 點)。
export default function Chat({x, y, w, messages, fontSize, gap = fontSize * 0.8}) {
    const {reduced} = useDemoMotion()
    const lineH = fontSize * 1.3
    const pad = fontSize * 0.6
    let top = y
    return (
        <g data-testid={"demo-chat"}>
            {messages.map((message, index) => {
                const bw = message.width ?? w * 0.8
                const bx = message.side === "me" ? x + w - bw : x
                const textH = message.lines.length * lineH
                const bh = pad * 2 + textH + (message.extraH ?? 0)
                const box = {x: bx, y: top, w: bw, h: bh}
                top += bh + gap
                const mine = message.side === "me"
                return (
                    <g key={index} data-chat-message={message.side} className={"demo-anim"}
                       style={message.delay !== undefined ? animationStyle(reduced, "demo-appear", {duration: 0.3, delay: message.delay}) : undefined}>
                        <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={fontSize * 0.7} fill={mine ? "#bbf7d0" : "#f3f4f6"}
                              stroke={mine ? "#4ade80" : "#d1d5db"} strokeWidth={1}/>
                        {message.extra?.({x: box.x + pad, y: box.y + pad, w: box.w - pad * 2, h: message.extraH ?? 0})}
                        <text x={box.x + pad} y={box.y + pad + (message.extraH ?? 0)} fontSize={fontSize} fill={"#111827"}>
                            {message.lines.map((line, lineIndex) => (
                                <tspan key={lineIndex} x={box.x + pad} dy={lineIndex === 0 ? fontSize : lineH}>{line}</tspan>
                            ))}
                        </text>
                    </g>
                )
            })}
        </g>
    )
}
