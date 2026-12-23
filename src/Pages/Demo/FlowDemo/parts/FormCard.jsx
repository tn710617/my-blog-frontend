import {animationStyle, useDemoMotion} from "../motion";

// 減少動態時欄位直接停在填好的樣子(決策 33ve4-1 第 4 點)。
export default function FormCard({x, y, w, fields, rowH, fontSize, mark, fillColor = "#c7d2fe", askDelay = 0, askFillDelay = 0, labelShare = 0.42}) {
    const {reduced} = useDemoMotion()
    const labelW = w * labelShare
    const pad = rowH * 0.18
    return (
        <g data-testid={"demo-form"}>
            {fields.map((field, index) => {
                const top = y + index * rowH
                const box = {x: x + labelW, y: top + pad, w: w - labelW - fontSize * 1.3, h: rowH - pad * 2}
                const cy = top + rowH / 2
                const filling = field.delay !== undefined
                return (
                    <g key={field.key} data-field={field.key} data-field-state={field.state}>
                        <text x={x} y={cy} dy={"0.35em"} fontSize={fontSize} fontWeight={600} fill={"#374151"}>{field.label}</text>
                        <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={box.h * 0.25} fill={"#f9fafb"}
                              stroke={"#d1d5db"} strokeWidth={1}/>
                        {field.state === "filled" && (
                            <rect className={"demo-anim"} x={box.x + 2} y={box.y + 2} width={(box.w - 4) * 0.8} height={box.h - 4}
                                  rx={(box.h - 4) * 0.25} fill={field.fill ?? fillColor}
                                  style={filling ? animationStyle(reduced, "demo-appear", {duration: 0.3, delay: field.delay}) : undefined}/>
                        )}
                        {field.state === "question" && (
                            <text className={"demo-anim"} x={box.x + box.w / 2} y={cy} dy={"0.35em"} textAnchor={"middle"}
                                  fontSize={fontSize * 1.2} fontWeight={800} fill={"#dc2626"}
                                  style={animationStyle(reduced, "demo-ask-flash", {duration: 1, repeat: Infinity, easing: "ease-in-out"})}>?</text>
                        )}
                        {field.state === "ask" && (
                            <>
                                {!reduced && (
                                    <rect className={"demo-anim"} x={box.x} y={box.y} width={box.w} height={box.h} rx={box.h * 0.25}
                                          fill={"none"} stroke={"#f59e0b"} strokeWidth={2}
                                          style={animationStyle(reduced, "demo-ask-flash", {duration: 0.5, delay: askDelay, repeat: 3})}/>
                                )}
                                <rect className={"demo-anim"} x={box.x + 2} y={box.y + 2} width={(box.w - 4) * 0.7} height={box.h - 4}
                                      rx={(box.h - 4) * 0.25} fill={"#d1d5db"}
                                      style={animationStyle(reduced, "demo-appear", {duration: 0.3, delay: askFillDelay})}/>
                            </>
                        )}
                        {mark && field.marked && mark(field, [box.x + box.w + fontSize * 0.7, cy])}
                    </g>
                )
            })}
        </g>
    )
}
