import React from "react";
import {FormattedDate, useIntl} from "react-intl";
import {Link} from "react-router";
import {useRelatedPosts} from "../../APIs/posts";

// 文章頁最後的「相關文章」(票 15,決策 17-1 第 8 點)。
// 照本篇的語系挑(不照介面語系),標題才跟介面語系。
// 本篇沒有標籤、還在載入、載入失敗、或找不到其他同標籤文章,整區都不畫,不留空的區塊。
export default function RelatedPosts({post}) {
    const intl = useIntl()
    const tagIds = (post.tags ?? []).map(({id}) => id)
    const {isSuccess, data} = useRelatedPosts(post.id, tagIds, post.locale)

    if (!isSuccess || data.length === 0) {
        return null
    }

    return (
        <section aria-labelledby={"related-posts-title"} className={"mt-6 pt-6 border-t border-gray-200"}>
            <h2 id={"related-posts-title"} className={"font-semibold text-2xl mb-4"}>
                {intl.formatMessage({id: "show_post.related_posts.title"})}
            </h2>
            <ul className={"flex flex-col gap-3"}>
                {
                    data.map(({id, post_title, created_at}) => (
                        <li key={id}>
                            <Link to={`/single-post?post_id=${id}`}
                                  className={"block rounded-xl bg-white shadow p-4 hover:shadow-lg active:bg-gray-100 transition duration-300 group focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500"}>
                                <span className={"block font-bold text-lg border-0 border-b-2 border-b-transparent group-hover:border-blue-400 w-fit"}>
                                    {post_title}
                                </span>
                                <span className={"block mt-1 text-sm text-gray-400"}>
                                    <FormattedDate value={created_at} year={"numeric"} month={"long"} day={"numeric"}/>
                                </span>
                            </Link>
                        </li>
                    ))
                }
            </ul>
        </section>
    )
}
