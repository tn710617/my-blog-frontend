import {
    PHOTO_JPEG_QUALITY,
    PHOTO_MAX_BYTES,
    PHOTO_MAX_EDGE,
    PhotoTooLargeError,
    PhotoUnreadableError,
    readBytes,
    shrinkPhoto,
} from '../utils/shrinkPhoto'

// 最小的 JPEG 位元組:SOI、APP0(JFIF)、可選的 APP1(Exif,裝著假的經緯度與時間)、SOF0(寬高)、SOS、EOI。
const EXIF_PAYLOAD = 'Exif\0\0GPS 35.0116N 135.7681E 2024:04:01 10:00:00 iPhone 15'

function segment(marker, payload) {
    const length = payload.length + 2
    return [0xff, marker, length >> 8, length & 0xff, ...payload]
}

function buildJpeg({width, height, exif = false}) {
    const bytes = [0xff, 0xd8]
    bytes.push(...segment(0xe0, [...new TextEncoder().encode('JFIF\0'), 1, 1, 0, 0, 1, 0, 1, 0, 0]))
    if (exif) bytes.push(...segment(0xe1, [...new TextEncoder().encode(EXIF_PAYLOAD)]))
    bytes.push(...segment(0xfe, [...new TextEncoder().encode('Canon EOS comment')]))
    bytes.push(...segment(0xc0, [8, height >> 8, height & 0xff, width >> 8, width & 0xff, 1, 1, 0x11, 0]))
    bytes.push(...segment(0xda, [1, 1, 0, 0, 0x3f, 0]))
    bytes.push(0x12, 0x34, 0xff, 0x00, 0x56, 0xff, 0xd9)
    return new Uint8Array(bytes)
}

function readJpeg(bytes) {
    const markers = []
    let size = null
    let i = 2
    while (i < bytes.length) {
        const marker = bytes[i + 1]
        if (marker === 0xda) break
        const length = (bytes[i + 2] << 8) | bytes[i + 3]
        markers.push(marker)
        if (marker === 0xc0) size = {height: (bytes[i + 5] << 8) | bytes[i + 6], width: (bytes[i + 7] << 8) | bytes[i + 8]}
        i += 2 + length
    }
    return {markers, size, startsWithSoi: bytes[0] === 0xff && bytes[1] === 0xd8}
}

const asText = (bytes) => new TextDecoder('latin1').decode(bytes)

// jsdom 沒有畫布:解碼與畫布換成假的。假的編碼器故意把輸入的拍攝資訊原樣帶進輸出(最糟的瀏覽器),
// 所以「輸出裡沒有拍攝資訊」驗的是縮小程式自己把它拿掉,不是靠瀏覽器剛好不寫。
let encodeCalls
let encodedBytes
beforeEach(() => {
    encodeCalls = []
    encodedBytes = null
    globalThis.createImageBitmap = vi.fn(async (file) => {
        const {size} = readJpeg(await readBytes(file))
        if (!size) throw new Error('cannot decode')
        return {...size, close: vi.fn()}
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ({drawImage: vi.fn()}))
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (callback, type, quality) {
        encodeCalls.push({type, quality, width: this.width, height: this.height})
        const bytes = encodedBytes ?? buildJpeg({width: this.width, height: this.height, exif: true})
        callback(new Blob([bytes], {type}))
    })
})

afterEach(() => {
    delete globalThis.createImageBitmap
    vi.restoreAllMocks()
})

const photoFile = (width, height, name = 'IMG_0001.jpg') =>
    new File([buildJpeg({width, height, exif: true})], name, {type: 'image/jpeg'})

describe('shrinkPhoto:瀏覽器裡縮小、重新編碼、拿掉拍攝資訊(決策 23vsz-1 第 11 點)', () => {
    it('長邊 4000 帶拍攝資訊的圖,輸出是長邊 2000、品質 0.8 的 JPEG,裡面找不到拍攝資訊區段', async () => {
        const input = photoFile(4000, 3000)
        expect(asText(await readBytes(input))).toContain('Exif')

        const output = await shrinkPhoto(input)

        expect(PHOTO_MAX_EDGE).toBe(2000)
        expect(PHOTO_JPEG_QUALITY).toBe(0.8)
        expect(encodeCalls).toEqual([{type: 'image/jpeg', quality: 0.8, width: 2000, height: 1500}])
        expect(output.type).toBe('image/jpeg')
        expect(output.name).toBe('IMG_0001.jpg')
        const bytes = await readBytes(output)
        const {markers, size, startsWithSoi} = readJpeg(bytes)
        expect(startsWithSoi).toBe(true)
        expect(size).toEqual({width: 2000, height: 1500})
        expect(markers).not.toContain(0xe1)
        expect(markers).not.toContain(0xfe)
        expect(asText(bytes)).not.toContain('Exif')
        expect(asText(bytes)).not.toContain('GPS')
    })

    it('直的照片照樣以長邊為準', async () => {
        await shrinkPhoto(photoFile(3000, 4000))

        expect(encodeCalls[0]).toMatchObject({width: 1500, height: 2000})
    })

    it('本來就不大的照片不放大,但照樣重新編碼、拿掉拍攝資訊', async () => {
        const output = await shrinkPhoto(photoFile(1200, 800, 'small.png'))

        expect(encodeCalls[0]).toMatchObject({width: 1200, height: 800})
        expect(output.name).toBe('small.jpg')
        expect(asText(await readBytes(output))).not.toContain('Exif')
    })

    it('瀏覽器解不開的檔(例如這台瀏覽器不認得的 HEIC)丟出看得懂的錯誤,不靜默', async () => {
        const heic = new File([new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63])], 'IMG_0002.HEIC', {type: 'image/heic'})

        await expect(shrinkPhoto(heic)).rejects.toBeInstanceOf(PhotoUnreadableError)
        expect(encodeCalls).toEqual([])
    })

    it('縮完仍超過後端的 3 MB 上限就丟錯,不送出去被擋', async () => {
        encodedBytes = new Uint8Array(PHOTO_MAX_BYTES + 1024)
        encodedBytes.set(buildJpeg({width: 2000, height: 1500}))

        await expect(shrinkPhoto(photoFile(4000, 3000))).rejects.toBeInstanceOf(PhotoTooLargeError)
        expect(PHOTO_MAX_BYTES).toBe(3 * 1024 * 1024)
    })
})
