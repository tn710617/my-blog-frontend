import React from "react";
import {useIntl} from "react-intl";

// 「代表作」勾選(決策 18-1 第 8 點):依標籤篩的文章列表把代表作排最前,首頁照時間不變。
export default function IsFeaturedCheckbox({form, setForm}) {
    const intl = useIntl()
    return (
        <label className={"flex shrink-0 items-center gap-2 h-12 px-3 text-lg border border-gray-300 rounded-md shadow-sm bg-white cursor-pointer whitespace-nowrap select-none transition-colors hover:bg-gray-50 active:bg-gray-100 has-[:focus-visible]:ring has-[:focus-visible]:ring-indigo-200"}>
            <input
                type={"checkbox"}
                className={"h-5 w-5"}
                checked={!!form.is_featured}
                onChange={(event) => setForm({...form, is_featured: event.target.checked})}
            />
            {intl.formatMessage({id: "store_post.is_featured.label"})}
        </label>
    )
}
