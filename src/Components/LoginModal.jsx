import React, {useEffect, useState} from "react";
import {AiOutlineCheck} from "react-icons/ai";
import BottomSheet from "./BottomSheet";
import Spinner from "./Spinner";
import {useLoginModalStore} from "../stores";
import {useLoginWithMetaMask} from "../APIs/auth";
import {usePasskeyLogin} from "../APIs/passkeys";
import {useIntl} from "react-intl";

const BUTTON_BASE_CLASS = "inline-flex min-h-[44px] w-full items-center justify-center rounded-lg px-3 text-sm transition-colors select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
const PRIMARY_BUTTON_CLASS = `${BUTTON_BASE_CLASS} font-semibold text-white bg-indigo-600 shadow-sm hover:bg-indigo-500 active:bg-indigo-700 focus-visible:outline-indigo-600`
const SECONDARY_BUTTON_CLASS = `${BUTTON_BASE_CLASS} font-semibold text-gray-700 bg-gray-100 shadow-sm hover:bg-gray-200 active:bg-gray-300 focus-visible:outline-indigo-500`
const QUIET_BUTTON_CLASS = `${BUTTON_BASE_CLASS} font-medium text-gray-500 hover:text-gray-700 hover:bg-gray-50 active:bg-gray-100 focus-visible:outline-indigo-500`
const LINK_BUTTON_CLASS = `${BUTTON_BASE_CLASS} text-gray-500 underline-offset-4 hover:text-indigo-600 hover:underline active:text-indigo-700 focus-visible:outline-indigo-500`

// 登入小視窗(決策 15-1 第 3 點):主按鈕是 passkey;錢包登入(含手機 WalletConnect、切換帳號)收在
// 「改用錢包登入」底下,點了才展開。passkey 取消或失敗時停在原畫面,不自動轉去錢包。
// 外框是全站共用的底部面板(決策 23vsz-1 第 3 點②,票 37vsz):手機寬從底部滑上、電腦寬置中,返回鍵只關它。
export default function LoginModal() {
    const loginWithPasskey = usePasskeyLogin()
    const loginWithMetaMask = useLoginWithMetaMask()
    const intl = useIntl()
    const showLoginModal = useLoginModalStore((state) => state.showLoginModal)
    const setShowLoginModal = useLoginModalStore((state) => state.setShowLoginModal)
    const [showWalletOptions, setShowWalletOptions] = useState(false)

    useEffect(() => {
        if (!showLoginModal) {
            setShowWalletOptions(false)
        }
    }, [showLoginModal])

    const handlePasskeyLogin = async () => {
        try {
            await loginWithPasskey.mutateAsync()
            setShowLoginModal(false)
        } catch (e) {
            // usePasskeyLogin 已經處理提示;這裡只負責停在原畫面
        }
    }

    const handleWalletLogin = async () => {
        await loginWithMetaMask.mutateAsync()
        setShowLoginModal(false)
    }

    const handleSwitchAccount = async () => {
        try {
            // Desktop extension: re-prompt account permissions UI
            const isMobile = typeof navigator !== 'undefined' && /Mobi|Android/i.test(navigator.userAgent)
            if (typeof window !== 'undefined' && window.ethereum && !isMobile) {
                try {
                    await window.ethereum.request({
                        method: 'wallet_requestPermissions',
                        params: [{ eth_accounts: {} }]
                    })
                    // Prompt account list (and ensure selected account is updated)
                    await window.ethereum.request({ method: 'eth_requestAccounts' })
                } catch (e) {
                    // ignore; user may cancel
                }
            } else {
                // WalletConnect (mobile): disconnect existing session to force fresh selection
                // 錢包程式用到才載入,不進入口那一包(票 12)
                const {disconnectWalletSession} = await import("../wallet/getProvider")
                await disconnectWalletSession()
            }
            await loginWithMetaMask.mutateAsync()
            setShowLoginModal(false)
        } catch (e) {
            // Keep modal open on error
            console.warn('Switch account flow failed', e)
        }
    }

    return (
        <BottomSheet title={intl.formatMessage({id: "login_modal.title"})} open={Boolean(showLoginModal)}
                     onClose={() => setShowLoginModal(false)} testId="login-sheet">
            <div className="flex flex-col items-center pt-2 pb-1 select-none">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                    <AiOutlineCheck className="h-6 w-6 text-green-600" aria-hidden="true"/>
                </div>
            </div>
            <div className="mt-4">
                <button
                    type="button"
                    className={PRIMARY_BUTTON_CLASS}
                    onClick={handlePasskeyLogin}
                >
                    {loginWithPasskey.isPending ? <Spinner/> : intl.formatMessage({id: "login_modal.passkey_button"})}
                </button>
            </div>
            <div className="mt-4 border-t border-gray-100 pt-3">
                {
                    showWalletOptions
                        ? <div className="space-y-2">
                            <button
                                type="button"
                                className={SECONDARY_BUTTON_CLASS}
                                onClick={handleWalletLogin}
                            >
                                {loginWithMetaMask.isPending ? <Spinner/> : intl.formatMessage({id: "login_modal.button_text"})}
                            </button>
                            <button
                                type="button"
                                className={QUIET_BUTTON_CLASS}
                                onClick={handleSwitchAccount}
                            >
                                {intl.formatMessage({id: "login_modal.switch_account"})}
                            </button>
                        </div>
                        : <button
                            type="button"
                            className={LINK_BUTTON_CLASS}
                            onClick={() => setShowWalletOptions(true)}
                        >
                            {intl.formatMessage({id: "login_modal.use_wallet"})}
                        </button>
                }
            </div>
        </BottomSheet>
    )
}
