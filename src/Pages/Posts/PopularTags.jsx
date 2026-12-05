import React, {useEffect, useMemo} from "react";
import {useTags} from "../../APIs/tags";
import {useAuthStore} from "../../stores";
import {useQueryClient} from "@tanstack/react-query";

const DISPLAY_POPULAR_TAGS = 10

// setTags 換網址上的標籤(票 14:列表參數放在網址上,換標籤時分類與排序留著、回到第一頁)
export default function PopularTags({tags, setTags}) {
    const indexTags = useTags()
    const [showMoreTags, setShowMoreTags] = React.useState(false)
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn)
    const queryClient = useQueryClient()

    const isSelectedTag = (id) => {
        return tags.includes(id.toString())
    }
    const moveItemsToFirst = (array, condition) => {
        const matchedItems = [];
        const remainingItems = [];

        // Separate items matching the condition from the rest
        array.forEach(item => {
            if (condition(item.id)) {
                matchedItems.push(item);
            } else {
                remainingItems.push(item);
            }
        });

        // Concatenate matched items with remaining items
        return matchedItems.concat(remainingItems);
    }

    const displayedTags = useMemo(() => {
        if (indexTags.status === 'success') {
            const displayTags = moveItemsToFirst(indexTags.data, isSelectedTag)
            const popularTags = displayTags.slice(0, DISPLAY_POPULAR_TAGS)

            if (showMoreTags)
                return moveItemsToFirst(indexTags.data, isSelectedTag)
            else
                return popularTags
        }
    }, [indexTags.status, indexTags.data, isSelectedTag, showMoreTags])

    const getTagClass = (id) => {
        // 標籤外觀維持小膠囊;after: 上下各外擴 8px,點擊區湊滿 44px 高(票 34vsz),列距 gap-y-4 讓上下兩列的點擊區不重疊
        const defaultClass = "relative min-w-11 py-1 px-3 border border-2 border-blue-400 rounded-2xl text-xs font-semibold bg-slate-200 transition-colors duration-300 cursor-pointer after:absolute after:inset-x-0 after:-inset-y-2 after:content-[''] active:bg-slate-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"

        const variableClass = isSelectedTag(id) ? " bg-slate-400" : " hover:bg-slate-400"

        return defaultClass + variableClass
    }

    const handleTagClick = (e) => {
        const id = e.target.value
        const toBeSetTags = isSelectedTag(id) ? tags.filter(tagId => tagId !== id) : [...tags, id]
        setTags(toBeSetTags)
    }

    useEffect(() => {
        queryClient.invalidateQueries(indexTags.queryKey)
    }, [indexTags.queryKey, isLoggedIn, queryClient]);

    return (
        <div className={"flex flex-wrap items-center gap-x-2 gap-y-4 py-2"}>
            {
                indexTags.isSuccess &&
                displayedTags.map(({id, tag_name}) => {
                    return (
                        <button key={id}
                                className={getTagClass(id)}
                                value={id} onClick={handleTagClick}
                        >
                            {tag_name}
                        </button>
                    )
                })
            }
            <button className={"min-h-11 px-1 rounded-lg text-gray-400 hover:text-gray-800 active:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500"} onClick={() => setShowMoreTags(pre => !pre)}>
                {showMoreTags ? 'show less tags ...' : 'show more tags ...'}
            </button>
        </div>
    )
}