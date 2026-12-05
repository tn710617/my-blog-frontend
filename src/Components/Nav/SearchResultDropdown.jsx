import React from "react";
import NoSearchResult from "./NoSearchResult";
import SearchResult from "./SearchResult";
import LoadMorePageComponent from "../LoadMorePageComponent";
import {useIntl} from "react-intl";

export default function SearchResultDropdown({searchTerm, searchedPosts, setShowSearchBoxComponent, selectedResultIndex, paginated = true}) {
    const hasPosts = searchedPosts.data.pages[0].data.length !== 0
    const intl = useIntl()

    return (
        // 結果清單不自己捲,捲動交給外框(共用底部面板的內容區)
        <div>
            <hr className={"mt-1 mb-1"}/>
            {
                hasPosts
                    ?
                    <div>
                        <div className={"mt-2"}>
                            <SearchResult searchedPosts={searchedPosts}
                                          setShowSearchBoxComponent={setShowSearchBoxComponent}
                                          selectedResultIndex={selectedResultIndex}/>
                        </div>
                        {
                            paginated &&
                            <div className={"mt-2 text-center"}>
                                <LoadMorePageComponent pagination={searchedPosts}
                                                       loadMoreText={intl.formatMessage({id: "load_more_page_component.load_more_button"})}
                                                       lastPageText={intl.formatMessage({id: "load_more_page_component.is_last_page"})}
                                                       loadingText={intl.formatMessage({id: "load_more_page_component.is_loading"})}
                                />

                            </div>
                        }
                    </div>
                    :
                    <div className={"mt-2"}>
                        <NoSearchResult searchTerm={searchTerm}/>
                    </div>
            }
        </div>
    )
}