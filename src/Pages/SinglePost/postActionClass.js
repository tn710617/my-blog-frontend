// 文章頁標題底下那一排管理按鈕(發布、編輯、刪除)共用的外觀(票 34vsz):
// 點擊區至少 44px 高、按下有變化、長按不選字、Tab 焦點看得見;懸停樣式只在有滑鼠的裝置生效(tailwind.config.js)。
export const POST_ACTION_CLASS = "flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 select-none transition-colors hover:bg-gray-100 active:bg-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 disabled:opacity-60"
