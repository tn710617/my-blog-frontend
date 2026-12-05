import React, {useEffect} from "react";
import {BsSearch} from "react-icons/bs";
import SearchResultDropdown from "./SearchResultDropdown";
import {useDebounce} from "../../hooks/useDebounce";
import {useInfinitePosts, useSemanticSearchPosts} from "../../APIs/posts";
import {useIntl} from "react-intl";
import {useSheetNavigate} from "../../hooks/useBackToClose";
import {useAuthStore} from "../../stores";
import Spinner from "../Spinner";

export default function SearchBoxInput({
                                           showSearchResultDropdown,
                                           setShowSearchResultDropdown,
                                           setShowSearchBoxComponent
                                       }) {
    const searchBoxInputIdPrefix = React.useId()
    const intl = useIntl()
    const navigate = useSheetNavigate()
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn)

    const [searchTerm, setSearchTerm] = React.useState("")
    const [searchMode, setSearchMode] = React.useState("fulltext")
    const [submittedQuery, setSubmittedQuery] = React.useState("")
    const [selectedResultIndex, setSelectedResultIndex] = React.useState(-1)
    const searchBoxInputRef = React.useRef()

    // Semantic search is admin-only; without a login the toggle is hidden and we stay on fulltext.
    const isSemantic = isLoggedIn && searchMode === "semantic"

    const debouncedSearchTerm = useDebounce(searchTerm, 1000)
    const infinitePosts = useInfinitePosts({enabled: ! isSemantic && debouncedSearchTerm.length !== 0}, null, [], null, debouncedSearchTerm)
    // Semantic queries hit OpenAI per request, so they fire on submit (Enter) only, never per keystroke.
    const semanticPosts = useSemanticSearchPosts(submittedQuery, {enabled: isSemantic && submittedQuery !== ""})

    const activeResult = isSemantic ? semanticPosts : infinitePosts
    const activeTerm = isSemantic ? submittedQuery : debouncedSearchTerm

    const handleSearchBoxInputChanged = (event) => {
        const value = event.target.value
        setSearchTerm(value)
        setSelectedResultIndex(-1) // Reset selection when search term changes

        if (value === '') {
            setShowSearchResultDropdown(false)
            return
        }

        // In semantic mode the dropdown only appears after the user submits (Enter).
        if (isSemantic) {
            return
        }

        setShowSearchResultDropdown(true)
    }

    const handleModeChange = (mode) => {
        setSearchMode(mode)
        setSelectedResultIndex(-1)
        setSubmittedQuery("")
        setShowSearchResultDropdown(mode === "fulltext" && searchTerm !== "")
    }

    const handleKeyDown = (event) => {
        // Ignore keys fired while an IME is composing (e.g. pressing Enter to pick a
        // Chinese candidate), otherwise it would wrongly trigger search/navigation.
        if (event.nativeEvent.isComposing || event.keyCode === 229) {
            return
        }

        const allResults = activeResult.isSuccess ? activeResult.data.pages.flatMap(page => page.data) : []

        if (event.key === 'ArrowDown') {
            if (! showSearchResultDropdown) return
            event.preventDefault()
            setSelectedResultIndex(prev => prev < allResults.length - 1 ? prev + 1 : prev)
        } else if (event.key === 'ArrowUp') {
            if (! showSearchResultDropdown) return
            event.preventDefault()
            setSelectedResultIndex(prev => prev > -1 ? prev - 1 : -1)
        } else if (event.key === 'Enter') {
            const selectedPost = selectedResultIndex >= 0 ? allResults[selectedResultIndex] : null
            if (selectedPost) {
                event.preventDefault()
                navigate(`/single-post?post_id=${selectedPost.id}`)
                setShowSearchBoxComponent(false)
                return
            }

            // Semantic mode: Enter submits the query.
            if (isSemantic && searchTerm.trim() !== '') {
                event.preventDefault()
                setSelectedResultIndex(-1)
                setSubmittedQuery(searchTerm.trim())
                setShowSearchResultDropdown(true)
            }
        }
    }

    useEffect(() => {
        searchBoxInputRef.current.focus()
    })

    return (
        <div className={"text-gray-400"}>
            {
                isLoggedIn &&
                <div className={"flex items-center gap-1 mb-2 text-sm"}>
                    <button
                        type={"button"}
                        onClick={() => handleModeChange("fulltext")}
                        className={`min-h-[44px] px-3 rounded select-none active:scale-95 ${searchMode === "fulltext" ? "bg-emerald-400 text-white" : "text-gray-500 hover:bg-gray-100"}`}
                    >
                        {intl.formatMessage({id: "nav.search_box.mode.fulltext"})}
                    </button>
                    <button
                        type={"button"}
                        onClick={() => handleModeChange("semantic")}
                        className={`min-h-[44px] px-3 rounded select-none active:scale-95 ${searchMode === "semantic" ? "bg-emerald-400 text-white" : "text-gray-500 hover:bg-gray-100"}`}
                    >
                        {intl.formatMessage({id: "nav.search_box.mode.semantic"})}
                    </button>
                </div>
            }
            <div className={"flex min-h-[48px] items-center justify-start gap-2 rounded-xl border-2 border-gray-200 bg-white px-3 text-base focus-within:border-indigo-300"}>
                <label htmlFor={`${searchBoxInputIdPrefix}-search-box`}>
                    <BsSearch/>
                </label>
                <input
                    id={`${searchBoxInputIdPrefix}-search-box`}
                    type={'text'}
                    inputMode={'search'}
                    enterKeyHint={'search'}
                    ref={searchBoxInputRef}
                    placeholder={intl.formatMessage({id: isSemantic ? "nav.search_box.placeholder.semantic" : "nav.search_box.placeholder"})}
                    className={"border-0 outline-none w-full bg-transparent text-base text-gray-900 placeholder:text-gray-400 peer"}
                    onChange={handleSearchBoxInputChanged}
                    onKeyDown={handleKeyDown}
                />
            </div>
            {
                showSearchResultDropdown && activeTerm !== '' && (
                    activeResult.isFetching && ! activeResult.isSuccess
                        ?
                        <div className={"mt-3 flex items-center justify-center gap-2 text-base text-gray-400"}>
                            <Spinner className={"!text-emerald-400"}/>
                            <span>{intl.formatMessage({id: "nav.search_box.searching"})}</span>
                        </div>
                        :
                        activeResult.isSuccess &&
                        <SearchResultDropdown searchTerm={activeTerm} searchedPosts={activeResult}
                                              setShowSearchBoxComponent={setShowSearchBoxComponent}
                                              selectedResultIndex={selectedResultIndex}
                                              paginated={! isSemantic}/>
                )
            }
        </div>
    )
}
