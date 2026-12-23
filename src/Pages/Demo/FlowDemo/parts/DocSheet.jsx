// 一張紙:收據(下緣鋸齒)或一般文件;上面只畫幾條灰線,不放內容(決策 33ve4-1 第 5 點)。
export default function DocSheet({x, y, w, h, kind = "paper", testId}) {
    const teeth = 6
    const tooth = w / teeth
    const edge = kind === "receipt"
        ? Array.from({length: teeth}, (_, index) => `l ${-tooth / 2} ${tooth * 0.45} l ${-tooth / 2} ${-tooth * 0.45}`).join(" ")
        : `H ${x}`
    const bottom = kind === "receipt" ? y + h - tooth * 0.45 : y + h
    return (
        <g data-testid={testId} data-doc={kind}>
            <path d={`M ${x} ${y} H ${x + w} V ${bottom} ${edge} Z`} fill={"#ffffff"} stroke={"#9ca3af"} strokeWidth={1.2}
                  strokeLinejoin={"round"}/>
            {[0.18, 0.36, 0.54].map((top, index) => (
                <rect key={top} x={x + w * 0.16} y={y + h * top} width={w * [0.68, 0.5, 0.6][index]} height={Math.max(1.5, h * 0.06)}
                      rx={1} fill={"#d1d5db"}/>
            ))}
            {kind === "receipt" && (
                <rect x={x + w * 0.5} y={y + h * 0.7} width={w * 0.34} height={Math.max(2, h * 0.08)} rx={1} fill={"#6b7280"}/>
            )}
        </g>
    )
}
