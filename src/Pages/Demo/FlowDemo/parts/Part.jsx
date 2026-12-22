// 亮與暗表示誰在動;沒用到的部件變暗縮小(決策 33ve4-1 第 1、9 點)。state 是 on / dim / hidden。
export default function Part({id, state = "on", children}) {
    if (state === "hidden") return null
    const dim = state === "dim"
    return (
        <g data-part={id} data-state={state}
           style={{
               opacity: dim ? 0.28 : 1,
               transform: dim ? "scale(0.88)" : "scale(1)",
               transformBox: "fill-box",
               transformOrigin: "center",
               transition: "opacity 400ms ease, transform 400ms ease",
           }}>
            {children}
        </g>
    )
}

function splitLines(text, wrap, maxChars) {
    const at = text.indexOf("(")
    if (wrap && at > 0) return [text.slice(0, at).trim(), text.slice(at)]
    if (!maxChars || text.length <= maxChars || !text.includes(" ")) return [text]
    const middle = text.length / 2
    const spaces = [...text.matchAll(/ /g)].map(match => match.index)
    const cut = spaces.reduce((best, index) => (Math.abs(index - middle) < Math.abs(best - middle) ? index : best))
    return [text.slice(0, cut + 1), text.slice(cut + 1)]
}

export function PartLabel({x, y, text, size = 14, anchor = "middle", wrap = false, maxChars, color = "#1f2937", weight = 600}) {
    const lines = splitLines(text, wrap, maxChars)
    return (
        <text x={x} y={y} fontSize={size} fontWeight={weight} fill={color} textAnchor={anchor}>
            {lines.map((line, index) => (
                <tspan key={index} x={x} dy={index === 0 ? 0 : size * 1.2}>{line}</tspan>
            ))}
        </text>
    )
}
