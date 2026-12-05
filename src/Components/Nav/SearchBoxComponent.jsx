import React, {useEffect} from "react";
import SearchBoxInput from "./SearchBoxInput";

export default function SearchBoxComponent({
                                               showSearchBoxComponent,
                                               setShowSearchBoxComponent,
                                               showSearchResultDropdown,
                                               setShowSearchResultDropdown
                                           }) {
    const handleComponentClick = () => {
        setShowSearchBoxComponent(false)
        setShowSearchResultDropdown(false)
    }

    useEffect(() => {
        // when ESC key is pressed, close the search box
        const handleEscKey = (event) => {
            if (event.key === 'Escape') {
                setShowSearchBoxComponent(false)
                setShowSearchResultDropdown(false)
            }
        }
        document.addEventListener('keydown', handleEscKey)
        return () => {
            document.removeEventListener('keydown', handleEscKey)
        }
    }, [setShowSearchBoxComponent, setShowSearchResultDropdown]);

    return (
        <div
            className={`fixed inset-0 overflow-y-auto overscroll-contain px-4 backdrop-blur-sm z-[60] ${showSearchBoxComponent || 'hidden'}`}
            onClick={handleComponentClick}
        >
            <SearchBoxInput showSearchResultDropdown={showSearchResultDropdown}
                            setShowSearchResultDropdown={setShowSearchResultDropdown}
                            setShowSearchBoxComponent={setShowSearchBoxComponent}
            />
        </div>
    )
}