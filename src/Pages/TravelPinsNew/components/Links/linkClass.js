// 影片與文章連結各處共用的外觀:44px 點擊區、按下有變化、滑鼠移上有回饋、Tab 焦點框(手機 App 體驗標準)。
export const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500';
export const BUTTON = `min-h-11 shrink-0 rounded-lg border px-4 text-sm font-medium transition-colors select-none disabled:opacity-50 ${FOCUS}`;
export const SECONDARY_BUTTON = `${BUTTON} border-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100`;
export const PRIMARY_BUTTON = `${BUTTON} border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800`;
export const ICON_BUTTON = `flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors select-none hover:bg-slate-100 hover:text-slate-800 active:bg-slate-200 disabled:opacity-30 disabled:hover:bg-transparent ${FOCUS}`;
export const INPUT = 'min-w-0 flex-1 min-h-11 rounded-lg border border-gray-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:bg-slate-100';
export const HEADING = 'text-sm font-bold text-slate-700 uppercase tracking-wide flex items-center gap-2';
