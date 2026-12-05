import React from "react";
import {useIntl} from "react-intl";
import {BsFillPenFill, BsSave2Fill} from "react-icons/bs";
import {BiReset} from "react-icons/bi";
import useKeyboardInset from "../hooks/useKeyboardInset";

export const MAX_CONTENT_LENGTH = 30000

// 編輯器高度隨畫面高度:扣掉頁首、標題列與底部按鈕列後大致一屏,最矮 20rem、最高 48rem
export const EDITOR_HEIGHT = "clamp(20rem, calc(100dvh - 16rem), 48rem)"

const BUTTON_CLASS = "flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-base font-semibold select-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed"

// 寫文章與改文章共用的版面(決策 23vsz-1 第 1、6 點,票 36vsz):
// - 手機寬一欄:標題、其他欄位(sm 起兩欄)、內文編輯器。
// - 電腦寬(lg 起)整頁最寬 max-w-6xl:左邊標題與編輯器,右邊一欄放其他欄位、跟著捲動。
// - 存檔與重設只有一份,在貼底的按鈕列:手機寬貼在底部五格導覽上方,鍵盤打開時浮到鍵盤正上方(useKeyboardInset);
//   電腦寬貼在畫面底。字數手機寬在按鈕列、電腦寬在編輯器下方。
// 守它的是 __tests__/PostFormLayout.test.js。
export default function PostFormLayout({
                                           heading,
                                           titleField,
                                           metaFields,
                                           editor,
                                           contentLength,
                                           onSave,
                                           canSave,
                                           isSaving = false,
                                           onReset,
                                           canReset,
                                       }) {
    const intl = useIntl()
    const keyboardInset = useKeyboardInset()
    const count = `${contentLength} / ${MAX_CONTENT_LENGTH}`

    return (
        <div className="mx-auto w-full max-w-6xl px-4 pt-6 lg:px-6 lg:pt-8">
            <div className="mb-4 flex items-center gap-3 text-2xl">
                <BsFillPenFill aria-hidden="true"/>
                <h1 className="font-semibold">{heading}</h1>
            </div>
            <form onSubmit={(event) => event.preventDefault()}
                  className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6">
                <div className="min-w-0 lg:col-start-1 lg:row-start-1">{titleField}</div>
                <div data-testid="post-form-meta"
                     className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:grid-cols-1 lg:rounded-xl lg:bg-white lg:p-4 lg:shadow-md">
                    {metaFields}
                </div>
                <div className="min-w-0 lg:col-start-1 lg:row-start-2">
                    <div className="overflow-hidden rounded-md border border-gray-300 bg-white shadow-sm">{editor}</div>
                    <p className="mt-2 hidden text-right text-sm tabular-nums text-gray-500 lg:block">{count}</p>
                </div>
                <div data-testid="post-form-actions"
                     style={keyboardInset ? {bottom: `${keyboardInset}px`} : undefined}
                     className="sticky bottom-[calc(56px+env(safe-area-inset-bottom))] z-30 -mx-4 flex items-center gap-3 border-t border-gray-200 bg-white/95 px-4 py-2 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] backdrop-blur lg:bottom-0 lg:col-span-2 lg:mx-0 lg:rounded-t-xl lg:shadow-md">
                    <span className="text-sm tabular-nums text-gray-600 lg:hidden">{count}</span>
                    <div className="ml-auto flex gap-2">
                        <button type="button" onClick={onReset} disabled={!canReset}
                                className={`${BUTTON_CLASS} border border-red-200 bg-white text-red-600 hover:bg-red-50 active:bg-red-100 focus-visible:outline-red-500 disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400`}>
                            <BiReset className="text-xl" aria-hidden="true"/>
                            {intl.formatMessage({id: "store_post.reset_button"})}
                        </button>
                        <button type="button" onClick={onSave} disabled={!canSave || isSaving}
                                className={`${BUTTON_CLASS} bg-blue-600 px-5 text-white hover:bg-blue-500 active:bg-blue-700 focus-visible:outline-blue-600 disabled:bg-gray-300 disabled:text-gray-500`}>
                            <BsSave2Fill className={isSaving ? "animate-spin" : ""} aria-hidden="true"/>
                            {intl.formatMessage({id: "store_post.save_button"})}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    )
}
