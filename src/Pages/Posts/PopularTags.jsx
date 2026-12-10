import React, {useEffect, useMemo} from "react";
import {useIndexPopularTags, useTags, useTagsByIds} from "../../APIs/tags";
import {useAuthStore} from "../../stores";
import {useQueryClient} from "@tanstack/react-query";

const DISPLAY_POPULAR_TAGS = 10
const PLACEHOLDER_DELAY_MS = 300
const PLACEHOLDER_WIDTHS = ["w-20", "w-14", "w-16", "w-20", "w-24", "w-24", "w-14", "w-14", "w-16", "w-12"]

function PopularTagsPlaceholder() {
    const [visible, setVisible] = React.useState(false)
    useEffect(() => {
        const timer = setTimeout(() => setVisible(true), PLACEHOLDER_DELAY_MS)
        return () => clearTimeout(timer)
    }, [])
    return PLACEHOLDER_WIDTHS.map((width, index) => (
        <div key={index} data-testid={"popular-tags-placeholder"} aria-hidden={"true"}
             className={`h-7 rounded-2xl bg-gray-200 ${width} ${visible ? "animate-pulse" : "invisible"}`}/>
    ))
}

// 先只要熱門前 10 個、按「更多」才抓全部標籤,登入與否同一組(決策 25vsz-1 第 3 點)
// setTags 換網址上的標籤(票 14:列表參數放在網址上,換標籤時分類與排序留著、回到第一頁)
export default function PopularTags({tags, setTags}) {
    const [showMoreTags, setShowMoreTags] = React.useState(false)
    const popularTags = useIndexPopularTags()
    const allTags = useTags({enabled: showMoreTags})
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

    const topTags = useMemo(
        () => (popularTags.data ?? []).slice(0, DISPLAY_POPULAR_TAGS),
        [popularTags.data]
    )
    const selectedOutsideTop = popularTags.isSuccess
        ? tags.filter((id) => !topTags.some((tag) => tag.id.toString() === id))
        : []
    const selectedTagDetails = useTagsByIds(selectedOutsideTop)

    const showingAll = showMoreTags && allTags.isSuccess
    const displayedTags = useMemo(() => {
        if (showingAll)
            return moveItemsToFirst(allTags.data, isSelectedTag)
        const extra = selectedTagDetails.filter(({id}) => !topTags.some((tag) => tag.id === id))
        return moveItemsToFirst([...extra, ...topTags], isSelectedTag)
    }, [showingAll, allTags.data, selectedTagDetails, topTags, isSelectedTag])

    const getTagClass = (id) => {
        // 標籤外觀維持小膠囊;after: 上下各外擴 8px,點擊區湊滿 44px 高(票 34vsz),列距 gap-y-4 讓上下兩列的點擊區不重疊
        const defaultClass = "relative min-w-11 max-w-full [overflow-wrap:anywhere] py-1 px-3 border border-2 border-blue-400 rounded-2xl text-xs font-semibold bg-slate-200 transition-colors duration-300 cursor-pointer after:absolute after:inset-x-0 after:-inset-y-2 after:content-[''] active:bg-slate-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"

        const variableClass = isSelectedTag(id) ? " bg-slate-400" : " hover:bg-slate-400"

        return defaultClass + variableClass
    }

    const handleTagClick = (e) => {
        const id = e.target.value
        const toBeSetTags = isSelectedTag(id) ? tags.filter(tagId => tagId !== id) : [...tags, id]
        setTags(toBeSetTags)
    }

    useEffect(() => {
        queryClient.invalidateQueries({queryKey: ['popular-tags']})
        queryClient.invalidateQueries({queryKey: ['tags']})
    }, [isLoggedIn, queryClient]);

    return (
        <div className={"flex flex-wrap items-center gap-x-2 gap-y-4 py-2"} data-testid={"popular-tags"}
             aria-busy={popularTags.isPending ? "true" : undefined}>
            {popularTags.isPending && !showingAll && <PopularTagsPlaceholder/>}
            {
                (popularTags.isSuccess || showingAll) &&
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