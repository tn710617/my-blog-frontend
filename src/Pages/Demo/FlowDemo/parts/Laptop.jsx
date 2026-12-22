// 通用示意的筆電:螢幕 + 底座,沒有品牌(決策 33ve4-1 第 5 點)。children 拿到螢幕的位置與大小。
export default function Laptop({x, y, w, h, children}) {
    const bezel = Math.max(4, w * 0.03)
    const screen = {x: x + bezel, y: y + bezel, w: w - bezel * 2, h: h - bezel * 2}
    const base = h * 0.09
    return (
        <g>
            <rect x={x} y={y} width={w} height={h} rx={bezel * 1.5} fill={"#1f2937"}/>
            <rect x={screen.x} y={screen.y} width={screen.w} height={screen.h} rx={bezel * 0.6} fill={"#ffffff"}/>
            <path d={`M ${x - w * 0.06} ${y + h + base} L ${x} ${y + h} H ${x + w} L ${x + w * 1.06} ${y + h + base} Z`} fill={"#4b5563"}/>
            {children?.(screen)}
        </g>
    )
}
