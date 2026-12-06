// 沒填標題的地圖點用地名當標題(決策 24vsz-1 第 4 點):「清水寺附近」;查不到地名時用日期時間頂著。

const GEOCODE_TIMEOUT_MS = 5000;

// Mapbox 的語言代碼:中文介面要繁體字的地名。
const MAPBOX_LANGUAGE = {'zh-TW': 'zh-Hant', en: 'en'};

const pad = (n) => String(n).padStart(2, '0');

// 裝置所在時區的「YYYY-MM-DD HH:mm」,看得懂、也排得出先後。
export const dateTimeTitle = (date = new Date()) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;

/**
 * 以座標反查一個地名(Mapbox Geocoding 的反向查詢,只取最近的一個),查不到或失敗回 null。
 * 訊號差的時候不讓它拖住儲存:逾時就放棄。
 */
export async function reversePlaceName([longitude, latitude], locale) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = setTimeout(() => controller?.abort(), GEOCODE_TIMEOUT_MS);
    try {
        const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${longitude},${latitude}.json`
            + `?access_token=${import.meta.env.VITE_MAPBOX_TOKEN}`
            + '&types=poi,neighborhood,locality,place&limit=1'
            + `&language=${MAPBOX_LANGUAGE[locale] || 'en'}`;
        const response = await fetch(url, controller ? {signal: controller.signal} : undefined);
        if (!response.ok) return null;
        const data = await response.json();
        const name = data?.features?.[0]?.text;
        return typeof name === 'string' && name.trim() ? name.trim() : null;
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

/**
 * 送出用的標題:地名查得到是「<地名>附近」,查不到是 `at` 那一刻的日期時間。
 */
export async function placeTitle({coordinates, intl, at}) {
    const name = await reversePlaceName(coordinates, intl.locale);
    if (name) return intl.formatMessage({id: 'travel_pins.form.title_near_place'}, {place: name});
    return dateTimeTitle(at);
}
