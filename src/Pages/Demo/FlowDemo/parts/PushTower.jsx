export default function PushTower({cx, cy, w, h}) {
    const top = cy - h / 2
    return (
        <g fill={"none"} stroke={"#7c3aed"} strokeWidth={3} strokeLinecap={"round"}>
            <path d={`M ${cx - w * 0.3} ${top + h} L ${cx} ${top + h * 0.3} L ${cx + w * 0.3} ${top + h}`}/>
            <path d={`M ${cx - w * 0.18} ${top + h * 0.7} H ${cx + w * 0.18}`}/>
            <circle cx={cx} cy={top + h * 0.25} r={w * 0.08} fill={"#7c3aed"}/>
            <path d={`M ${cx - w * 0.25} ${top + h * 0.05} A ${w * 0.3} ${w * 0.3} 0 0 0 ${cx - w * 0.25} ${top + h * 0.45}`}/>
            <path d={`M ${cx + w * 0.25} ${top + h * 0.05} A ${w * 0.3} ${w * 0.3} 0 0 1 ${cx + w * 0.25} ${top + h * 0.45}`}/>
        </g>
    )
}
