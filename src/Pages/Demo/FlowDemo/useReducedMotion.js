import {useEffect, useState} from "react";

const QUERY = "(prefers-reduced-motion: reduce)"

function matches() {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false
    return window.matchMedia(QUERY).matches
}

// 讀者開「減少動態效果」時退回只顯示狀態、不畫流動的小點(決策 33ve4-1 第 4 點)。
export default function useReducedMotion() {
    const [reduced, setReduced] = useState(matches)

    useEffect(() => {
        if (typeof window.matchMedia !== "function") return undefined
        const mediaQuery = window.matchMedia(QUERY)
        const handleChange = (event) => setReduced(event.matches)
        setReduced(mediaQuery.matches)
        mediaQuery.addEventListener?.("change", handleChange)
        return () => mediaQuery.removeEventListener?.("change", handleChange)
    }, [])

    return reduced
}
