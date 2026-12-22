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

export function PartLabel({x, y, text, size = 14, anchor = "middle", wrap = false, color = "#1f2937"}) {
    const at = text.indexOf("(")
    const lines = wrap && at > 0 ? [text.slice(0, at).trim(), text.slice(at)] : [text]
    return (
        <text x={x} y={y} fontSize={size} fontWeight={600} fill={color} textAnchor={anchor}>
            {lines.map((line, index) => (
                <tspan key={index} x={x} dy={index === 0 ? 0 : size * 1.2}>{line}</tspan>
            ))}
        </text>
    )
}
