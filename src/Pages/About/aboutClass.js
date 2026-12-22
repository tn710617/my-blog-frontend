// 「關於我」與年表頁可點元素共用的手感(票 35vsz,決策 23vsz-1 第 6 點③④;手機 App 體驗標準第 4、5、8 條):
// 點擊區至少 44px 高、按下有變化、長按不選字、Tab 焦點看得見;懸停樣式只在有滑鼠的裝置生效(tailwind.config.js)。
// 守它的是 src/testUtils/clickableFeel.js 那支檢查,三頁的測試各跑一次。
export const FOCUS_RING = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"

// 膠囊鈕(聯絡方式、區塊導覽、年份跳轉):外觀照舊,高度補到 44px
export const PILL_CLASS = `flex min-h-11 shrink-0 items-center gap-2 px-3 rounded-2xl text-sm font-semibold select-none transition-colors duration-300 ${FOCUS_RING}`

// 文字連結(證據、看全部文章):手機寬整行 44px 高;電腦寬用滑鼠點,收回 32px,一串連結不會排得太鬆
export const TEXT_LINK_CLASS = `inline-flex min-h-11 lg:min-h-8 items-center rounded text-blue-600 hover:underline active:text-blue-800 ${FOCUS_RING}`

// 原地展開的小按鈕(看完整內容、全部標籤)
export const TOGGLE_CLASS = `inline-flex min-h-11 items-center rounded text-sm text-gray-500 select-none hover:text-gray-800 active:text-gray-900 ${FOCUS_RING}`

// 卡片上的連結(作品集、週報小卡):沒有 demo 的作品卡與週報小卡是整張,有 demo 的作品卡是圖與標題那一塊;按下縮一點(決策 23vsz-1 第 6 點、31ve4-1 第 6 點)
export const CARD_LINK_CLASS = `min-h-11 transition duration-300 active:scale-[0.99] ${FOCUS_RING}`
