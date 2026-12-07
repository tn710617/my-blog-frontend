import {readPhotoExif} from '../utils/readPhotoExif'
import {jpegWithExif} from '../../../testUtils/jpegWithExif'

describe('從照片讀拍攝地點與時間(決策 24vsz-1 第 10 點)', () => {
    it('帶位置與拍攝時間的 JPEG:回那組位置與時間', async () => {
        const info = await readPhotoExif(jpegWithExif())

        expect(info.latitude).toBeCloseTo(34.99490, 4)
        expect(info.longitude).toBeCloseTo(135.785, 4)
        expect(info.takenDate).toBe('2024-04-03')
        expect(info.takenAt).toBe('2024-04-03T05:05:00.000Z')
    })

    it('南半球、西半球是負的', async () => {
        const info = await readPhotoExif(jpegWithExif({latRef: 'S', lonRef: 'W'}))

        expect(info.latitude).toBeCloseTo(-34.99490, 4)
        expect(info.longitude).toBeCloseTo(-135.785, 4)
    })

    it('沒有時區時當成這台裝置的時區(測試釘在 UTC)', async () => {
        const info = await readPhotoExif(jpegWithExif({offset: null}))

        expect(info.takenAt).toBe('2024-04-03T14:05:00.000Z')
    })

    it('只有時間、沒有位置:位置是 null', async () => {
        const info = await readPhotoExif(jpegWithExif({withGps: false}))

        expect(info).toMatchObject({latitude: null, longitude: null, takenDate: '2024-04-03'})
    })

    it('沒有拍攝資訊、不是 JPEG、或壞掉的檔:回 null,不丟錯', async () => {
        expect(await readPhotoExif(jpegWithExif({withGps: false, withDate: false}))).toBeNull()
        expect(await readPhotoExif(new File([new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2])], 'a.jpg'))).toBeNull()
        expect(await readPhotoExif(new File(['not an image'], 'a.heic'))).toBeNull()
        expect(await readPhotoExif(new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0, 40, 0x45, 0x78, 0x69, 0x66, 0, 0, 1])], 'a.jpg'))).toBeNull()
    })
})
