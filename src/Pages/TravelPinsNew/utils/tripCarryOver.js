// 新點的旅程自動帶上一個點的那一趟(決策 24vsz-1 第 5 點)。「上一個點」= 造訪日期最近的那個點
// (同一天的取後建的);它不屬於任何一趟,或造訪日期離今天超過這麼多天,就不帶。
// 這個天數是票 44vsz 定的值,要調只改這裡。
export const TRIP_CARRY_OVER_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;

const byMostRecentVisit = (a, b) =>
    String(b.visited_at || '').localeCompare(String(a.visited_at || ''))
    || String(b.created_at || '').localeCompare(String(a.created_at || ''));

// 回那一趟的 id,或 null(不帶)。日期都照 UTC 的年月日比,與表單「今天」的算法相同。
export const carryOverTripId = (pins, today = new Date()) => {
    const latest = [...(pins || [])].filter((p) => p?.visited_at).sort(byMostRecentVisit)[0];
    if (!latest?.travel_trip) return null;

    const todayUtc = Date.parse(today.toISOString().slice(0, 10));
    const visitedUtc = Date.parse(String(latest.visited_at).slice(0, 10));
    if (Number.isNaN(visitedUtc) || (todayUtc - visitedUtc) / DAY_MS > TRIP_CARRY_OVER_DAYS) return null;

    return latest.travel_trip.id;
};
