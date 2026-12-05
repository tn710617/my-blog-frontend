import React from "react";
import {useIntl} from "react-intl";
import SearchBoxInput from "./SearchBoxInput";
import BottomSheet from "../BottomSheet";

// 頁首放大鏡打開的文章搜尋。外框是全站共用的底部面板(決策 23vsz-1 第 3 點②,票 37vsz):
// 手機寬從底部滑上、往下滑關閉,電腦寬置中;Esc、點外面、關閉鈕、返回鍵都只關它。
export default function SearchBoxComponent({
                                               showSearchBoxComponent,
                                               setShowSearchBoxComponent,
                                               showSearchResultDropdown,
                                               setShowSearchResultDropdown
                                           }) {
    const intl = useIntl()

    const handleClose = () => {
        setShowSearchBoxComponent(false)
        setShowSearchResultDropdown(false)
    }

    return (
        <BottomSheet open={showSearchBoxComponent} onClose={handleClose}
                     title={intl.formatMessage({id: "nav.search_button"})} testId="search-sheet">
            {/* 手機寬面板先撐高,輸入框落在畫面上半、不被跳出來的鍵盤蓋住 */}
            <div className="min-h-[60dvh] lg:min-h-0">
                <SearchBoxInput showSearchResultDropdown={showSearchResultDropdown}
                                setShowSearchResultDropdown={setShowSearchResultDropdown}
                                setShowSearchBoxComponent={setShowSearchBoxComponent}
                />
            </div>
        </BottomSheet>
    )
}
