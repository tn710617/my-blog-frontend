import React from "react";
import {useIntl} from "react-intl";
import BottomSheet from "../../Components/BottomSheet";
import Spinner from "../../Components/Spinner";

const BUTTON_CLASS = "flex min-h-11 w-full items-center justify-center rounded-lg px-4 text-sm font-semibold select-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"

// 文章頁的刪除確認(票 34vsz):用骨架的底部面板,手機寬從底部滑上、電腦寬置中,返回鍵只關它。
export default function DeleteConfirmationModal({open, handleGoBackButtonClick, onHide, isLoading = false}) {
    const intl = useIntl()
    return (
        <BottomSheet open={open} onClose={onHide}
                     title={intl.formatMessage({id: "show_post.delete_post_confirm_modal.title"})}>
            <p className="text-sm text-gray-600">
                {intl.formatMessage({id: "show_post.delete_post_confirm_modal.body"})}
            </p>
            <div className="mt-5 flex flex-col gap-2">
                <button type="button"
                        onClick={handleGoBackButtonClick}
                        disabled={isLoading}
                        className={BUTTON_CLASS + " bg-red-600 text-white hover:bg-red-500 active:bg-red-700 focus-visible:outline-red-600"}>
                    {isLoading
                        ? <Spinner/>
                        : intl.formatMessage({id: "show_post.delete_post_confirm_modal.confirm"})}
                </button>
                <button type="button"
                        onClick={onHide}
                        className={BUTTON_CLASS + " bg-gray-100 text-gray-700 hover:bg-gray-200 active:bg-gray-300 focus-visible:outline-indigo-500"}>
                    {intl.formatMessage({id: "show_post.delete_post_confirm_modal.cancel"})}
                </button>
            </div>
        </BottomSheet>
    )
}
