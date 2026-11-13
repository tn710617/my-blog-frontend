import React from "react";
import CategoryIcon from "../CategoryIcon";
import {useCategoryStore} from "../../stores";
import usePostListParams from "../../hooks/usePostListParams";

export default function MobileCategories({categories}) {
    // 換分類 = 換首頁網址(票 14);排序與標籤留著、回到第一頁
    const {setParams} = usePostListParams()
    const categoryId = useCategoryStore((state) => state.categoryId)
    const setCategoryId = useCategoryStore((state) => state.setCategoryId)
    const handleCategoryOnClick = (e) => {
        setCategoryId(e.target.value)
        setParams({categoryId: e.target.value})
    }

    const getIsCurrentCategory = (id) => {
        return parseInt(categoryId) === parseInt(id)
    }

    const getFinalClass = (id) => {
        const defaultClass = "flex rounded-lg px-2 items-center hover:cursor-pointer relative gap-2"
        const variableClass = getIsCurrentCategory(id) ? "bg-gray-200 text-black" : "hover:bg-gray-200 hover:text-black"

        return defaultClass + " " + variableClass
    }

    const SingleCategory = ({id, category_name}) => {
        return (
            <div
                className={getFinalClass(id)}>
                <CategoryIcon category_id={id}/>
                <button className={"after:absolute after:inset-0"} value={id}
                        onClick={handleCategoryOnClick}>{category_name}</button>
            </div>
        )
    }
    return (
        categories.map(({id, category_name}) => {
            return (
                <SingleCategory id={id} category_name={category_name} key={id}/>
            )
        })
    )

}