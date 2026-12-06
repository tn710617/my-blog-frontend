// 從照片讀拍攝地點與拍攝時間(決策 24vsz-1 第 10 點):在使用者的裝置上、縮小並去掉拍攝資訊之前讀,讀完就丟,不上傳。
// 只認 JPEG 的 Exif(APP1)區段;其他格式(HEIC 等)與沒有拍攝資訊的照片回 null。

const HEAD_BYTES = 256 * 1024 // Exif 在檔頭的 APP1 區段,不必讀整張照片

const TAG_EXIF_IFD = 0x8769
const TAG_GPS_IFD = 0x8825
const TAG_DATE_TIME_ORIGINAL = 0x9003
const TAG_OFFSET_TIME_ORIGINAL = 0x9011
const TAG_GPS_LATITUDE_REF = 0x0001
const TAG_GPS_LATITUDE = 0x0002
const TAG_GPS_LONGITUDE_REF = 0x0003
const TAG_GPS_LONGITUDE = 0x0004

const TYPE_ASCII = 2
const TYPE_LONG = 4
const TYPE_RATIONAL = 5

function readHead(file) {
    const blob = file.slice ? file.slice(0, HEAD_BYTES) : file
    if (typeof blob.arrayBuffer === 'function') {
        return blob.arrayBuffer().then((buffer) => new Uint8Array(buffer))
    }
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(new Uint8Array(reader.result))
        reader.onerror = () => reject(reader.error)
        reader.readAsArrayBuffer(blob)
    })
}

// 找 JPEG 的 APP1「Exif\0\0」區段,回它裡面 TIFF 標頭開始的位置
function findTiffStart(bytes) {
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return -1
    let i = 2
    while (i + 3 < bytes.length && bytes[i] === 0xff) {
        const marker = bytes[i + 1]
        if (marker === 0xda || marker === 0xd9) return -1
        const length = (bytes[i + 2] << 8) | bytes[i + 3]
        if (marker === 0xe1 && String.fromCharCode(...bytes.subarray(i + 4, i + 10)) === 'Exif\0\0') return i + 10
        i += 2 + length
    }
    return -1
}

function makeReader(bytes, tiffStart) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    const little = view.getUint16(tiffStart) === 0x4949
    const u16 = (offset) => view.getUint16(tiffStart + offset, little)
    const u32 = (offset) => view.getUint32(tiffStart + offset, little)

    // 一個 IFD 的每一格:tag → {type, count, valueOffset(值放不下四個位元組時是指標)}
    const entries = (ifdOffset) => {
        const result = new Map()
        const count = u16(ifdOffset)
        for (let n = 0; n < count; n += 1) {
            const at = ifdOffset + 2 + n * 12
            result.set(u16(at), {type: u16(at + 2), count: u32(at + 4), at: at + 8})
        }
        return result
    }
    const ascii = (entry) => {
        if (!entry || entry.type !== TYPE_ASCII) return null
        const start = entry.count > 4 ? u32(entry.at) : entry.at
        const chars = []
        for (let k = 0; k < entry.count; k += 1) {
            const code = view.getUint8(tiffStart + start + k)
            if (code === 0) break
            chars.push(code)
        }
        return String.fromCharCode(...chars)
    }
    const rationals = (entry) => {
        if (!entry || entry.type !== TYPE_RATIONAL) return null
        const start = u32(entry.at)
        return Array.from({length: entry.count}, (_, k) => {
            const denominator = u32(start + k * 8 + 4)
            return denominator === 0 ? NaN : u32(start + k * 8) / denominator
        })
    }
    const pointer = (entry) => (entry && entry.type === TYPE_LONG ? u32(entry.at) : null)

    return {ifd0: u32(4), entries, ascii, rationals, pointer}
}

function toDegrees(parts, ref) {
    if (!parts || parts.length < 3 || parts.some(Number.isNaN)) return null
    const degrees = parts[0] + parts[1] / 60 + parts[2] / 3600
    return ref === 'S' || ref === 'W' ? -degrees : degrees
}

// 「2024:04:03 14:05:00」+ 選填的「+09:00」⇒ 照片上的日期與那一刻(ISO UTC)。
// 沒有時區時,照片的時間當成這台裝置的時區(拍照與補記多半在同一個時區)。
function parseTaken(dateTime, offset) {
    const match = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(dateTime || '')
    if (!match) return {takenDate: null, takenAt: null}
    const [, y, mo, d, h, mi, s] = match
    const zone = /^[+-]\d{2}:\d{2}$/.test(offset || '') ? offset : null
    const at = zone
        ? new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}${zone}`)
        : new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s))
    return {takenDate: `${y}-${mo}-${d}`, takenAt: Number.isNaN(at.getTime()) ? null : at.toISOString()}
}

/**
 * 讀一張照片的拍攝位置與時間。回 `{latitude, longitude, takenDate, takenAt}`(讀不到的那幾格是 null);
 * 位置與時間都讀不到、不是 JPEG、或檔壞了都回 null,不丟錯。
 */
export async function readPhotoExif(file) {
    try {
        const bytes = await readHead(file)
        const tiffStart = findTiffStart(bytes)
        if (tiffStart < 0) return null
        const tiff = makeReader(bytes, tiffStart)
        const ifd0 = tiff.entries(tiff.ifd0)

        let latitude = null
        let longitude = null
        const gpsOffset = tiff.pointer(ifd0.get(TAG_GPS_IFD))
        if (gpsOffset != null) {
            const gps = tiff.entries(gpsOffset)
            latitude = toDegrees(tiff.rationals(gps.get(TAG_GPS_LATITUDE)), tiff.ascii(gps.get(TAG_GPS_LATITUDE_REF)))
            longitude = toDegrees(tiff.rationals(gps.get(TAG_GPS_LONGITUDE)), tiff.ascii(gps.get(TAG_GPS_LONGITUDE_REF)))
            if (latitude == null || longitude == null || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
                latitude = null
                longitude = null
            }
        }

        let taken = {takenDate: null, takenAt: null}
        const exifOffset = tiff.pointer(ifd0.get(TAG_EXIF_IFD))
        if (exifOffset != null) {
            const exif = tiff.entries(exifOffset)
            taken = parseTaken(tiff.ascii(exif.get(TAG_DATE_TIME_ORIGINAL)), tiff.ascii(exif.get(TAG_OFFSET_TIME_ORIGINAL)))
        }

        if (latitude == null && taken.takenDate == null) return null
        return {latitude, longitude, ...taken}
    } catch {
        return null
    }
}
