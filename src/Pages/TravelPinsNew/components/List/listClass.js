// 清單這一區可點元素的共用外觀(手機 App 體驗標準第 4~8 條,決策 23vsz-1 第 6 點):44px 點擊區、按下有變化、
// 滑鼠移上有回饋(tailwind.config.js 的 hoverOnlyWhenSupported 只在有滑鼠時生效)、Tab 焦點框、長按不選字。
export const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500';

export const CONTROL = `inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium select-none transition-colors disabled:opacity-50 ${FOCUS}`;

export const QUIET = `${CONTROL} text-slate-700 hover:bg-slate-100 active:bg-slate-200`;

export const PRIMARY = `${CONTROL} bg-indigo-600 text-white hover:bg-indigo-500 active:bg-indigo-700`;

export const DANGER = `${CONTROL} text-red-700 hover:bg-red-50 active:bg-red-100`;
