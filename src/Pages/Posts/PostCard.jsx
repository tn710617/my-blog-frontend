import React from "react";
import lodash from "lodash";
import PostTags from "../../Components/PostTags";
import PostMetadata from "../../Components/PostMetadata";
import HiddenPreview from "../../Components/HiddenPreview";
import {Link} from "react-router";
import removeMd from "remove-markdown";

// 標題是指向文章網址的真連結(票 14):中鍵開新分頁、鍵盤點得到、搜尋引擎從首頁跟得進每一篇。
// 它的 after: 墊層鋪滿整張卡片,所以點卡片空白處照舊進文章,外觀不變。
export default function PostCard({post}) {
    const {id, post_title, post_content, tags, is_preview_displayed} = post

    return (
        <div className={"mt-6 p-6 flex flex-col gap-2 rounded-xl bg-white shadow-xl relative"}>
            <div className={"cursor-pointer group"}>
                <Link to={`/single-post?post_id=${id}`}
                      className={"block font-bold text-xl mb-2 border-0 border-b-2 border-b-transparent group-hover:border-blue-400 after:absolute after:inset-0"}>
                    {post_title}
                </Link>
                {is_preview_displayed ? (
                    <p className={"text-gray-400 group-hover:text-gray-500"}>{lodash.truncate(removeMd(post_content), {
                        length: 200,
                        omission: "..."
                    })}</p>
                ) : (
                    <HiddenPreview />
                )}
            </div>
            <PostTags tags={tags}/>
            <PostMetadata postData={post}/>
        </div>
    )
}

// 列表資料回來前的佔位外框(票 14):跟文章卡片同一個外框,內容換成灰條
export function PostCardSkeletons({count = 3}) {
    return (
        <div data-testid={"post-list-skeleton"} aria-busy={"true"}>
            {
                Array.from({length: count}, (_, index) => (
                    <div key={index}
                         className={"mt-6 p-6 flex flex-col gap-3 rounded-xl bg-white shadow-xl animate-pulse"}>
                        <div className={"h-6 w-2/3 rounded bg-gray-200"}/>
                        <div className={"h-4 w-full rounded bg-gray-200"}/>
                        <div className={"h-4 w-5/6 rounded bg-gray-200"}/>
                        <div className={"h-4 w-1/3 rounded bg-gray-200 mt-2"}/>
                    </div>
                ))
            }
        </div>
    )
}
