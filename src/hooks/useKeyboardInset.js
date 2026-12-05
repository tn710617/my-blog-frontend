import {useEffect, useState} from "react";

function measure() {
    const viewport = typeof window !== "undefined" ? window.visualViewport : undefined
    if (!viewport) return 0
    return Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop))
}

// 手機鍵盤蓋住畫面底部多高(px),沒有鍵盤時是 0(票 36vsz)。
// 版面的底(window.innerHeight)減掉看得到的區域的底(visualViewport 的 offsetTop + height):
// iPhone 打開鍵盤時版面不縮,只是看得到的區域變矮、還可能往下捲,貼底的東西因此躲在鍵盤後面;
// 用這個數字把它往上推到鍵盤正上方。瀏覽器沒有 visualViewport 時當成 0。
export default function useKeyboardInset() {
    const [inset, setInset] = useState(measure)

    useEffect(() => {
        const viewport = window.visualViewport
        if (!viewport) return undefined
        const update = () => setInset(measure())
        update()
        viewport.addEventListener("resize", update)
        viewport.addEventListener("scroll", update)
        return () => {
            viewport.removeEventListener("resize", update)
            viewport.removeEventListener("scroll", update)
        }
    }, [])

    return inset
}
