// 資料庫圓柱,正面是道具計數器(剩幾包 / 已匯入幾批;決策 33ve4-1 第 6 點)。
export default function Database({cx, cy, w, h, counter, fontSize = 15}) {
    const x = cx - w / 2
    const top = cy - h / 2
    const ry = h * 0.12
    return (
        <g>
            <path d={`M ${x} ${top + ry} V ${top + h - ry} A ${w / 2} ${ry} 0 0 0 ${x + w} ${top + h - ry} V ${top + ry}`}
                  fill={"#4f46e5"}/>
            <ellipse cx={cx} cy={top + ry} rx={w / 2} ry={ry} fill={"#818cf8"}/>
            {counter && (
                <text data-testid={"demo-db-counter"} x={cx} y={cy + ry / 2} dy={"0.35em"} textAnchor={"middle"}
                      fontSize={fontSize} fontWeight={700} fill={"#ffffff"}>{counter}</text>
            )}
        </g>
    )
}
