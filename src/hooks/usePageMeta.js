import {useEffect} from "react";
import removeMd from "remove-markdown";

export const SITE_NAME = "Learn or Die"

// 說明取文章開頭多少字(決策 17-1 第 5 點,票 13)
export const DESCRIPTION_MAX_LENGTH = 150

// 文章內容 → 頁面說明:去掉 Markdown 記號(含這個部落格常見的「## # 標題」那種疊兩層的井號)、把換行與連續空白收成一個空白,取前 DESCRIPTION_MAX_LENGTH 字。
// 守它的是 src/__tests__/PageMeta.test.js 的「說明是去掉 Markdown 記號的開頭一段」。
export function toDescription(markdown) {
    const text = removeMd((markdown ?? "").replace(/^(#+[ \t]*)+/gm, "")).replace(/\s+/g, " ").trim()
    return Array.from(text).slice(0, DESCRIPTION_MAX_LENGTH).join("")
}

// 設這一頁的分頁標題(「<頁名> | Learn or Die」)與頁面說明;離開這一頁時還原成進來之前的值
// (也就是 index.html 寫的全站預設)。
// 不用 React 19 直接在元件裡寫 <title> / <meta> 的做法:index.html 本來就有一個 description,
// React 會再加一個而不是換掉它(2026-11-13 在測試環境量到:頁上變成兩個,排第一的仍是 index.html 那一份);而 index.html 那一份要留著,
// 因為不執行網站程式的機器人(社群預覽卡片)只看得到它(票 13 明確不改卡片)。
// title / description 給 null 或空字串 ⇒ 那一樣不動(例如文章還沒載入完)。
export default function usePageMeta(title, description = null) {
    useEffect(() => {
        if (!title) return
        const previous = document.title
        document.title = `${title} | ${SITE_NAME}`
        return () => {
            document.title = previous
        }
    }, [title])

    useEffect(() => {
        if (!description) return
        let meta = document.querySelector('meta[name="description"]')
        const created = !meta
        if (created) {
            meta = document.createElement("meta")
            meta.setAttribute("name", "description")
            document.head.appendChild(meta)
        }
        const previous = meta.getAttribute("content")
        meta.setAttribute("content", description)
        return () => {
            if (created) {
                meta.remove()
            } else {
                meta.setAttribute("content", previous)
            }
        }
    }, [description])
}
