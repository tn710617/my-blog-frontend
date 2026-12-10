import {useCallback, useEffect, useId, useRef} from "react";
import {useNavigate} from "react-router";

// 「返回鍵只關面板」(決策 23vsz-1 第 3 點①,票 31vsz 的接口):
// 面板打開時在瀏覽器歷史多推一筆同網址的紀錄,手機返回鍵 / 返回手勢 / 瀏覽器上一頁退掉的就是這一筆,
// 頁面不動、只把面板關掉;面板用自己的關閉鈕、Esc 或點外面關掉時,替使用者把那一筆退掉,
// 不留下一筆多餘的上一頁。守它的是 src/Components/__tests__/BottomSheet.test.js。
const SHEET_KEY = "__bottomSheet"

// 目前開著的面板。關掉一個面板、同一下打開另一個時(「我的」面板裡按登入,票 37vsz),
// 新面板看得出腳下那一筆屬於已經關掉的面板,就接手那一筆、不再多推一筆。
const openSheetIds = new Set()

export function isSheetHistoryEntry(state = window.history.state) {
    return Boolean(state && state[SHEET_KEY])
}

export default function useBackToClose(open, onClose) {
    const id = useId()
    const onCloseRef = useRef(onClose)
    const activeRef = useRef(false)
    const poppedRef = useRef(false)
    const unmountedRef = useRef(false)

    useEffect(() => {
        onCloseRef.current = onClose
    }, [onClose])

    useEffect(() => {
        unmountedRef.current = false
        return () => {
            unmountedRef.current = true
        }
    }, [])

    useEffect(() => {
        if (!open) return undefined
        activeRef.current = true
        openSheetIds.add(id)
        const currentSheetId = window.history.state?.[SHEET_KEY]
        if (currentSheetId && currentSheetId !== id && !openSheetIds.has(currentSheetId)) {
            // 舊面板退那一筆的檢查(下面的 queueMicrotask)看到這一筆已換成新面板的,就不退
            window.history.replaceState({...window.history.state, [SHEET_KEY]: id}, "")
        } else if (currentSheetId !== id) {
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
            openSheetIds.delete(id)
            // 晚一拍再退:React 開發模式的 StrictMode 會把 effect 拆掉立刻重跑一次,
            // 重跑時 activeRef 又是 true,這一筆紀錄要留著。
            // 面板連同元件整個被卸下時不退:history.back() 晚一點才送出 popstate,
            // 那時若已有別的面板打開,會被這一次退回關掉(票 37vsz);留下的那一筆由下一個打開的面板接手。
            queueMicrotask(() => {
                if (activeRef.current || unmountedRef.current) return
                if (window.history.state?.[SHEET_KEY] === id) window.history.back()
            })
        }
    }, [open, id])

    // 頁面在 onClose 裡沒關面板時補回返回鍵用掉的那一筆,下一次返回仍只動面板(決策 23vsz-1 第 3 點)。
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
let sheetNavigationGuard = null

export function setSheetNavigationGuard(guard) {
    sheetNavigationGuard = guard
    return () => {
        if (sheetNavigationGuard === guard) sheetNavigationGuard = null
    }
}

export function useSheetNavigate() {
    const navigate = useNavigate()
    return useCallback((to) => {
        if (sheetNavigationGuard?.(to)) return
        navigate(to, {replace: isSheetHistoryEntry()})
    }, [navigate])
}
