import React from "react";
import {useIntl} from "react-intl";
import {BsFillPenFill, BsSave2Fill} from "react-icons/bs";
import {BiReset} from "react-icons/bi";
import {MdErrorOutline} from "react-icons/md";
import useKeyboardInset from "../hooks/useKeyboardInset";
import useIsDesktop from "../hooks/useIsDesktop";

export const MAX_CONTENT_LENGTH = 30000

// 編輯器高度隨畫面高度:扣掉頁首、標題列與底部按鈕列後大致一屏,最矮 20rem、最高 48rem
export const EDITOR_HEIGHT = "clamp(20rem, calc(100dvh - 16rem), 48rem)"

const formatCount = (contentLength) => `${contentLength} / ${MAX_CONTENT_LENGTH}`

const BUTTON_CLASS = "flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-base font-semibold select-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed"

// 電腦版有自己的設計(決策 26vsz-1 第 1 點)。
// 電腦寬的存檔列放在右欄最上面、跟著頁面捲,不貼在畫面上,才不會蓋到右欄的欄位與編輯器的字(決策 26vsz-1 第 3 點)。
export default function PostFormLayout(props) {
    const isDesktop = useIsDesktop()
    return isDesktop ? <DesktopPostForm {...props}/> : <MobilePostForm {...props}/>
}

function ActionButtons({onSave, canSave, isSaving, onReset, canReset, className = ""}) {
    const intl = useIntl()
    return (
        <div className={`flex gap-2 ${className}`}>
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
    )
}

function SaveError({saveError}) {
    if (!saveError) return null
    return (
        <p role="alert" className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            <MdErrorOutline className="mt-0.5 shrink-0 text-base" aria-hidden="true"/>
            <span>{saveError}</span>
        </p>
    )
}

function Heading({heading}) {
    return (
        <div className="mb-4 flex items-center gap-3 text-2xl">
            <BsFillPenFill aria-hidden="true"/>
            <h1 className="font-semibold">{heading}</h1>
        </div>
    )
}

function MobilePostForm({heading, titleField, metaFields, editor, contentLength, saveError, ...actions}) {
    const keyboardInset = useKeyboardInset()
    const count = formatCount(contentLength)
    return (
        <div className="mx-auto w-full max-w-6xl px-4 pt-6 lg:px-6 lg:pt-8">
            <Heading heading={heading}/>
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
                     className="sticky bottom-[calc(56px+env(safe-area-inset-bottom))] z-30 -mx-4 flex flex-col gap-2 border-t border-gray-200 bg-white/95 px-4 py-2 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] backdrop-blur lg:bottom-0 lg:col-span-2 lg:mx-0 lg:rounded-t-xl lg:shadow-md">
                    <SaveError saveError={saveError}/>
                    <div className="flex items-center gap-3">
                        <span className="text-sm tabular-nums text-gray-600 lg:hidden">{count}</span>
                        <ActionButtons {...actions} className="ml-auto"/>
                    </div>
                </div>
            </form>
        </div>
    )
}

function DesktopPostForm({heading, titleField, metaFields, editor, contentLength, saveError, ...actions}) {
    return (
        <div className="mx-auto w-full max-w-7xl px-6 pb-10 pt-8">
            <Heading heading={heading}/>
            <form onSubmit={(event) => event.preventDefault()}
                  className="grid grid-cols-[minmax(0,1fr)_20rem] items-start gap-6">
                <div className="flex min-w-0 flex-col gap-5">
                    {titleField}
                    <div>
                        <div className="overflow-hidden rounded-md border border-gray-300 bg-white shadow-sm">{editor}</div>
                        <p className="mt-2 text-right text-sm tabular-nums text-gray-500">{formatCount(contentLength)}</p>
                    </div>
                </div>
                <aside data-testid="post-form-aside" className="flex min-w-0 flex-col gap-4 rounded-xl bg-white p-4 shadow-md">
                    <div data-testid="post-form-actions" className="flex flex-col gap-3 border-b border-gray-200 pb-4">
                        <SaveError saveError={saveError}/>
                        <ActionButtons {...actions} className="[&>button]:flex-1"/>
                    </div>
                    <div data-testid="post-form-meta" className="grid min-w-0 grid-cols-1 gap-3">
                        {metaFields}
                    </div>
                </aside>
            </form>
        </div>
    )
}
