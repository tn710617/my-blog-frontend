import logo from "../../Images/favicon-2.png"
import {lazy, Suspense, useEffect, useState} from "react";
import {Link, useLocation} from "react-router";
import {useIntl} from "react-intl";
import {MdOutlineEdit, MdOutlinePersonOutline, MdSearch} from "react-icons/md";
import {useCategories} from "../../APIs/categories";
import Categories from "./Categories";
import SearchBoxComponent from "./SearchBoxComponent";
import {useLogout} from "../../APIs/auth";
import {useAuthStore, useLoginModalStore} from "../../stores";
import LogoutButton from "./LogoutButton";
import LoginButton from "./LoginButton";
import SettingsButton from "./SettingsButton";
import LocaleDropdown from "./LocaleDropdown";
import MainNavLinks from "./MainNavLinks";
import MePanel from "./MePanel";
import useScrollDirection from "../../hooks/useScrollDirection";
import useIsDesktop from "../../hooks/useIsDesktop";

// 旅遊地圖的搜尋框用到地圖套件,只在旅遊地圖頁出現 ⇒ 到那一頁才載入(票 12)
const TravelPinsSearchBar = lazy(() => import("./TravelPinsSearchBar"))
const TravelPinsMobileSearchModal = lazy(() => import("./TravelPinsMobileSearchModal"))

const ICON_BUTTON_CLASS = "flex h-11 w-11 items-center justify-center rounded-full text-gray-700 transition-colors hover:bg-gray-200/70 active:bg-gray-300/70 select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500"

const dispatchTravelPinsLocation = (location) => {
    // 與旅遊地圖頁溝通:頁面聽這個事件把地圖移過去
    window.dispatchEvent(new CustomEvent('travelPinsLocationSelect', {detail: location}))
}

