import React from "react";
import {NavLink} from "react-router";
import {useIntl} from "react-intl";
import {MdOutlineArticle, MdOutlineMap, MdOutlinePersonOutline, MdOutlineTimeline, MdOutlineVibration} from "react-icons/md";

// 主要導覽的五格(決策 23vsz-1 第 3 點③、第 5 點):手機寬排在底部一排,電腦寬排在上方導覽。
// 兩種寬度是同一份清單、同一個元件,改導覽只改這裡。動作偵測要登入,未登入點了由 ProtectedRoute 打開登入小視窗。
export const MAIN_NAV_ITEMS = [
    {to: "/", labelId: "nav.tab.posts", Icon: MdOutlineArticle, end: true},
    {to: "/timeline", labelId: "nav.tab.timeline", Icon: MdOutlineTimeline},
    {to: "/travel-pins-new", labelId: "nav.travel_pins", Icon: MdOutlineMap},
    {to: "/motion-detector", labelId: "nav.motion_detector", Icon: MdOutlineVibration},
    {to: "/about", labelId: "nav.tab.about", Icon: MdOutlinePersonOutline},
]

const PLACEMENT_CLASSES = {
    bottom: {
        nav: "fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]",
        list: "flex",
        item: "flex-1",
        link: "flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium leading-tight transition-colors select-none active:bg-gray-100",
        active: "text-indigo-600",
        idle: "text-gray-500",
        icon: "h-6 w-6",
    },
    top: {
        nav: "",
        list: "flex items-center gap-0.5 xl:gap-1",
        item: "",
        link: "flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl px-2.5 xl:px-3 text-sm font-medium transition-colors select-none hover:bg-gray-200/70 hover:text-gray-900 active:bg-gray-300/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500",
        active: "bg-white text-indigo-600 shadow-sm",
        idle: "text-gray-600",
        icon: "h-5 w-5",
    },
}

export default function MainNavLinks({placement}) {
    const intl = useIntl()
    const classes = PLACEMENT_CLASSES[placement]
    return (
        <nav
            aria-label={intl.formatMessage({id: "nav.main_navigation"})}
            data-testid="main-nav"
            data-placement={placement}
            className={classes.nav}
        >
            <ul className={classes.list}>
                {MAIN_NAV_ITEMS.map(({to, labelId, Icon, end}) => (
                    <li key={to} className={classes.item}>
                        <NavLink
                            to={to}
                            end={end}
                            className={({isActive}) => `${classes.link} ${isActive ? classes.active : classes.idle}`}
                        >
                            <Icon className={classes.icon} aria-hidden="true"/>
                            <span>{intl.formatMessage({id: labelId})}</span>
                        </NavLink>
                    </li>
                ))}
            </ul>
        </nav>
    )
}
