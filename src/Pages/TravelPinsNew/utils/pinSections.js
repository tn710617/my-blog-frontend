import {sortPins} from './pinOrder';

// 清單的分段(決策 24vsz-1 第 21 點):每一趟旅程一段;不屬於任何一趟的點照造訪日期的年份各成一段;
// 段與段照各自最晚的造訪日期由新到舊排(旅程與年份穿插),段裡的點照 pinOrder 由早到晚。
// 段標題的起訖用旅程清單給的(後端照讀者看得到的點算);旅程清單還沒回來時由這一段的點算。
// 沒有點的旅程不成段。守它的是 __tests__/pinOrder.test.js。

const tripFromPins = (pins) => ({
    id: pins[0].travel_trip.id,
    name: pins[0].travel_trip.name,
    started_on: pins[0].visited_at,
    ended_on: pins[pins.length - 1].visited_at,
});

export const buildPinSections = (pins, trips = []) => {
    const groups = new Map();
    sortPins(pins).forEach((pin) => {
        const key = pin.travel_trip ? `trip-${pin.travel_trip.id}` : `year-${(pin.visited_at || '').slice(0, 4)}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(pin);
    });

    const sections = [...groups.entries()].map(([key, groupPins]) => {
        const latest = groupPins[groupPins.length - 1].visited_at || '';
        if (key.startsWith('trip-')) {
            const tripId = groupPins[0].travel_trip.id;
            const trip = trips.find((t) => t.id === tripId) || tripFromPins(groupPins);
            return {key, kind: 'trip', trip, pins: groupPins, latest};
        }
        return {key, kind: 'year', year: key.slice('year-'.length), pins: groupPins, latest};
    });

    return sections.sort((a, b) => (a.latest < b.latest ? 1 : a.latest > b.latest ? -1 : 0));
};
