import {useCallback} from "react";
import {useLocation, useNavigate} from "react-router";
import {useLocaleStore} from "../../stores";
import {isSheetHistoryEntry} from "../../hooks/useBackToClose";

// 文章頁只有一個語系的內容,換語言時回首頁;從「我的」面板換的,首頁取代面板那一筆歷史紀錄(useBackToClose)。
export default function useChangeLocale() {
    const location = useLocation()
    const navigate = useNavigate()
    const setLocale = useLocaleStore((state) => state.setLocale)
    return useCallback((value) => {
        setLocale(value)
        if (location.pathname.startsWith("/single-post")) {
            navigate("/", {replace: isSheetHistoryEntry()})
        }
    }, [location.pathname, navigate, setLocale])
}
