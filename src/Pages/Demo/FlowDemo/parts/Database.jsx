import {animationStyle, useDemoMotion} from "../motion";

function CounterText({cx, cy, lines, fontSize, style, testId}) {
    const top = cy - ((lines.length - 1) * fontSize * 1.2) / 2
    return (
        <text data-testid={testId} x={cx} y={top} dy={"0.35em"} textAnchor={"middle"} fontSize={fontSize} fontWeight={700}
              fill={"#ffffff"} className={style ? "demo-anim" : undefined} style={style}>
            {lines.map((line, index) => <tspan key={index} x={cx} dy={index === 0 ? "0.35em" : fontSize * 1.2}>{line}</tspan>)}
        </text>
    )
}

// 資料庫圓柱,正面是道具計數器(剩幾包 / 已匯入幾批;決策 33ve4-1 第 6 點)。
// counterBefore 給了就先顯示它、swapDelay 秒後換成 counter;減少動態時直接顯示 counter(決策 33ve4-1 第 4 點)。
export default function Database({cx, cy, w, h, counter, counterBefore, swapDelay = 0, fontSize = 15}) {
    const {reduced} = useDemoMotion()
    const x = cx - w / 2
    const top = cy - h / 2
    const ry = h * 0.12
    const lines = (value) => (Array.isArray(value) ? value : [value])
    const textY = cy + ry / 2
    return (
        <g>
            <path d={`M ${x} ${top + ry} V ${top + h - ry} A ${w / 2} ${ry} 0 0 0 ${x + w} ${top + h - ry} V ${top + ry}`}
                  fill={"#4f46e5"}/>
            <ellipse cx={cx} cy={top + ry} rx={w / 2} ry={ry} fill={"#818cf8"}/>
            {counterBefore && !reduced && (
                <CounterText cx={cx} cy={textY} lines={lines(counterBefore)} fontSize={fontSize}
                             style={animationStyle(reduced, "demo-vanish", {duration: 0.2, delay: swapDelay})}/>
            )}
            {counter && (
                <CounterText testId={"demo-db-counter"} cx={cx} cy={textY} lines={lines(counter)} fontSize={fontSize}
                             style={counterBefore ? animationStyle(reduced, "demo-appear", {duration: 0.3, delay: swapDelay}) : undefined}/>
            )}
        </g>
    )
}
