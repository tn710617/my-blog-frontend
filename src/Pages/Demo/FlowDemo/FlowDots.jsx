import {useDemoMotion} from "./motion";

// 流動機制做在共用版型:每條路徑上一顆顆小點從起點飛到終點(決策 33ve4-1 第 3、4 點)。
export default function FlowDots({paths, count = 1, duration = 1.2, stagger = 0, delay = 0, loop = true, color = "#f59e0b", r = 5}) {
    const {reduced} = useDemoMotion()
    if (reduced) return null

    return (
        <g aria-hidden={true}>
            {paths.flatMap(({from, to}, pathIndex) => Array.from({length: count}, (_, dotIndex) => {
                const dotDelay = delay + pathIndex * stagger + dotIndex * (duration / count)
                return (
                    <circle key={`${pathIndex}-${dotIndex}`} data-flow-dot={true}
                            className={"demo-anim"} cx={from[0]} cy={from[1]} r={r} fill={color}
                            style={{
                                "--demo-dx": `${to[0] - from[0]}px`,
                                "--demo-dy": `${to[1] - from[1]}px`,
                                animation: `demo-fly ${duration}s ease-in-out ${dotDelay}s ${loop ? "infinite" : 1} both`,
                            }}/>
                )
            }))}
        </g>
    )
}
