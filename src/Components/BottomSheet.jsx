import {useEffect, useRef, useState} from "react";
import {Dialog, DialogBackdrop, DialogPanel, DialogTitle} from "@headlessui/react";
import {AiOutlineClose} from "react-icons/ai";
import {useIntl} from "react-intl";
import useIsDesktop from "../hooks/useIsDesktop";
import useBackToClose from "../hooks/useBackToClose";

// 往下拖超過這個距離(px)放手就關
const SWIPE_CLOSE_DISTANCE = 80

// 全站共用的底部面板(決策 23vsz-1 第 3 點②,票 31vsz 的接口):任何頁面要開彈出視窗都用它,內容由那一頁放進來。
// - 手機寬:從底部滑上、貼底,拖上方那條把手或標題列往下拉就關;面板內捲動不帶動後面的頁面。
// - 電腦寬(useIsDesktop,1024px 起):畫面中間的視窗。
// - 兩種寬度都是:Esc、點面板外面、右上角的關閉鈕都會關;返回鍵只關面板(useBackToClose)。
// - fullScreen:兩種寬度都蓋滿整個畫面、黑底(看照片用,決策 23vsz-1 第 14 點);關法與返回鍵同上,
//   面板外沒有空間可點,點內容的空白處要不要關由內容自己決定。
// 守它的是 src/Components/__tests__/BottomSheet.test.js。
export default function BottomSheet({open, onClose, title, children, testId = "bottom-sheet", fullScreen = false}) {
    const intl = useIntl()
    const isDesktop = useIsDesktop()
    useBackToClose(open, onClose)

    const [dragY, setDragY] = useState(0)
    const dragStartRef = useRef(null)

    useEffect(() => {
        if (!open) setDragY(0)
    }, [open])

    const handleTouchStart = (event) => {
        dragStartRef.current = event.touches[0].clientY
    }
    const handleTouchMove = (event) => {
        if (dragStartRef.current === null) return
        setDragY(Math.max(0, event.touches[0].clientY - dragStartRef.current))
    }
    const handleTouchEnd = () => {
        if (dragStartRef.current === null) return
        dragStartRef.current = null
        if (dragY > SWIPE_CLOSE_DISTANCE) {
            onClose()
        } else {
            setDragY(0)
        }
    }
    const dragHandlers = isDesktop ? {} : {
        onTouchStart: handleTouchStart,
        onTouchMove: handleTouchMove,
        onTouchEnd: handleTouchEnd,
        onTouchCancel: handleTouchEnd,
    }

    return (
        <Dialog open={open} onClose={onClose} className="relative z-[70]">
            <DialogBackdrop
                transition
                className={`fixed inset-0 transition-opacity duration-200 ease-out data-[closed]:opacity-0 ${fullScreen ? "bg-black" : "bg-black/40"}`}
            />
            <div className={fullScreen
                ? "fixed inset-0 flex"
                : isDesktop
                    ? "fixed inset-0 flex items-center justify-center p-6"
                    : "fixed inset-x-0 bottom-0 flex justify-center"}>
                <DialogPanel
                    transition
                    data-testid={testId}
                    data-variant={fullScreen ? "fullscreen" : isDesktop ? "dialog" : "sheet"}
                    style={dragY ? {transform: `translateY(${dragY}px)`, transition: "none"} : undefined}
                    className={fullScreen
                        ? "flex h-[100dvh] w-full flex-col bg-black pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] transition duration-200 ease-out data-[closed]:opacity-0"
                        : isDesktop
                            ? "flex w-full max-w-md max-h-[85dvh] flex-col rounded-2xl bg-white shadow-2xl transition duration-200 ease-out data-[closed]:scale-95 data-[closed]:opacity-0"
                            : "flex w-full max-h-[85dvh] flex-col rounded-t-2xl bg-white shadow-2xl pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] transition duration-200 ease-out data-[closed]:translate-y-full"}
                >
                    <div {...dragHandlers} className={isDesktop ? "" : "touch-none"}>
                        {!isDesktop && (
                            <div className="flex justify-center pt-2" data-testid="bottom-sheet-handle">
                                <span className={`h-1.5 w-10 rounded-full ${fullScreen ? "bg-white/40" : "bg-gray-300"}`} aria-hidden="true"/>
                            </div>
                        )}
                        <div className="flex items-center justify-between gap-2 pl-5 pr-2 py-1">
                            <DialogTitle className={`text-base font-semibold select-none ${fullScreen ? "truncate text-white" : "text-gray-900"}`}>
                                {title}
                            </DialogTitle>
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label={intl.formatMessage({id: "sheet.close"})}
                                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 ${fullScreen
                                    ? "text-white/80 hover:bg-white/15 hover:text-white active:bg-white/25 focus-visible:outline-white"
                                    : "text-gray-500 hover:bg-gray-100 hover:text-gray-800 active:bg-gray-200 focus-visible:outline-indigo-500"}`}
                            >
                                <AiOutlineClose className="h-5 w-5" aria-hidden="true"/>
                            </button>
                        </div>
                    </div>
                    <div className={fullScreen ? "relative min-h-0 flex-1 overflow-hidden" : "overflow-y-auto overscroll-contain px-5 pb-5"} data-testid="bottom-sheet-body">
                        {children}
                    </div>
                </DialogPanel>
            </div>
        </Dialog>
    )
}
