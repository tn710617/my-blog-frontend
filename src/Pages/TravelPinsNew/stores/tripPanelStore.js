import {create} from 'zustand';

// 「旅程的顯示區」的登記處(本票交出的接口,決策 24vsz-1 第 13、14、19、21 點):
// 47vsz 的影片與文章連結、48vsz 的非公開連結開關把屬於旅程的東西登記在這裡,
// components/TripPanel.jsx 把登記的每一塊依序畫在兩個地方 —— 清單上每一趟段標題底下,
// 以及選了某一趟時地圖旁的那張卡片。沒有人登記時那一塊不佔位置。
//
// 用法:registerTripPanelSection('videos', ({trip}) => <TripVideos trip={trip}/>),回傳的函式取消登記。
// trip 是 {id, name, started_on, ended_on};同一個 key 再登記一次會換掉舊的。
export const useTripPanelStore = create(() => ({sections: []}));

export const registerTripPanelSection = (key, Component) => {
    useTripPanelStore.setState(({sections}) => ({
        sections: [...sections.filter((s) => s.key !== key), {key, Component}],
    }));
    return () => useTripPanelStore.setState(({sections}) => ({
        sections: sections.filter((s) => !(s.key === key && s.Component === Component)),
    }));
};
