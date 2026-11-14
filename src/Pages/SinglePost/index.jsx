import React, {useMemo} from "react";
import PostBody from "./PostBody";
import {useSearchParams} from "react-router";
import {useIntl} from "react-intl";
import {useShowPost} from "../../APIs/posts";
import PostMetadata from "../../Components/PostMetadata";
import PostTags from "../../Components/PostTags";
import {useAuthStore} from "../../stores";
import EditButton from "./EditButton";
import DeleteButton from "./DeleteButton";
import PublishButton from "./PublishButton";
import useScrollToHash from "./useScrollToHash";
import NotFound from "../../Components/NotFound";
import usePageMeta, {toDescription} from "../../hooks/usePageMeta";
import RelatedPosts from "./RelatedPosts";

export default function SinglePost() {
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn)
    const [searchParams] = useSearchParams()
    // Sanitize post_id to digits only, handling cases like trailing punctuation from Markdown links
    const rawPostId = searchParams.get("post_id")
    const postId = rawPostId ? (rawPostId.match(/\d+/)?.[0] || null) : null
    const intl = useIntl()

    const {isSuccess, isError, error, data, refetch} = useShowPost(postId, {
        enabled: !!postId,
    })

    // 找不到頁(票 13):網址沒帶文章編號,或文章不存在(API 回 404)。
    // 訪客開不公開的文章時,後端(PostPolicy::view)回 403、不帶內容,`useAxios` 導回首頁,不會走到這裡。
    // isHidden 只是防禦:萬一回應是 200 而 is_public 為 false,未登入時也不露出內容。
    const isHidden = isSuccess && data.is_public === false && !isLoggedIn
    const isNotFound = !postId || (isError && error?.response?.status === 404) || isHidden
    const isShown = isSuccess && !isHidden

    useScrollToHash(isShown)

    const description = useMemo(() => isShown ? toDescription(data.post_content) : null, [isShown, data])
    usePageMeta(isShown ? data.post_title : null, description)

    if (isNotFound) {
        return <NotFound/>
    }

    return (
        isShown ?
        <div className={"m-4 flex justify-between"}>
            <div className={"lg:block hidden lg:1/12 xl:w-1/6"}/>
            <div className={"flex flex-col gap-4 rounded-xl w-full 2xl:w-7/12 shadow-xl bg-gray-50 px-4 py-7"}>
                {data.is_draft &&
                    <div>
                        <span data-testid={"draft-badge"}
                              className={"inline-block rounded-full bg-amber-100 px-3 py-0.5 text-sm font-semibold text-amber-800"}>
                            {intl.formatMessage({id: "show_post.draft_badge"})}
                        </span>
                    </div>}
                <div className={"font-semibold text-4xl"}>{data.post_title}</div>
                {
                    isLoggedIn &&
                    <div className={"flex flex-wrap gap-2 text-gray-400"}>
                        {/* 發布只對草稿有效(決策 18-1 第 2 點),公開與不公開文章不出現這一顆 */}
                        {data.is_draft && <>
                            <PublishButton postId={postId} onPublished={refetch}/>
                            <span>•</span>
                        </>}
                        <EditButton postId={postId}/>
                        <span>•</span>
                        <DeleteButton postId={postId}/>
                    </div>
                }
                <PostMetadata postData={data}/>
                <PostTags tags={data.tags}/>
                <PostBody content={data.post_content}/>
                {/* 只在正常畫面這一支裡:找不到頁不去查相關文章(票 13 交辦) */}
                <RelatedPosts post={data}/>
            </div>
            <div className={"lg:block hidden lg:1/12 xl:w-1/6"}/>
        </div>
        : isError ? (
          <div className="m-4 flex justify-center">
            <div className="rounded-xl w-full 2xl:w-7/12 bg-red-50 text-red-700 px-4 py-6 shadow">
              {intl.formatMessage({id: "show_post.load_failed"})}
            </div>
          </div>
        ) : <PostSkeleton/>
    )
}

// 文章資料回來前的佔位外框(票 14):跟文章同一個外框,內容換成灰條
function PostSkeleton() {
    return (
        <div className={"m-4 flex justify-between"} data-testid={"post-skeleton"} aria-busy={"true"}>
            <div className={"lg:block hidden lg:1/12 xl:w-1/6"}/>
            <div className={"flex flex-col gap-4 rounded-xl w-full 2xl:w-7/12 shadow-xl bg-gray-50 px-4 py-7 animate-pulse"}>
                <div className={"h-10 w-3/4 rounded bg-gray-200"}/>
                <div className={"h-4 w-1/2 rounded bg-gray-200"}/>
                <div className={"h-4 w-1/3 rounded bg-gray-200"}/>
                <div className={"flex flex-col gap-3 mt-4"}>
                    <div className={"h-4 w-full rounded bg-gray-200"}/>
                    <div className={"h-4 w-full rounded bg-gray-200"}/>
                    <div className={"h-4 w-11/12 rounded bg-gray-200"}/>
                    <div className={"h-4 w-4/5 rounded bg-gray-200"}/>
                </div>
            </div>
            <div className={"lg:block hidden lg:1/12 xl:w-1/6"}/>
        </div>
    )
}
