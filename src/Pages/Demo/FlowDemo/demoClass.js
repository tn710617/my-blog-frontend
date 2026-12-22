export const FOCUS_RING = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"

// 「下一步」佔滿面板剩下的寬度,手機上拇指才按得到(決策 31ve4-1 第 16 點)
export const PRIMARY_BUTTON_CLASS = `inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white lg:py-3 select-none transition hover:bg-indigo-500 active:scale-[0.98] active:bg-indigo-700 ${FOCUS_RING}`

export const SECONDARY_BUTTON_CLASS = `inline-flex min-h-11 items-center justify-center rounded-xl border border-gray-300 bg-white px-4 py-2 font-semibold text-gray-700 lg:py-3 select-none transition hover:bg-gray-100 active:scale-[0.98] active:bg-gray-200 disabled:pointer-events-none disabled:opacity-40 ${FOCUS_RING}`

export const TEXT_LINK_CLASS = `inline-flex min-h-11 items-center rounded font-semibold text-blue-600 hover:underline active:text-blue-800 ${FOCUS_RING}`
