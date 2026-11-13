import React from "react";
import CategoryIcon from "./CategoryIcon";
import {MdFiberNew} from "react-icons/md";
import {GrUpdate} from "react-icons/gr";
import {FormattedDate} from "react-intl";
import {useCategoryStore} from "../stores";
import usePostListParams from "../hooks/usePostListParams";
import {RiGitRepositoryPrivateLine} from "react-icons/ri";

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
        <div className={"flex flex-wrap items-center text-gray-400 gap-3"}>
            <button className={"flex hover:text-gray-500 items-center"}
                    onClick={handleCategoryClick}
            >
                <CategoryIcon category_id={postData.category_id}/>
                <span className={"ml-2 capitalize"}>{postData.category.category_name}</span>
            </button>
            <span>•</span>
            <button className={"flex gap-2 hover:text-gray-500 items-center"}
                    onClick={handleCreatedAtOnClick}
            >
                <MdFiberNew className={"text-xl text-black"}/>
                <FormattedDate value={postData.created_at} year={"numeric"} month={"long"} day={"numeric"}/>
            </button>
            <span>•</span>
            <button className={"flex gap-2 hover:text-gray-500 items-center"}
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
