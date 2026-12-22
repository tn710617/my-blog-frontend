import React from "react";
import {useIntl} from "react-intl";
import {MdChevronRight, MdLogin, MdLogout, MdOutlineEdit, MdSettings} from "react-icons/md";
import BottomSheet from "../BottomSheet";
import {useSheetNavigate} from "../../hooks/useBackToClose";
import {requestLeave} from "../../hooks/leaveRequest";
import {useAuthStore, useLocaleStore, useLoginModalStore} from "../../stores";
import {useLogout} from "../../APIs/auth";
import useChangeLocale from "./useChangeLocale";
import {PendingCountBadge, usePendingCount} from "./SettingsButton";
import Spinner from "../Spinner";

export const LOCALE_OPTIONS = [
    {value: "zh-TW", label: "繁中"},
    {value: "en", label: "EN"},
]

const ROW_CLASS = "flex min-h-[52px] w-full items-center gap-3 rounded-xl px-3 text-left text-base font-medium text-gray-800 transition-colors hover:bg-gray-100 active:bg-gray-200 select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 disabled:opacity-60"

// 「我的」面板(決策 23vsz-1 第 5 點):讀者只看到語言切換與登入;
// 管理者登入後多出寫文章、設定(含 passkey 管理,有待審的草稿或修訂版時顯示篇數,決策 31ve4-1 第 13 點)與登出。
// 電腦寬 1024~1279 管理者登入後也用這個面板,頁首才不超出畫面(決策 23vsz-1 第 6 點)。
export default function MePanel({open, onClose}) {
    const intl = useIntl()
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn)

    return (
        <BottomSheet open={open} onClose={onClose} title={intl.formatMessage({id: "nav.me"})} testId="me-panel">
            <LocaleSwitch/>
            <div className="mt-4 space-y-1">
                {isLoggedIn ? <AdminEntries onClose={onClose}/> : <LoginEntry onClose={onClose}/>}
            </div>
        </BottomSheet>
    )
}

function LocaleSwitch() {
    const intl = useIntl()
    const locale = useLocaleStore((state) => state.locale)
    const changeLocale = useChangeLocale()
    return (
        <div role="group" aria-label={intl.formatMessage({id: "nav.me.language"})}>
            <div className="mb-2 text-sm text-gray-500 select-none">{intl.formatMessage({id: "nav.me.language"})}</div>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
                {LOCALE_OPTIONS.map(({value, label}) => (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={locale === value}
                        onClick={() => changeLocale(value)}
                        className={`min-h-[44px] rounded-lg text-base font-medium transition-colors select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 ${
                            locale === value
                                ? "bg-white text-indigo-600 shadow-sm"
                                : "text-gray-600 hover:text-gray-900 active:bg-gray-200"
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>
        </div>
    )
}

// 登入一律先開登入小視窗,主按鈕是 passkey(決策 15-1 第 3 點)
function LoginEntry({onClose}) {
    const intl = useIntl()
    const setShowLoginModal = useLoginModalStore((state) => state.setShowLoginModal)
    return (
        <button
            type="button"
            className={ROW_CLASS}
            onClick={() => {
                onClose()
                setShowLoginModal(true)
            }}
        >
            <MdLogin className="h-6 w-6 text-green-600" aria-hidden="true"/>
            <span className="flex-1">{intl.formatMessage({id: "nav.login_button"})}</span>
        </button>
    )
}

// 只在登入後掛上,才會去查待審篇數
function AdminEntries({onClose}) {
    const intl = useIntl()
    const navigateFromSheet = useSheetNavigate()
    const logout = useLogout()
    const pendingCount = usePendingCount()

    const go = (to) => {
        navigateFromSheet(to)
        onClose()
    }

    return (
        <>
            <button type="button" className={ROW_CLASS} onClick={() => go("/create-post")}>
                <MdOutlineEdit className="h-6 w-6 text-indigo-600" aria-hidden="true"/>
                <span className="flex-1">{intl.formatMessage({id: "nav.create_post"})}</span>
                <MdChevronRight className="h-5 w-5 text-gray-400" aria-hidden="true"/>
            </button>
            <button type="button" className={ROW_CLASS} onClick={() => go("/settings")}>
                <MdSettings className="h-6 w-6 text-amber-600" aria-hidden="true"/>
                <span className="flex flex-1 flex-col">
                    <span className="flex items-center gap-2">
                        {intl.formatMessage({id: "nav.settings"})}
                        <PendingCountBadge count={pendingCount}/>
                    </span>
                    <span className="text-xs font-normal text-gray-500">{intl.formatMessage({id: "nav.settings.hint"})}</span>
                </span>
                <MdChevronRight className="h-5 w-5 text-gray-400" aria-hidden="true"/>
            </button>
            <button
                type="button"
                className={ROW_CLASS}
                disabled={logout.isPending}
                onClick={() => {
                    const doLogout = async () => {
                        await logout.mutateAsync()
                        onClose()
                    }
                    if (requestLeave({action: doLogout})) {
                        onClose()
                        return
                    }
                    doLogout()
                }}
            >
                {logout.isPending
                    ? <Spinner className="h-6 w-6 text-red-600"/>
                    : <MdLogout className="h-6 w-6 text-red-600" aria-hidden="true"/>}
                <span className="flex-1 text-red-700">{intl.formatMessage({id: "nav.logout_button"})}</span>
            </button>
        </>
    )
}
