import {useEffect, useState} from "react";

// 全站骨架的分界(決策 23vsz-1 第 2 點):寬度 1024px(Tailwind 的 lg)以上用電腦版面 ——
// 主要導覽在上方、彈出視窗置中;以下用手機版面 —— 主要導覽在底部一排、彈出視窗從底部滑上。
// 版面上的 CSS 用 `lg:` 前綴,與這裡是同一條線。
export const DESKTOP_QUERY = "(min-width: 1024px)"

// 1280px(Tailwind 的 xl):1024~1279 管理者登入後頁首收進「我的」才不超出畫面(決策 23vsz-1 第 6 點)。
export const WIDE_DESKTOP_QUERY = "(min-width: 1280px)"

function matches(query) {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false
    return window.matchMedia(query).matches
}

// 瀏覽器沒有 matchMedia(例如測試用的 jsdom)時當成不符合,也就是手機寬。
function useMediaQuery(query) {
    const [isMatch, setIsMatch] = useState(() => matches(query))

    useEffect(() => {
        if (typeof window.matchMedia !== "function") return undefined
        const mediaQuery = window.matchMedia(query)
        const handleChange = (event) => setIsMatch(event.matches)
        setIsMatch(mediaQuery.matches)
        mediaQuery.addEventListener("change", handleChange)
        return () => mediaQuery.removeEventListener("change", handleChange)
    }, [query])

    return isMatch
}

export default function useIsDesktop() {
    return useMediaQuery(DESKTOP_QUERY)
}

export function useIsWideDesktop() {
    return useMediaQuery(WIDE_DESKTOP_QUERY)
}
