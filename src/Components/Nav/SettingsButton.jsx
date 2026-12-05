import React from "react";
import {Link} from "react-router";
import {useIntl} from "react-intl";
import {MdSettings} from "react-icons/md";
import {useDrafts} from "../../APIs/posts";

// 待審草稿篇數(決策 18-1 第 5 點)。只在登入後掛上(電腦版上方導覽、「我的」面板,以及 1024~1279 寬登入後頁首的「我的」按鈕,票 38vsz),沒有草稿或還沒載到時不顯示數字。
export function useDraftCount() {
    const drafts = useDrafts()
    return drafts.isSuccess ? drafts.data.length : 0
}

export function DraftCountBadge({count}) {
    const intl = useIntl()
    if (!count) return null
    return (
        <span data-testid="draft-count"
              aria-label={intl.formatMessage({id: "nav.settings.draft_count"}, {count})}
              className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-bold text-white">
            {count}
        </span>
    )
}

// 已登入時電腦版上方導覽的「後台設定」入口(決策 18-1 第 6 點;手機版在「我的」面板,決策 23vsz-1 第 5 點):有待審草稿時顯示篇數。
export default function SettingsButton() {
    const intl = useIntl()
    const count = useDraftCount()
    const label = intl.formatMessage({id: "nav.settings"})
    // 寬度不到 1536px 時只留圖示與篇數,名字放在 aria-label 與 title
    return (
        <Link
            to={"/settings"}
            aria-label={label}
            title={label}
            className="group flex min-h-[44px] items-center gap-2 px-3 py-2 rounded-xl select-none active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500 bg-gradient-to-r from-amber-50 to-yellow-100 hover:from-amber-100 hover:to-yellow-200 border border-amber-200 hover:border-amber-300 transition-all duration-300 shadow-sm hover:shadow-md hover:-translate-y-0.5"
        >
            <MdSettings className="text-[18px] text-amber-600 group-hover:text-amber-700" aria-hidden="true"/>
            <span className="hidden 2xl:inline whitespace-nowrap text-sm font-medium text-amber-700 group-hover:text-amber-800">
                {label}
            </span>
            <DraftCountBadge count={count}/>
        </Link>
    )
}
