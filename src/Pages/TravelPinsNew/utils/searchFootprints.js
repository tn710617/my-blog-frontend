// 搜尋框的「我的足跡」(決策 24vsz-1 第 23 點):在前端已經拿到的地圖點與旅程裡找,不另外問後端。
// 訪客拿到的本來就只有公開的點與至少有一個公開點的旅程(第 18 點),所以搜不到只有自己看的東西。
// 比對不分大小寫、字串裡有就算中;點比對標題與筆記,旅程比對名字。錄音內容不比對(24vsz-2 未採用)。

const contains = (text, needle) => typeof text === 'string' && text.toLocaleLowerCase().includes(needle);

/**
 * @param {string} query 搜尋框裡的字
 * @param {Array} pins 地圖點(前端形狀,含 coordinates)
 * @param {Array} trips 旅程清單 {id, name, started_on, ended_on}
 * @returns {{pins: Array, trips: Array}} 點照造訪日期由新到舊;旅程照清單原本的順序,
 *   旅程清單裡沒有、但點身上帶著的旅程({id, name})接在後面
 */
export const searchFootprints = (query, pins = [], trips = []) => {
    const needle = (query || '').trim().toLocaleLowerCase();
    if (!needle) return {pins: [], trips: []};

    const matchedPins = pins
        .filter((pin) => contains(pin.title, needle) || contains(pin.note, needle))
        .sort((a, b) => String(b.visited_at || '').localeCompare(String(a.visited_at || '')));

    const knownTrips = [...trips];
    pins.forEach((pin) => {
        const trip = pin.travel_trip;
        if (trip && !knownTrips.some((t) => t.id === trip.id)) knownTrips.push(trip);
    });
    const matchedTrips = knownTrips.filter((trip) => contains(trip.name, needle));

    return {pins: matchedPins, trips: matchedTrips};
};
