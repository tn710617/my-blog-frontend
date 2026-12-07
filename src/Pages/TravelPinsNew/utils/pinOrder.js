// 地圖點在清單與旅程路線上的先後(決策 24vsz-1 第 7、21、22 點),清單與路線共用這一份:
// 先照造訪日期由早到晚;同一天裡,管理者拖過的(day_order)在前、照它排;其餘照背後記下來的時間(recorded_at)
// 由早到晚;沒有時間的(既有的點、補記的點)排在當天最後,彼此照建立的先後。
// 後端只存 day_order 這個數字(TRAVEL_PINS_FRONTEND_API_GUIDE.md〈Day order〉),怎麼排只寫在這裡;
// 守它的是 __tests__/pinOrder.test.js。

const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export const comparePinsWithinDay = (a, b) => {
    const aOrdered = a.day_order != null;
    const bOrdered = b.day_order != null;
    if (aOrdered !== bOrdered) return aOrdered ? -1 : 1;
    if (aOrdered && a.day_order !== b.day_order) return a.day_order - b.day_order;

    const aTimed = !!a.recorded_at;
    const bTimed = !!b.recorded_at;
    if (aTimed !== bTimed) return aTimed ? -1 : 1;
    if (aTimed) {
        const diff = Date.parse(a.recorded_at) - Date.parse(b.recorded_at);
        if (diff !== 0) return diff;
    }

    return byText(a.created_at || '', b.created_at || '') || byText(String(a.id), String(b.id));
};

export const comparePins = (a, b) => byText(a.visited_at || '', b.visited_at || '') || comparePinsWithinDay(a, b);

export const sortPins = (pins) => [...pins].sort(comparePins);
