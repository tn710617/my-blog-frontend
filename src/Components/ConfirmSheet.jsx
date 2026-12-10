import React from "react";
import {useIntl} from "react-intl";
import BottomSheet from "./BottomSheet";
import Spinner from "./Spinner";

const BUTTON_CLASS = "flex min-h-11 w-full items-center justify-center rounded-lg px-4 text-base font-semibold select-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"

const CONFIRM_CLASS = {
    danger: "bg-red-600 text-white hover:bg-red-500 active:bg-red-700 focus-visible:outline-red-600",
    info: "bg-indigo-600 text-white hover:bg-indigo-500 active:bg-indigo-700 focus-visible:outline-indigo-600",
}

// 「確定 / 取消」兩顆的確認(票 36vsz):放在骨架的底部面板裡,手機寬從底部滑上、電腦寬置中,
// 返回鍵、Esc、點外面、取消都只關它。設定頁的刪標籤、撤銷 AI 鑰匙、刪 passkey 用它;
// 守它的是 src/Pages/Settings/__tests__/SettingsSheets.test.js。
export default function ConfirmSheet({
                                         open,
                                         onClose,
                                         title,
                                         body,
                                         confirmText,
                                         cancelText,
                                         onConfirm,
                                         confirmDisabled = false,
                                         isLoading = false,
                                         tone = "danger",
                                     }) {
    const intl = useIntl()
    return (
        <BottomSheet open={open} onClose={onClose} title={title}>
            <p className="text-sm text-gray-600">{body}</p>
            <div className="mt-5 flex flex-col gap-2">
                <button type="button" onClick={onConfirm} disabled={isLoading || confirmDisabled}
                        className={`${BUTTON_CLASS} ${CONFIRM_CLASS[tone]}`}>
                    {isLoading ? <Spinner/> : confirmText}
                </button>
                <button type="button" onClick={onClose}
                        className={`${BUTTON_CLASS} bg-gray-100 text-gray-700 hover:bg-gray-200 active:bg-gray-300 focus-visible:outline-indigo-500`}>
                    {cancelText ?? intl.formatMessage({id: "passkeys.cancel_button"})}
                </button>
            </div>
        </BottomSheet>
    )
}
