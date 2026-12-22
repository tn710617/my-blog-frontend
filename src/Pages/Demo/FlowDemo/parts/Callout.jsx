import {animationStyle, useDemoMotion} from "../motion";

const TONES = {
    lose: {fill: "#fee2e2", stroke: "#dc2626", text: "#991b1b"},
    win: {fill: "#dcfce7", stroke: "#16a34a", text: "#166534"},
    info: {fill: "#e0e7ff", stroke: "#4f46e5", text: "#3730a3"},
}

export default function Callout({box, text, size, tone = "info", delay = 0, testId}) {
    const {reduced} = useDemoMotion()
    const look = TONES[tone]
    return (
        <g data-testid={testId} data-callout={tone} className={"demo-anim"}
           style={animationStyle(reduced, "demo-appear", {duration: 0.3, delay})}>
            <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={box.h / 2} fill={look.fill} stroke={look.stroke} strokeWidth={1.5}/>
            <text x={box.x + box.w / 2} y={box.y + box.h / 2} dy={"0.35em"} textAnchor={"middle"} fontSize={size}
                  fontWeight={700} fill={look.text}>{text}</text>
        </g>
    )
}
