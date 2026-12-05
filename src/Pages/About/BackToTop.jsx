import {useEffect, useState} from "react";
import {useIntl} from "react-intl";
import {AiOutlineArrowUp} from "react-icons/ai";
import {FOCUS_RING} from "./aboutClass";

// 捲過一個畫面高之後才出現的回頂端按鈕。
// 手機寬浮在底部五格導覽(56px 高 + 安全區,Nav/MainNavLinks.jsx)上方 16px,不與它重疊;lg 起底部沒有導覽,回到右下角(票 35vsz)。
export default function BackToTop() {
    const intl = useIntl()
    const [visible, setVisible] = useState(false)

    useEffect(() => {
        const onScroll = () => setVisible(window.scrollY > window.innerHeight)
        onScroll()
        window.addEventListener("scroll", onScroll, {passive: true})
        return () => window.removeEventListener("scroll", onScroll)
    }, [])

    if (!visible) return null

    const label = intl.formatMessage({id: "about.back_to_top"})
    return (
        <button type={"button"}
                aria-label={label}
                title={label}
                onClick={() => window.scrollTo({top: 0, behavior: "smooth"})}
                className={`fixed bottom-[calc(56px+env(safe-area-inset-bottom)+16px)] right-4 lg:bottom-6 lg:right-6 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-gray-800 text-white shadow-lg select-none hover:bg-gray-600 active:bg-gray-900 active:scale-95 transition duration-300 ${FOCUS_RING}`}>
            <AiOutlineArrowUp/>
        </button>
    )
}
