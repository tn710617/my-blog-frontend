import React from "react";
import {MdArticle, MdUpdate} from "react-icons/md";
import {useIntl} from "react-intl";

// 排序兩顆(票 34vsz):點擊區 44px 高、按下有變化、Tab 焦點看得見
const SORT_BUTTON_CLASS = "flex min-h-11 items-center m-0 gap-1 px-4 rounded-xl cursor-pointer transition-colors active:bg-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 "

export default function PostsInfo({setSort, sort}) {
    const intl = useIntl()
    const isCurrentSort = (value) => {
        return sort === value
    }
    return (
        <div className={"flex flex-row self-start items-center bg-gray-300 rounded-xl px-1 py-1"}>
            <button
                className={SORT_BUTTON_CLASS + (isCurrentSort("created_at") ? "bg-white" : "hover:bg-white")}
                value={"created_at"}
                onClick={(e) => setSort(e.target.value)}
            >
                <MdArticle/>
                {intl.formatMessage({id: "posts_info.latest_posts_title"})}
            </button>
            <button
                className={SORT_BUTTON_CLASS + (isCurrentSort("updated_at") ? "bg-white" : "hover:bg-white")}
                value={"updated_at"}
                onClick={(e) => setSort(e.target.value)}
            >
                <MdUpdate/>
                {intl.formatMessage({id: "posts_info.recently_updated_posts_title"})}
            </button>
            {/*<div*/}
            {/*    className={"flex items-center m-0 gap-1 py-2 px-4 rounded-xl cursor-pointer hover:bg-white"}>*/}
            {/*    /!*<TfiCommentsSmiley/>*!/*/}
            {/*    最多留言*/}
            {/*</div>*/}
        </div>
    )
}