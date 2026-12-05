import {useEffect, useState} from "react";

// 全站骨架的分界(決策 23vsz-1 第 2 點):寬度 1024px(Tailwind 的 lg)以上用電腦版面 ——
// 主要導覽在上方、彈出視窗置中;以下用手機版面 —— 主要導覽在底部一排、彈出視窗從底部滑上。
// 版面上的 CSS 用 `lg:` 前綴,與這裡是同一條線。
export const DESKTOP_QUERY = "(min-width: 1024px)"

function matchesDesktop() {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false
    return window.matchMedia(DESKTOP_QUERY).matches
}

// 瀏覽器沒有 matchMedia(例如測試用的 jsdom)時當成手機寬。
export default function useIsDesktop() {
    const [isDesktop, setIsDesktop] = useState(matchesDesktop)

    useEffect(() => {
        if (typeof window.matchMedia !== "function") return undefined
        const query = window.matchMedia(DESKTOP_QUERY)
        const handleChange = (event) => setIsDesktop(event.matches)
        setIsDesktop(query.matches)
        query.addEventListener("change", handleChange)
        return () => query.removeEventListener("change", handleChange)
    }, [])

    return isDesktop
}
