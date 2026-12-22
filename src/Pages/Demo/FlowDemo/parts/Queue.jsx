// 雲端排隊區:一條排隊槽,小點從隊尾排進來、從隊頭被取走(決策 33ve4-1 第 4 點)。
import {animationStyle, useDemoMotion} from "../motion";

export default function Queue({x, y, w, h, horizontal, dots = 0, sweepDelay}) {
    const {reduced} = useDemoMotion()
    const sweeping = sweepDelay !== undefined
    const length = horizontal ? w : h
    const thickness = horizontal ? h : w
    const r = Math.min(thickness * 0.22, 7)
    const gap = r * 2.6
    const fit = sweeping && reduced ? 0 : Math.min(dots, Math.floor((length - gap) / gap))
    return (
        <g data-queue-dots={sweeping ? 0 : fit}>
            <rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) / 2}
                  fill={"#ecfeff"} stroke={"#0891b2"} strokeWidth={2.5} strokeDasharray={"6 4"}/>
            {Array.from({length: fit}, (_, index) => {
                const along = length - gap * (index + 0.9)
                const cx = horizontal ? x + along : x + w / 2
                const cy = horizontal ? y + h / 2 : y + along
                return <circle key={index} cx={cx} cy={cy} r={r} fill={"#f59e0b"}
                               style={sweeping ? animationStyle(reduced, "demo-vanish", {duration: 0.4, delay: sweepDelay}) : undefined}/>
            })}
        </g>
    )
}
