import React from "react";
import {useIntl} from "react-intl";

// 電腦版上方導覽右側用(管理者才看得到);寬度不到 1536px 時只留圖示,名字放在 aria-label 與 title
export default function LogoutButton({onClick, isLoading}) {
    const intl = useIntl()
    const label = intl.formatMessage({id: "nav.logout_button"})
    return (
        <button
            onClick={onClick}
            aria-label={label}
            title={label}
            disabled={isLoading}
            className="group flex min-h-[44px] items-center gap-2 px-3 py-2 rounded-xl select-none active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-600 bg-gradient-to-r from-red-50 to-rose-100 hover:from-red-100 hover:to-rose-200 border border-red-200 hover:border-red-300 transition-all duration-300 shadow-sm hover:shadow-md hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:transform-none"
        >
            <div className="text-red-600 group-hover:text-red-700 transition-colors duration-300">
                {isLoading ? (
                    <div className="animate-spin w-[18px] h-[18px] border-2 border-red-600 border-t-transparent rounded-full"></div>
                ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                        <polyline points="16,17 21,12 16,7"></polyline>
                        <line x1="21" y1="12" x2="9" y2="12"></line>
                    </svg>
                )}
            </div>
            <span className="hidden 2xl:inline whitespace-nowrap text-sm font-medium text-red-700 group-hover:text-red-800 transition-colors duration-300">
                {label}
            </span>
        </button>
    )
}