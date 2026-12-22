import React from "react";
import {useIntl} from "react-intl";
import {MdSettings} from "react-icons/md";
import Passkeys from "../Passkeys";
import AiKeys from "./AiKeys";
import PendingDrafts from "./PendingDrafts";
import PendingRevisions from "./PendingRevisions";
import TagManagement from "./TagManagement";
import usePageMeta from "../../hooks/usePageMeta";

// 後台設定頁(決策 18-1 第 5、6 點;21vsz-1 第 6 點;31ve4-1 第 13 點):待審修訂版、待審草稿、標籤管理、AI 鑰匙、passkey 管理五區。
// 導覽列上原本的 passkey 按鈕收成這一個入口(Nav/SettingsButton.jsx),入口上顯示待審篇數。
// 版面(決策 23vsz-1 第 2、6 點,票 36vsz):手機寬四區一欄;lg 起整頁最寬 max-w-6xl、分左右兩欄 ——
// 左邊待審草稿與標籤管理,右邊 AI 鑰匙與 passkey。
// 待審修訂版放在兩欄上方、佔滿整寬,電腦寬才放得下原文與修訂並排(決策 31ve4-1 第 13 點)。
export default function Settings() {
    const intl = useIntl()
    usePageMeta(intl.formatMessage({id: "page_title.settings"}))

    return (
        <div className="mx-auto w-full max-w-3xl px-4 py-8 lg:max-w-6xl lg:px-6">
            <div className="mb-6 flex items-center gap-2 text-2xl">
                <MdSettings aria-hidden="true"/>
                <h1 className="font-semibold">{intl.formatMessage({id: "settings.title"})}</h1>
            </div>
            <div className="mb-6">
                <PendingRevisions/>
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
                <div className="flex min-w-0 flex-col gap-6">
                    <PendingDrafts/>
                    <TagManagement/>
                </div>
                <div className="flex min-w-0 flex-col gap-6">
                    <AiKeys/>
                    <Passkeys/>
                </div>
            </div>
        </div>
    )
}
