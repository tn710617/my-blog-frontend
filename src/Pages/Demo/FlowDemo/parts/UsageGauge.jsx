import {useDemoMotion} from "../motion";

export default function UsageGauge({x, y, w, h, fill, from, at = 0, duration = 1, measure = "remaining", testId}) {
    const {reduced} = useDemoMotion()
    const left = measure === "used" ? 1 - fill : fill
    const color = left <= 0.2 ? "#dc2626" : left <= 0.5 ? "#f59e0b" : "#22c55e"
    const animated = from !== undefined && !reduced
    return (
        <g data-testid={testId} data-quota={fill}>
            <rect x={x} y={y} width={w} height={h} rx={w * 0.3} fill={"#ffffff"} stroke={"#6b7280"} strokeWidth={1.2}/>
            <rect className={"demo-anim"} x={x + 1.5} y={y + 1.5 + (h - 3) * (1 - fill)} width={w - 3} height={(h - 3) * fill} rx={w * 0.2} fill={color}
                  style={animated ? {
                      "--demo-from": from / fill,
                      animation: `demo-gauge ${duration}s ease-in-out ${at}s 1 both`,
                      transformOrigin: "bottom",
                  } : undefined}/>
        </g>
    )
}
