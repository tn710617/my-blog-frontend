import React from "react";
import {useIntl} from "react-intl";
import {MdSettings} from "react-icons/md";
import Passkeys from "../Passkeys";
import AiKeys from "./AiKeys";
import PendingDrafts from "./PendingDrafts";
import TagManagement from "./TagManagement";
import usePageMeta from "../../hooks/usePageMeta";

// 後台設定頁(決策 18-1 第 5、6 點;決策 21vsz-1 第 6 點加標籤管理):待審草稿、標籤管理、AI 鑰匙、passkey 管理四區。
// 導覽列上原本的 passkey 按鈕收成這一個入口(Nav/SettingsButton.jsx),入口上顯示待審篇數。
export default function Settings() {
    const intl = useIntl()
    usePageMeta(intl.formatMessage({id: "page_title.settings"}))

    return (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8">
            <div className="flex items-center gap-2 text-2xl">
                <MdSettings aria-hidden="true"/>
                <h1 className="font-semibold">{intl.formatMessage({id: "settings.title"})}</h1>
            </div>
            <PendingDrafts/>
            <TagManagement/>
            <AiKeys/>
            <Passkeys/>
        </div>
    )
}
