import {createContext, useContext} from "react";
import "./demoMotion.css";

export const DemoMotionContext = createContext({reduced: false})

export const useDemoMotion = () => useContext(DemoMotionContext)

// fill-mode 用 both:減少動態時不掛動畫、元素停在最後的狀態,所以狀態不靠動畫才看得到(決策 33ve4-1 第 4 點)。
export function animationStyle(reduced, name, {duration, delay = 0, repeat = 1, easing = "ease-out"}) {
    if (reduced) return undefined
    return {animation: `${name} ${duration}s ${easing} ${delay}s ${repeat === Infinity ? "infinite" : repeat} both`}
}
