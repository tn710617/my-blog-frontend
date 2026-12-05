// 設定頁各區(待審草稿、標籤管理、AI 鑰匙、passkey 管理)共用的按鈕與輸入框外觀(票 36vsz):
// 點擊區至少 44px 高、按下有變化、長按不選字、Tab 焦點看得見;輸入框字級 16px,手機點進去畫面不放大。
// 懸停樣式只在有滑鼠的裝置生效(tailwind.config.js 的 hoverOnlyWhenSupported)。
const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"

const SMALL = `inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold select-none transition-colors disabled:opacity-60 ${FOCUS}`

export const BUTTON = {
    primary: `${SMALL} bg-indigo-600 text-white hover:bg-indigo-500 active:bg-indigo-700`,
    secondary: `${SMALL} bg-gray-100 text-gray-700 hover:bg-gray-200 active:bg-gray-300`,
    danger: `${SMALL} bg-red-50 text-red-700 hover:bg-red-100 active:bg-red-200`,
    create: `inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 font-semibold text-gray-100 select-none transition-colors hover:bg-blue-500 active:bg-blue-600 disabled:opacity-70 ${FOCUS}`,
}

export const INPUT = "min-h-11 w-full rounded-md border border-gray-300 px-3 text-base focus:border-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200 sm:max-w-xs"
