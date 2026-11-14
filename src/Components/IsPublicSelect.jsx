import React from "react";
import {useIntl} from "react-intl";

// 文章狀態三選一(決策 18-1 第 2 點):公開 / 不公開(永遠不公開、自己看) / 草稿(等審、按發布才公開)。
// 後端存成 is_public 與 is_draft 兩欄;草稿一律不公開(後端 CLAUDE.md〈Drafts, publishing…〉)。
export const toPostStatus = (form) => form.is_draft ? "draft" : (form.is_public ? "public" : "private")

export default function IsPublicSelect({form, setForm}) {
    const intl = useIntl()
    const handleChange = (event) => {
        const status = event.target.value
        setForm({...form, is_public: status === "public", is_draft: status === "draft"})
    }
    return (
        <select
            aria-label={intl.formatMessage({id: "store_post.status.label"})}
            className={"w-full h-12 text-lg border border-gray-300 rounded-md shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 outline-0 pl-3 appearance-none"}
            value={toPostStatus(form)}
            onChange={handleChange}
        >
            <option value={"public"}>{intl.formatMessage({id: "store_post.is_public.option.public"})}</option>
            <option value={"private"}>{intl.formatMessage({id: "store_post.is_public.option.private"})}</option>
            <option value={"draft"}>{intl.formatMessage({id: "store_post.is_public.option.draft"})}</option>
        </select>
    )
}
