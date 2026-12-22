// 通用示意的手機:沒有品牌框,只有外框與螢幕(決策 33ve4-1 第 5 點)。children 拿到螢幕的位置與大小。
export default function PhoneFrame({x, y, w, h, children}) {
    const inset = Math.max(2, w * 0.07)
    const screen = {x: x + inset, y: y + inset * 1.6, w: w - inset * 2, h: h - inset * 3.2}
    return (
        <g>
            <rect x={x} y={y} width={w} height={h} rx={w * 0.18} fill={"#1f2937"}/>
            <rect x={screen.x} y={screen.y} width={screen.w} height={screen.h} rx={w * 0.1} fill={"#ffffff"}/>
            {children?.(screen)}
        </g>
    )
}
