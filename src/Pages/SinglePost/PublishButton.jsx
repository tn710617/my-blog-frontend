import React from "react";
import {useIntl} from "react-intl";
import toast from "react-hot-toast";
import {MdPublish} from "react-icons/md";
import {usePublishPost} from "../../APIs/posts";
import {POST_ACTION_CLASS} from "./postActionClass";

// 文章頁選單的「發布」(決策 18-1 第 2、5 點):只在草稿上出現;按下後文章變公開,
// 建立或修改草稿時勾了 Medium 轉發的,後端在這一刻才轉。
export default function PublishButton({postId, onPublished}) {
    const intl = useIntl()
    const publishPost = usePublishPost()

    const handleClick = async () => {
        try {
            await publishPost.mutateAsync(postId)
            toast.success(intl.formatMessage({id: "toast.publish_post.published"}))
            onPublished?.()
        } catch (e) {
            toast.error(intl.formatMessage({id: "toast.publish_post.failed"}))
        }
    }

    return (
        <button type="button" onClick={handleClick} disabled={publishPost.isPending}
                className={POST_ACTION_CLASS + " font-semibold text-emerald-600 hover:text-emerald-500"}>
            <MdPublish className={"text-xl"}/>
            {intl.formatMessage({id: "show_post.publish_button"})}
        </button>
    )
}
