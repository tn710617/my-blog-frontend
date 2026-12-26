import {animationStyle, useDemoMotion} from "../motion";

export default function Wall({x, y, w, h, riseAt, testId = "demo-wall"}) {
    const {reduced} = useDemoMotion()
    const upright = h >= w
    const brick = (upright ? w : h) * 2.2
    const joints = Math.floor((upright ? h : w) / brick)
    return (
        <g data-testid={testId} className={"demo-anim"}
           style={riseAt !== undefined && !reduced ? {...animationStyle(reduced, "demo-grow", {duration: 0.6, delay: riseAt}), transformOrigin: "bottom"} : undefined}>
            <rect x={x} y={y} width={w} height={h} rx={2} fill={"#94a3b8"}/>
            {Array.from({length: joints}, (_, index) => (upright ? (
                <line key={index} x1={x} y1={y + (index + 1) * brick} x2={x + w} y2={y + (index + 1) * brick} stroke={"#64748b"} strokeWidth={1}/>
            ) : (
                <line key={index} x1={x + (index + 1) * brick} y1={y} x2={x + (index + 1) * brick} y2={y + h} stroke={"#64748b"} strokeWidth={1}/>
            )))}
        </g>
    )
}