// 全站唯一一份導覽(決策 23vsz-1 第 2、3、5 點):
// - 手機寬:頂端細頁首(左網站名稱、右「我的」),主要導覽是底部一排五格(MainNavLinks),
//   「我的」打開共用底部面板(MePanel);
// - 電腦寬:同樣五格排在上方導覽,語言、登入 / 管理者入口排在右側。
// 守它的是 Nav.test.js。
export default function Nav() {
    const intl = useIntl()
    const isDesktop = useIsDesktop()
    const [showMePanel, setShowMePanel] = useState(false)
    const [showSearchBoxComponent, setShowSearchBoxComponent] = useState(false)
    const [showSearchResultDropdown, setShowSearchResultDropdown] = useState(false)
    const [showMobileSearchModal, setShowMobileSearchModal] = useState(false)

    const location = useLocation()
    const scrollDirection = useScrollDirection()
    const indexCategories = useCategories()

    const isOnTravelPinsPage = location.pathname === '/travel-pins' || location.pathname === '/travel-pins-new'
    // 文章分類只跟文章列表有關,只在首頁那一列出現
    const isOnPostList = location.pathname === '/'

    const handleSearchBoxButtonClick = () => {
        setShowSearchBoxComponent(!showSearchBoxComponent)
        setShowSearchResultDropdown(true)
    }

    useEffect(() => {
        document.body.style.overflow = showSearchBoxComponent ? 'hidden' : 'unset'
    }, [showSearchBoxComponent])

    // 從手機寬拉到電腦寬時,「我的」面板的內容已經排在上方導覽,面板收掉
    useEffect(() => {
        if (isDesktop) setShowMePanel(false)
    }, [isDesktop])

    return (
        <>
            <header
                data-testid="site-header"
                className={`sticky top-0 z-50 bg-gray-50 shadow-sm pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] transition-transform duration-300 ${
                    scrollDirection === "down" ? "-translate-y-full" : "translate-y-0"
                }`}>
                <div className={"mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-3 lg:h-16 lg:px-6"}>
                    <Link
                        to={"/"}
                        className={"flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl pr-2 select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500"}
                    >
                        <img alt={""} src={logo} className={"w-8 rounded lg:w-10"}/>
                        <span className={"whitespace-nowrap text-lg font-black lg:text-xl xl:text-2xl"}>Learn or Die</span>
                    </Link>

                    {isDesktop && <MainNavLinks placement="top"/>}

                    <div className={"flex items-center gap-1 lg:gap-3"}>
                        {isOnTravelPinsPage && (isDesktop ? (
                            <div className="w-72 xl:w-80">
                                <Suspense fallback={null}>
                                    <TravelPinsSearchBar onLocationSelect={dispatchTravelPinsLocation}/>
                                </Suspense>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setShowMobileSearchModal(true)}
                                aria-label={intl.formatMessage({id: "nav.search_button"})}
                                className={ICON_BUTTON_CLASS}
                            >
                                <MdSearch className="h-6 w-6" aria-hidden="true"/>
                            </button>
                        ))}

                        {!isOnTravelPinsPage && (
                            <button
                                type="button"
                                onClick={handleSearchBoxButtonClick}
                                aria-label={intl.formatMessage({id: "nav.search_button"})}
                                className={isDesktop
                                    ? "flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-200/70 hover:text-gray-900 active:bg-gray-300/70 select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500"
                                    : ICON_BUTTON_CLASS}
                            >
                                <MdSearch className={isDesktop ? "h-5 w-5" : "h-6 w-6"} aria-hidden="true"/>
                                {isDesktop && <span className="hidden whitespace-nowrap xl:inline">{intl.formatMessage({id: "nav.search_button"})}</span>}
                            </button>
                        )}

                        {isDesktop ? <DesktopAccount/> : (
                            <button
                                type="button"
                                onClick={() => setShowMePanel(true)}
                                aria-haspopup="dialog"
                                className={"flex min-h-[44px] items-center gap-1 rounded-full px-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200/70 active:bg-gray-300/70 select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500"}
                            >
                                <MdOutlinePersonOutline className="h-6 w-6" aria-hidden="true"/>
                                <span>{intl.formatMessage({id: "nav.me"})}</span>
                            </button>
                        )}
                    </div>
                </div>
                {
                    indexCategories.isSuccess && isOnPostList &&
                    <div className={"mx-auto max-w-7xl px-3 pb-2 lg:px-6"}>
                        <Categories categories={indexCategories.data}/>
                    </div>
                }
            </header>

            {!isDesktop && <MainNavLinks placement="bottom"/>}
            {!isDesktop && <MePanel open={showMePanel} onClose={() => setShowMePanel(false)}/>}

            <SearchBoxComponent showSearchBoxComponent={showSearchBoxComponent}
                                setShowSearchBoxComponent={setShowSearchBoxComponent}
                                showSearchResultDropdown={showSearchResultDropdown}
                                setShowSearchResultDropdown={setShowSearchResultDropdown}/>

            {isOnTravelPinsPage && !isDesktop && (
                <Suspense fallback={null}>
                    <TravelPinsMobileSearchModal
                        isOpen={showMobileSearchModal}
                        onClose={() => setShowMobileSearchModal(false)}
                        onLocationSelect={dispatchTravelPinsLocation}
                    />
                </Suspense>
            )}
        </>
    )
}

// 電腦寬上方導覽右側:語言、登入;管理者登入後是寫文章、設定(含待審篇數)、登出。
// 與手機版「我的」面板(MePanel)是同一組東西。1024~1279px 語言只留國旗、搜尋只留圖示;
// 管理者那三顆不到 1536px 只留圖示(名字在 aria-label 與 title),否則 1440 寬排不下一行。
function DesktopAccount() {
    const intl = useIntl()
    // 登入一律先開登入小視窗,主按鈕是 passkey(決策 15-1 第 3 點);不在這裡直接叫錢包
    const setShowLoginModal = useLoginModalStore((state) => state.setShowLoginModal)
    const logout = useLogout()
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn)

    return (
        <div className={"flex items-center gap-2"} data-testid="desktop-account">
            <LocaleDropdown/>
            {isLoggedIn ? (
                <>
                    <Link
                        to={"/create-post"}
                        aria-label={intl.formatMessage({id: "nav.create_post"})}
                        title={intl.formatMessage({id: "nav.create_post"})}
                        className={"flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50 active:bg-indigo-100 select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500"}
                    >
                        <MdOutlineEdit className="h-5 w-5" aria-hidden="true"/>
                        <span className="hidden whitespace-nowrap 2xl:inline">{intl.formatMessage({id: "nav.create_post"})}</span>
                    </Link>
                    <SettingsButton/>
                    <LogoutButton onClick={async () => await logout.mutateAsync()} isLoading={logout.isPending}/>
                </>
            ) : (
                <LoginButton onClick={() => setShowLoginModal(true)} isLoading={false}/>
            )}
        </div>
    )
}
