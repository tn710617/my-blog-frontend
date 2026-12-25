export default function PersonWithPhone({cx, cy, s, away}) {
    return (
        <g data-testid={"demo-person"} data-away={away ? true : undefined}>
            {away && (
                <g data-testid={"demo-road"}>
                    <line x1={cx - s * 0.8} y1={cy + s * 0.55} x2={cx + s * 0.8} y2={cy + s * 0.55} stroke={"#9ca3af"} strokeWidth={s * 0.08}
                          strokeLinecap={"round"}/>
                    <line x1={cx - s * 0.6} y1={cy + s * 0.55} x2={cx + s * 0.6} y2={cy + s * 0.55} stroke={"#ffffff"} strokeWidth={s * 0.02}
                          strokeDasharray={`${s * 0.12} ${s * 0.1}`}/>
                    <path d={`M ${cx + s * 0.62} ${cy + s * 0.5} V ${cy + s * 0.1}`} stroke={"#92400e"} strokeWidth={s * 0.06}/>
                    <circle cx={cx + s * 0.62} cy={cy} r={s * 0.17} fill={"#86efac"}/>
                </g>
            )}
            <circle cx={cx} cy={cy - s * 0.46} r={s * 0.13} fill={"#fcd34d"} stroke={"#92400e"} strokeWidth={1.2}/>
            <path d={`M ${cx - s * 0.06} ${cy - s * 0.52} h ${s * 0.001} M ${cx + s * 0.05} ${cy - s * 0.52} h ${s * 0.001}`} stroke={"#1f2937"}
                  strokeWidth={s * 0.035} strokeLinecap={"round"}/>
            <path d={`M ${cx - s * 0.13} ${cy - s * 0.52} a ${s * 0.13} ${s * 0.11} 0 0 1 ${s * 0.26} 0`} fill={"#78350f"}/>
            <rect x={cx - s * 0.14} y={cy - s * 0.3} width={s * 0.28} height={s * 0.42} rx={s * 0.08} fill={"#f59e0b"}/>
            <path d={`M ${cx - s * 0.07} ${cy + s * 0.1} V ${cy + s * 0.5} M ${cx + s * 0.07} ${cy + s * 0.1} V ${cy + s * 0.5}`}
                  stroke={"#1e3a8a"} strokeWidth={s * 0.1} strokeLinecap={"round"}/>
            <path d={`M ${cx - s * 0.13} ${cy - s * 0.24} L ${cx - s * 0.24} ${cy + s * 0.06}`} stroke={"#f59e0b"} strokeWidth={s * 0.08}
                  strokeLinecap={"round"}/>
            <path d={`M ${cx + s * 0.13} ${cy - s * 0.24} L ${cx + s * 0.24} ${cy - s * 0.04} L ${cx + s * 0.16} ${cy - s * 0.22}`}
                  fill={"none"} stroke={"#f59e0b"} strokeWidth={s * 0.08} strokeLinecap={"round"} strokeLinejoin={"round"}/>
            <rect data-testid={"demo-person-phone"} x={cx + s * 0.1} y={cy - s * 0.38} width={s * 0.13} height={s * 0.22} rx={s * 0.03}
                  fill={"#1f2937"} stroke={"#ffffff"} strokeWidth={1}/>
            <rect x={cx + s * 0.12} y={cy - s * 0.35} width={s * 0.09} height={s * 0.15} rx={s * 0.015} fill={"#bfdbfe"}/>
        </g>
    )
}
