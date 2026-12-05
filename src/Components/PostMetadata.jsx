import React from "react";
import CategoryIcon from "./CategoryIcon";
import {MdFiberNew} from "react-icons/md";
import {GrUpdate} from "react-icons/gr";
import {FormattedDate} from "react-intl";
import {useCategoryStore} from "../stores";
import usePostListParams from "../hooks/usePostListParams";
import {RiGitRepositoryPrivateLine} from "react-icons/ri";

// 分類與兩個日期是按鈕(票 34vsz):上下 padding 湊滿 44px 點擊區、按下有變化、Tab 焦點看得見
const META_BUTTON_CLASS = "flex min-h-11 items-center gap-2 rounded-md hover:text-gray-500 active:text-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500"

export default function PostMetadata({postData}) {
    // 點分類或日期 = 換到對應的首頁網址(票 14:列表參數放在網址上)
    const {setParams} = usePostListParams()
    const setCategoryId = useCategoryStore((state) => state.setCategoryId)
    const handleCategoryClick = () => {
        setCategoryId(postData.category_id)
        setParams({categoryId: postData.category_id})
    }

    const handleCreatedAtOnClick = () => {
        setParams({sort: "created_at"})
    }

    const handleUpdatedAtOnClick = () => {
        setParams({sort: "updated_at"})
    }

    return (
        <div className={"flex flex-wrap items-center text-gray-400 gap-x-3"}>
            <button className={META_BUTTON_CLASS}
                    onClick={handleCategoryClick}
            >
                <CategoryIcon category_id={postData.category_id}/>
                <span className={"capitalize"}>{postData.category.category_name}</span>
            </button>
            <span>•</span>
            <button className={META_BUTTON_CLASS}
                    onClick={handleCreatedAtOnClick}
            >
                <MdFiberNew className={"text-xl text-black"}/>
                <FormattedDate value={postData.created_at} year={"numeric"} month={"long"} day={"numeric"}/>
            </button>
            <span>•</span>
            <button className={META_BUTTON_CLASS}
                    onClick={handleUpdatedAtOnClick}
            >
                <GrUpdate/>
                <FormattedDate value={postData.updated_at} year={"numeric"} month={"long"} day={"numeric"}/>
            </button>
            {
                !postData.is_public &&
                <>
                    <span>•</span>
                    <RiGitRepositoryPrivateLine className={"text-xl"}/>
                </>
            }

        </div>

    )
}
