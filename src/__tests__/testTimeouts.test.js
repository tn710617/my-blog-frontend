// @vitest-environment node
// 這一檔要 import vite.config.js(連帶 vite 與 esbuild),esbuild 在 jsdom 環境裡不能載入,所以改用 node 環境。
import {getConfig} from '@testing-library/react'
import viteConfig from '../../vite.config.js'

// 票 53vsz:守兩件事 —— waitFor / findBy 的等待上限比 testing-library 預設的 1 秒長,
// 而且單條測試的總上限比它長;反過來的話,等待還沒放棄、整條測試就先被判逾時,拉長等於白拉。
describe('test timeouts (ticket 53vsz)', () => {
    const TESTING_LIBRARY_DEFAULT = 1000

    it('raises the waitFor / findBy default timeout above testing-library’s 1 second', () => {
        expect(getConfig().asyncUtilTimeout).toBeGreaterThan(TESTING_LIBRARY_DEFAULT)
    })

    it('gives a single test more time than one waitFor / findBy may wait', () => {
        const {testTimeout} = viteConfig({mode: 'test', command: 'serve'}).test
        expect(testTimeout).toBeGreaterThan(getConfig().asyncUtilTimeout)
    })
})
