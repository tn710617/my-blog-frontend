// 一趟旅程在地圖上的線(決策 24vsz-1 第 22 點):點與點用直線照順序連起來,不是沿道路的路徑(24vsz-2 未採用)。
// 平常地圖上沒有線,只有選了某一趟才畫;同一時間只畫一趟。
export const TRIP_ROUTE_SOURCE_ID = 'travel-trip-route';
export const TRIP_ROUTE_LAYER_ID = 'travel-trip-route-line';

// 路線圖層插在足跡圖層前面(addLayer 的 beforeId),所以畫在足跡底下;足跡圖層還沒建時就疊在最上面
const PIN_LAYER_ID = 'travel-pins-layer';

const lineFeature = (coordinates) => ({
    type: 'Feature',
    properties: {},
    geometry: {type: 'LineString', coordinates},
});

export const drawTripRoute = (map, coordinates) => {
    const data = lineFeature(coordinates);
    const source = map.getSource?.(TRIP_ROUTE_SOURCE_ID);
    if (source) {
        source.setData(data);
    } else {
        map.addSource(TRIP_ROUTE_SOURCE_ID, {type: 'geojson', data});
    }
    if (!map.getLayer?.(TRIP_ROUTE_LAYER_ID)) {
        map.addLayer({
            id: TRIP_ROUTE_LAYER_ID,
            type: 'line',
            source: TRIP_ROUTE_SOURCE_ID,
            layout: {'line-join': 'round', 'line-cap': 'round'},
            paint: {'line-color': '#4f46e5', 'line-width': 3, 'line-opacity': 0.85},
        }, map.getLayer?.(PIN_LAYER_ID) ? PIN_LAYER_ID : undefined);
    }
};

export const clearTripRoute = (map) => {
    if (map.getLayer?.(TRIP_ROUTE_LAYER_ID)) map.removeLayer(TRIP_ROUTE_LAYER_ID);
    if (map.getSource?.(TRIP_ROUTE_SOURCE_ID)) map.removeSource(TRIP_ROUTE_SOURCE_ID);
};

/** 涵蓋全部座標的範圍 [[西, 南], [東, 北]]。 */
export const boundsOf = (coordinates) => coordinates.reduce(
    ([[w, s], [e, n]], [lng, lat]) => [[Math.min(w, lng), Math.min(s, lat)], [Math.max(e, lng), Math.max(n, lat)]],
    [[Infinity, Infinity], [-Infinity, -Infinity]],
);
