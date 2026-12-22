import {animationStyle, useDemoMotion} from "../motion";

const LOOKS = {
    normal: {fill: "#eef2ff", stroke: "#4f46e5", slot: "#c7d2fe", led: "#22c55e"},
    overloaded: {fill: "#fee2e2", stroke: "#dc2626", slot: "#f87171", led: "#dc2626"},
}

export default function Server({cx, cy, w, h, state = "normal", badge, badgeDelay = 0}) {
    const {reduced} = useDemoMotion()
    const look = LOOKS[state] ?? LOOKS.normal
    const x = cx - w / 2
    const y = cy - h / 2
    const slotH = h / 5
    const shaking = state === "overloaded"
    return (
        <g data-server-state={state}>
            <g className={"demo-anim"} style={shaking ? animationStyle(reduced, "demo-shake", {duration: 0.35, repeat: Infinity, easing: "linear"}) : undefined}>
                <rect x={x} y={y} width={w} height={h} rx={8} fill={look.fill} stroke={look.stroke} strokeWidth={2.5}/>
                {[0, 1, 2].map(row => (
                    <g key={row}>
                        <rect x={x + w * 0.1} y={y + slotH * (0.7 + row * 1.35)} width={w * 0.62} height={slotH}
                              rx={2} fill={look.slot}/>
                        <circle cx={x + w * 0.84} cy={y + slotH * (1.2 + row * 1.35)} r={Math.min(4, slotH / 2.5)} fill={look.led}/>
                    </g>
                ))}
            </g>
            {badge && (
                <g data-badge={badge} className={"demo-anim"}
                   style={animationStyle(reduced, "demo-appear", {duration: 0.3, delay: badgeDelay})}>
                    <circle cx={x + w} cy={y} r={Math.max(11, h * 0.2)} fill={badge === "win" ? "#16a34a" : "#dc2626"}/>
                    <text x={x + w} y={y} dy={"0.35em"} textAnchor={"middle"} fontSize={Math.max(13, h * 0.24)}
                          fontWeight={700} fill={"#ffffff"}>{badge === "win" ? "✓" : "✕"}</text>
                </g>
            )}
        </g>
    )
}
