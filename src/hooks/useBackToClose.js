import {useCallback, useEffect, useId, useRef} from "react";
import {useNavigate} from "react-router";

// 「返回鍵只關面板」(決策 23vsz-1 第 3 點①,票 31vsz 的接口):
// 面板打開時在瀏覽器歷史多推一筆同網址的紀錄,手機返回鍵 / 返回手勢 / 瀏覽器上一頁退掉的就是這一筆,
// 頁面不動、只把面板關掉;面板用自己的關閉鈕、Esc 或點外面關掉時,替使用者把那一筆退掉,
// 不留下一筆多餘的上一頁。頁面在 onClose 裡沒有關面板、而是在面板內退一步時(例如旅遊地圖頁改過的編輯表單
// 先問要不要放棄,票 32vsz),返回鍵用掉的那一筆補回來,下一次返回仍只動面板。
// 守它的是 src/Components/__tests__/BottomSheet.test.js。
const SHEET_KEY = "__bottomSheet"

export function isSheetHistoryEntry(state = window.history.state) {
    return Boolean(state && state[SHEET_KEY])
}

export default function useBackToClose(open, onClose) {
    const id = useId()
    const onCloseRef = useRef(onClose)
    const activeRef = useRef(false)
    const poppedRef = useRef(false)

    useEffect(() => {
        onCloseRef.current = onClose
    }, [onClose])

    useEffect(() => {
        if (!open) return undefined
        activeRef.current = true
        if (window.history.state?.[SHEET_KEY] !== id) {
            window.history.pushState({...(window.history.state ?? {}), [SHEET_KEY]: id}, "")
        }
        const handlePopState = (event) => {
            // 往前一頁回到這個面板自己那一筆時不算關閉
            if (event.state?.[SHEET_KEY] === id) return
            poppedRef.current = true
            onCloseRef.current?.()
        }
        window.addEventListener("popstate", handlePopState)
        return () => {
            window.removeEventListener("popstate", handlePopState)
            activeRef.current = false
            // 晚一拍再退:React 開發模式的 StrictMode 會把 effect 拆掉立刻重跑一次,
            // 重跑時 activeRef 又是 true,這一筆紀錄要留著
            queueMicrotask(() => {
                if (activeRef.current) return
                if (window.history.state?.[SHEET_KEY] === id) window.history.back()
            })
        }
    }, [open, id])

    // 返回鍵觸發 onClose 之後的那一次 render:面板還開著 ⇒ 頁面只在面板內退了一步,把那一筆補回來
    useEffect(() => {
        if (!poppedRef.current) return
        poppedRef.current = false
        if (open && window.history.state?.[SHEET_KEY] !== id) {
            window.history.pushState({...(window.history.state ?? {}), [SHEET_KEY]: id}, "")
        }
    })
}

// 面板裡的連結用這個換頁:目前停在面板那一筆紀錄上時,用新頁面取代它(navigate 的 replace),
// 歷史裡因此沒有那一筆只差面板的同網址紀錄,換頁後的上一頁是打開面板之前那一頁。
export function useSheetNavigate() {
    const navigate = useNavigate()
    return useCallback((to) => {
        navigate(to, {replace: isSheetHistoryEntry()})
    }, [navigate])
}
