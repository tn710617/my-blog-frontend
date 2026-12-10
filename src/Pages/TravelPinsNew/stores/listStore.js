import {create} from 'zustand';

// 清單與「顯示一趟旅程」的狀態(決策 24vsz-1 第 21、22 點)。不持久化:重新整理回到地圖、沒選任何一趟。
// - view:手機寬地圖頁上方「地圖 / 清單」切換選的那一邊;電腦寬兩者同時在,不看它。
// - shownTripId:現在顯示路線的那一趟;null = 地圖上沒有線。
// - tripCardOpen:選了一趟時地圖旁那張卡片展開或收合;換看另一趟時不清掉,null = 還沒動過、照寬度的預設(決策 26vsz-1 第 6 點)。
// - selectMode / selectedIds:登入後清單的「選取」模式與勾了哪些點。
export const useListStore = create((set, get) => ({
    view: 'map',
    shownTripId: null,
    tripCardOpen: null,
    selectMode: false,
    selectedIds: [],

    setView: (view) => set({view}),

    /**
     * 「顯示一趟旅程」(決策 24vsz-1 第 22 點):給一趟旅程的 id,地圖縮放到那一趟讀者看得到的全部點、照清單的順序用直線連起來,清單捲到那一趟的段落
     * (線與縮放由 components/TripRoute.jsx 畫,捲動由 components/List/PinList.jsx 做);給 null 就把線拿掉。
     */
    showTrip: (tripId) => set({shownTripId: tripId ?? null}),

    /** 清單上點旅程段標題:沒顯示的就顯示它,正在顯示的就拿掉。 */
    toggleTrip: (tripId) => set({shownTripId: get().shownTripId === tripId ? null : tripId}),

    setTripCardOpen: (tripCardOpen) => set({tripCardOpen}),

    setSelectMode: (selectMode) => set({selectMode, selectedIds: []}),
    toggleSelected: (pinId) => {
        const {selectedIds} = get();
        set({selectedIds: selectedIds.includes(pinId) ? selectedIds.filter((id) => id !== pinId) : [...selectedIds, pinId]});
    },
    clearSelected: () => set({selectedIds: []}),

    reset: () => set({view: 'map', shownTripId: null, tripCardOpen: null, selectMode: false, selectedIds: []}),
}));

/** 從 store 外面呼叫「顯示一趟旅程」用,不必訂閱整個 store。 */
export const showTrip = (tripId) => useListStore.getState().showTrip(tripId);
