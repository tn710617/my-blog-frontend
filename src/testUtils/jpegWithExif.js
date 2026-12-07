// 自己組一張只有檔頭的 JPEG:SOI + APP1(Exif,大端序 TIFF)+ SOS。值照相機寫的格式放。
// 位置:清水寺附近 34°59'41.64"N 135°47'6"E;時間:2024:04:03 14:05:00,時區 +09:00(可省)。
export function jpegWithExif({latRef = 'N', lonRef = 'E', dateTime = '2024:04:03 14:05:00', offset = '+09:00', withGps = true, withDate = true} = {}) {
    const tiff = new Uint8Array(256)
    const view = new DataView(tiff.buffer)
    tiff.set([0x4d, 0x4d], 0)
    view.setUint16(2, 0x2a)
    view.setUint32(4, 8)
    const entry = (at, tag, type, count, value) => {
        view.setUint16(at, tag)
        view.setUint16(at + 2, type)
        view.setUint32(at + 4, count)
        if (typeof value === 'string') tiff.set([...value].map((c) => c.charCodeAt(0)), at + 8)
        else view.setUint32(at + 8, value)
    }
    const rationals = (at, pairs) => pairs.forEach(([n, d], k) => {
        view.setUint32(at + k * 8, n)
        view.setUint32(at + k * 8 + 4, d)
    })
    const writeAscii = (at, text) => tiff.set([...text, '\0'].map((c) => c.charCodeAt(0)), at)

    const ifd0 = [withDate && [0x8769, 38], withGps && [0x8825, 68]].filter(Boolean)
    view.setUint16(8, ifd0.length)
    ifd0.forEach(([tag, pointer], n) => entry(10 + n * 12, tag, 4, 1, pointer))

    view.setUint16(38, offset ? 2 : 1)
    entry(40, 0x9003, 2, 20, 122)
    if (offset) entry(52, 0x9011, 2, 7, 142)
    writeAscii(122, dateTime)
    if (offset) writeAscii(142, offset)

    view.setUint16(68, 4)
    entry(70, 0x0001, 2, 2, `${latRef}\0`)
    entry(82, 0x0002, 5, 3, 150)
    entry(94, 0x0003, 2, 2, `${lonRef}\0`)
    entry(106, 0x0004, 5, 3, 174)
    rationals(150, [[34, 1], [59, 1], [4164, 100]])
    rationals(174, [[135, 1], [47, 1], [6, 1]])

    const app1Body = new Uint8Array(6 + tiff.length)
    app1Body.set([0x45, 0x78, 0x69, 0x66, 0, 0])
    app1Body.set(tiff, 6)
    const length = app1Body.length + 2
    const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, length >> 8, length & 0xff, ...app1Body, 0xff, 0xda, 0, 2])
    return new File([bytes], 'IMG_0001.jpg', {type: 'image/jpeg'})
}
