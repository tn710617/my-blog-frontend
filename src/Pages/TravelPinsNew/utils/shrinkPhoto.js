// 地圖點照片送出前在瀏覽器裡縮小(決策 23vsz-1 第 11 點):長邊不超過 2000 像素、品質 0.8 的 JPEG,
// 拍攝資訊(經緯度、時間、機型)不跟著出去。後端只驗「是圖片、不超過 3 MB」,不幫忙縮。
export const PHOTO_MAX_EDGE = 2000
export const PHOTO_JPEG_QUALITY = 0.8
// 與後端 TravelPin::PHOTO_MAX_KILOBYTES 同一個數
export const PHOTO_MAX_BYTES = 3 * 1024 * 1024

export class PhotoUnreadableError extends Error {
    constructor() {
        super('This browser cannot read the photo')
        this.name = 'PhotoUnreadableError'
    }
}

export class PhotoTooLargeError extends Error {
    constructor() {
        super('The photo is still over 3 MB after shrinking')
        this.name = 'PhotoTooLargeError'
    }
}

export function fitWithin(width, height, maxEdge = PHOTO_MAX_EDGE) {
    const scale = Math.min(1, maxEdge / Math.max(width, height))
    return {width: Math.round(width * scale), height: Math.round(height * scale)}
}

async function decodeWithImageElement(file) {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.src = url
    try {
        await image.decode()
        return {source: image, width: image.naturalWidth, height: image.naturalHeight, release: () => URL.revokeObjectURL(url)}
    } catch {
        URL.revokeObjectURL(url)
        throw new PhotoUnreadableError()
    }
}

// 解不開(多半是這台瀏覽器不認得的格式,例如電腦上的 Chrome 遇到 HEIC)就丟 PhotoUnreadableError,讓畫面講清楚。
// imageOrientation: 'from-image' 先照拍攝資訊把照片轉正,拍攝資訊拿掉之後方向才不會跑掉。
async function decode(file) {
    if (typeof createImageBitmap === 'function') {
        try {
            const bitmap = await createImageBitmap(file, {imageOrientation: 'from-image'})
            return {source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close?.()}
        } catch {
            // 有些瀏覽器的 createImageBitmap 不收某些格式,而 <img> 收;換一條路再試
        }
    }
    if (typeof Image === 'function' && typeof Image.prototype.decode === 'function') {
        return decodeWithImageElement(file)
    }
    throw new PhotoUnreadableError()
}

function encodeJpeg(canvas) {
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new PhotoUnreadableError())), 'image/jpeg', PHOTO_JPEG_QUALITY)
    })
}

// 會帶個人資訊的區段:APP1(Exif / XMP:經緯度、時間、機型)、APP13(IPTC)、COM(註解)。
const METADATA_MARKERS = new Set([0xe1, 0xed, 0xfe])
// 沒有長度欄位的單獨標記:TEM、RST0~7
const STANDALONE_MARKERS = new Set([0x01, 0xd0, 0xd1, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7])

// 畫布重新編碼本來就不寫拍攝資訊;這裡再從 JPEG 的區段表把那幾種拿掉,不靠瀏覽器剛好不寫。
export function stripJpegMetadata(bytes) {
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return bytes
    const kept = [bytes.subarray(0, 2)]
    let i = 2
    while (i + 1 < bytes.length) {
        if (bytes[i] !== 0xff) return bytes
        const marker = bytes[i + 1]
        if (marker === 0xda) {
            kept.push(bytes.subarray(i))
            break
        }
        if (STANDALONE_MARKERS.has(marker)) {
            kept.push(bytes.subarray(i, i + 2))
            i += 2
            continue
        }
        const end = i + 2 + ((bytes[i + 2] << 8) | bytes[i + 3])
        if (!METADATA_MARKERS.has(marker)) kept.push(bytes.subarray(i, end))
        i = end
    }
    const out = new Uint8Array(kept.reduce((sum, part) => sum + part.length, 0))
    let offset = 0
    for (const part of kept) {
        out.set(part, offset)
        offset += part.length
    }
    return out
}

function readBytes(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(new Uint8Array(reader.result))
        reader.onerror = () => reject(new PhotoUnreadableError())
        reader.readAsArrayBuffer(blob)
    })
}

const jpegName = (name) => `${(name || 'photo').replace(/\.[^.]*$/, '')}.jpg`

export {readBytes}

export async function shrinkPhoto(file) {
    const decoded = await decode(file)
    let blob
    try {
        const {width, height} = fitWithin(decoded.width, decoded.height)
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const context = canvas.getContext('2d')
        if (!context) throw new PhotoUnreadableError()
        context.drawImage(decoded.source, 0, 0, width, height)
        blob = await encodeJpeg(canvas)
    } finally {
        decoded.release()
    }
    const bytes = stripJpegMetadata(await readBytes(blob))
    if (bytes.length > PHOTO_MAX_BYTES) throw new PhotoTooLargeError()
    return new File([bytes], jpegName(file.name), {type: 'image/jpeg'})
}
