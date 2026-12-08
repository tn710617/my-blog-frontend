import Supercluster from 'supercluster';

// 地圖縮小時鄰近的點收成一顆帶數字的圓(決策 24vsz-1 第 24 點)。收合由 Mapbox 的 GeoJSON 來源做(cluster 選項);
// 這裡另外用同一套演算法(Mapbox 內部就是 supercluster)在前端算「這個點在哪一層縮放會從圓裡分出來」,
// 讓深連結、點清單、點搜尋結果飛過去時放大到看得到那一個點,而不是停在一顆圓上。
// 兩邊吃同一組 CLUSTER_RADIUS / CLUSTER_MAX_ZOOM,改這兩個數字時兩邊一起變。

/** 兩個點在畫面上相距幾個像素以內就收在一起。 */
export const CLUSTER_RADIUS = 40;
/** 放大超過這一層就不再收合,每個點都是一顆一顆的。 */
export const CLUSTER_MAX_ZOOM = 14;

/** 給 map.addSource 的收合選項。 */
export const CLUSTER_SOURCE_OPTIONS = {cluster: true, clusterRadius: CLUSTER_RADIUS, clusterMaxZoom: CLUSTER_MAX_ZOOM};

// Mapbox 把 clusterRadius(像素,以 512 像素的圖磚算)換成 8192 單位的圖磚座標,半徑同乘 16;照它換,兩邊算出來的圓才一樣。
const TILE_EXTENT = 8192;
const RADIUS_SCALE = TILE_EXTENT / 512;

const pointOf = (pin) => ({
    type: 'Feature',
    id: pin.id,
    properties: {pin_id: pin.id},
    geometry: {type: 'Point', coordinates: pin.coordinates},
});

/** 跟 Mapbox 來源同一組設定的收合索引。 */
export const buildClusterIndex = (pins) => new Supercluster({
    radius: CLUSTER_RADIUS * RADIUS_SCALE,
    extent: TILE_EXTENT,
    maxZoom: CLUSTER_MAX_ZOOM,
    minPoints: 2,
}).load((pins || []).filter((pin) => Array.isArray(pin?.coordinates)).map(pointOf));

/** 某一層縮放時全世界的圓與單獨的點(收合的圓帶 properties.cluster、point_count)。 */
export const clustersAt = (pins, zoom) => buildClusterIndex(pins).getClusters([-180, -85, 180, 85], Math.floor(zoom));

/**
 * 至少要放大到哪一層,這個點才不在任何一顆圓裡;從 minZoom 往上找,找到的那一層與 minZoom 取大的。
 * 找不到這個點(例如沒有座標)就回 minZoom。
 */
export const revealZoom = (pins, pinId, minZoom = 0) => {
    const pin = (pins || []).find((p) => String(p.id) === String(pinId));
    if (!pin || !Array.isArray(pin.coordinates)) return minZoom;
    const index = buildClusterIndex(pins);
    const [lng, lat] = pin.coordinates;
    const around = [lng - 1e-6, lat - 1e-6, lng + 1e-6, lat + 1e-6];
    for (let z = Math.floor(minZoom); z <= CLUSTER_MAX_ZOOM; z += 1) {
        const alone = index.getClusters(around, z)
            .some((f) => !f.properties.cluster && String(f.properties.pin_id) === String(pinId));
        if (alone) return Math.max(minZoom, z);
    }
    return Math.max(minZoom, CLUSTER_MAX_ZOOM + 1);
};
