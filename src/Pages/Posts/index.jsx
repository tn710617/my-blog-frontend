import {AiFillTags} from "react-icons/ai";
import {BsFillPenFill} from "react-icons/bs";

import Pagination from "../../Components/Pagination";
import PostCard, {PostCardSkeletons, POST_LIST_GRID_CLASS} from "./PostCard";
import PopularTags from "./PopularTags";
import PostsInfo from "./PostsInfo";

import {useEffect, useMemo} from "react";
import {Link} from "react-router";
import {useIntl} from "react-intl";

import {useCategories} from "../../APIs/categories";
import {useIndexPosts} from "../../APIs/posts";
import {useQueryClient} from "@tanstack/react-query";

import usePageMeta from "../../hooks/usePageMeta";
import usePostListParams from "../../hooks/usePostListParams";

import {useCategoryStore, useAuthStore} from "../../stores";

export default function Posts() {
    const intl = useIntl()
    usePageMeta(intl.formatMessage({id: "page_title.home"}))
    // 頁數、分類、排序、標籤都從網址讀(票 14);改它們就是換網址
    const {page: currentPage, categoryId, sort, tags, setParams} = usePostListParams()
    const setCurrentPage = (page) => setParams({page})
    const setSort = (value) => setParams({sort: value})
    const setTags = (value) => setParams({tags: value})
    // 導覽列標示目前分類用的是 useCategoryStore;網址才是正本,這裡把它跟上(上一頁、直接開網址時也對)
    const setCategoryIdForNav = useCategoryStore((state) => state.setCategoryId)
    useEffect(() => {
        setCategoryIdForNav(categoryId)
    }, [categoryId, setCategoryIdForNav])
    const isLogIn = useAuthStore((state) => state.isLoggedIn)
    const indexCategory = useCategories()
    const indexPosts = useIndexPosts({}, currentPage, categoryId, tags, sort)
    const queryClient = useQueryClient()
    const currentCategory = useMemo(() => {
        if (indexCategory.status === 'success') {
            return indexCategory.data.find(({id}) => parseInt(id) === parseInt(categoryId))
        }
    }, [indexCategory.status, indexCategory.data, categoryId])

    const indexPostsMeta = useMemo(() => {
        if (indexPosts.status === 'success') {
            return indexPosts.data.meta
        }
    }, [indexPosts.status, indexPosts.data])

    useEffect(() => {
        queryClient.invalidateQueries(indexPosts.queryKey)
    }, [indexPosts.queryKey, isLogIn, queryClient])

    // 版面(決策 23vsz-1 第 2、6 點,票 34vsz):手機寬一欄,側欄(座右銘、熱門標籤)排在列表後面;
    // md 起文章卡片兩欄;lg 起側欄移到右邊、跟著捲動,列表回一欄;xl 起列表再變兩欄。整頁最寬 max-w-7xl 置中。
    return (
        <div className={"mx-auto flex w-full max-w-7xl flex-col gap-6 px-3 pt-6 pb-12 lg:flex-row lg:items-start lg:px-6 lg:pt-8"}>
            <div className={"min-w-0 flex-1"}>
                <div className={"flex flex-col-reverse gap-4 md:flex-row md:items-center md:justify-between"}>
                    <PostsInfo setSort={setSort} sort={sort}/>
                    {
                        currentCategory &&
                        <div
                            className={"flex min-w-0 flex-row flex-wrap gap-1 items-center border-0 border-black border-b-2 pb-1 md:justify-end md:pl-8"}>
                            <div className={"font-bold capitalize"}>
                                {currentCategory.category_name}:
                            </div>
                            <div
                                className={"text-sm"}>{currentCategory.category_description}</div>
                        </div>
                    }
                </div>
                <div className={"mt-6"}>
                    {
                        indexPosts.isPending && <PostCardSkeletons/>
                    }
                    {
                        indexPosts.isSuccess &&
                        <div className={POST_LIST_GRID_CLASS} data-testid={"post-list"}>
                            {
                                indexPosts.data.data.map(post => {
                                    return <PostCard post={post} key={post.id}/>
                                })
                            }
                        </div>
                    }
                </div>
                <div className={"mt-6"}>
                    {
                        indexPosts.isSuccess &&
                        <Pagination currentPage={currentPage} totalPages={indexPostsMeta.last_page}
                                    postsPerPage={indexPostsMeta.per_page} totalPosts={indexPostsMeta.total}
                                    setCurrentPage={setCurrentPage}/>
                    }
                </div>
            </div>
            <aside className={"flex w-full shrink-0 flex-col gap-5 lg:sticky lg:top-20 lg:w-72 xl:w-80"}>
                <div className={"border-2 rounded-xl border-green-500 p-4 bg-white shadow-lg"}>
                    <h1 className={"text-center font-semibold text-lg pb-2 border-black border-0 border-b-2 capitalize"}>
                        learn or die
                    </h1>
                    <p className={"mt-4"}>
                        {intl.formatMessage({id: "index_posts.motto"})}
                    </p>
                    {
                        isLogIn &&
                        <Link to={"create-post"}
                              className={"mt-6 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-2 text-lg font-semibold text-gray-100 select-none transition-colors duration-300 hover:bg-blue-500 active:bg-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"}>
                            <BsFillPenFill/>
                            {intl.formatMessage({id: "index_posts.store_post_button"})}
                        </Link>
                    }
                </div>
                <div className={"rounded-xl p-4 bg-white shadow-lg lg:max-h-[calc(100dvh-20rem)] lg:overflow-y-auto lg:overscroll-contain lg:no-scrollbar"}>
                    <div
                        className={"flex justify-center border-black border-0 border-b-2 pb-2 items-center gap-1"}>
                        <AiFillTags className={"text-xl"}/>
                        <h1 className={"font-semibold text-lg capitalize"}>
                            {intl.formatMessage({id: "index_posts.popular_tags"})}
                        </h1>
                    </div>
                    <div className={"mt-4"}>
                        <PopularTags tags={tags} setTags={setTags}/>
                    </div>
                </div>
            </aside>
        </div>
    )
}
