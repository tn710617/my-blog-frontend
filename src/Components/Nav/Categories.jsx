import React from "react";
import CategoryIcon from "../CategoryIcon";
import {useCategoryStore} from "../../stores";
import usePostListParams from "../../hooks/usePostListParams";

// 首頁的文章分類列,排在頁首底下(決策 23vsz-1 第 2 點:手機、電腦同一份);
// 手機寬放不下時左右滑,不撐寬整頁。
export default function Categories({categories}) {
    // 換分類 = 換首頁網址(票 14);排序與標籤留著、回到第一頁
    const {setParams} = usePostListParams()
    const categoryId = useCategoryStore((state) => state.categoryId)
    const setCategoryId = useCategoryStore((state) => state.setCategoryId)
    const handleCategoryOnClick = (e) => {
        setCategoryId(e.currentTarget.value)
        setParams({categoryId: e.currentTarget.value})
    }

    const getIsCurrentCategory = (id) => {
        return parseInt(categoryId) === parseInt(id)
    }

    return (
        <div className={"flex gap-2 overflow-x-auto overscroll-x-contain no-scrollbar -mx-3 px-3 lg:mx-0 lg:px-0"}
             data-testid="category-bar">
            {
                categories.map(({id, category_name}) => {
                    const isCurrent = getIsCurrentCategory(id)
                    return (
                        <button
                            key={id}
                            type="button"
                            value={id}
                            aria-pressed={isCurrent}
                            onClick={handleCategoryOnClick}
                            className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium capitalize transition-colors select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 ${
                                isCurrent
                                    ? "border-indigo-600 bg-indigo-600 text-white active:bg-indigo-700"
                                    : "border-gray-200 bg-white text-gray-600 hover:border-indigo-300 hover:text-indigo-600 active:bg-gray-100"
                            }`}
                        >
                            <CategoryIcon category_id={id}/>
                            <span>{category_name}</span>
                        </button>
                    )
                })
            }
        </div>
    )
}
