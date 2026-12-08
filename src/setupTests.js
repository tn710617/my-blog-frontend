import { expect, afterEach, beforeAll, afterAll } from 'vitest'
import { cleanup, configure } from '@testing-library/react'
import * as matchers from '@testing-library/jest-dom/matchers'

// Extend Vitest's expect with jest-dom matchers
expect.extend(matchers)

// waitFor / findBy 預設只等 1 秒,機器一忙就會把沒壞的程式判成等待逾時(票 53vsz),所以拉長。
// 單條測試的總上限 testTimeout 在 vite.config.js,要比這個長;由 src/__tests__/testTimeouts.test.js 守。
configure({ asyncUtilTimeout: 5000 })

// Clean up after each test
afterEach(() => {
  cleanup()
})

// MSW: mock service worker for API calls in tests
import { server } from './mocks/server'

// Establish API mocking before all tests.
beforeAll(() => server.listen())

// Reset any request handlers that are declared as a part of our tests
// (i.e. for testing one-time error scenarios)
afterEach(() => server.resetHandlers())

// Clean up after the tests are finished.
afterAll(() => server.close())
