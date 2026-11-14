/* eslint-disable import/first */
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { IntlProvider } from 'react-intl'
import en from '../../locales/en.json'

// Mock APIs and child components to avoid network/ESM and store issues
vi.mock('../../APIs/categories', () => ({
  useCategories: () => ({ isSuccess: true, data: [] }),
}))
const { mockWalletLogin } = vi.hoisted(() => ({ mockWalletLogin: vi.fn() }))
vi.mock('../../APIs/auth', () => ({
  useLoginWithMetaMask: () => ({ mutateAsync: mockWalletLogin, isPending: false }),
  useLogout: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))
let mockDrafts = []
vi.mock('../../APIs/posts', () => ({
  useDrafts: () => ({ isSuccess: true, data: mockDrafts }),
}))
vi.mock('./SearchBoxComponent', () => ({
  default: () => <div data-testid="search-component" />
}))
vi.mock('./Categories', () => ({
  default: () => <div data-testid="categories" />
}))
vi.mock('./MobileCategories', () => ({
  default: () => <div data-testid="mobile-categories" />
}))
vi.mock('./AboutButton', () => ({
  default: () => <div data-testid="about-button" />
}))
vi.mock('./LocaleDropdown', () => ({
  default: () => <div data-testid="locale-dropdown" />
}))

// Mock the auth store only
vi.mock('../../stores', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useAuthStore: vi.fn(),
  }
})

import Nav from '.'
import { useAuthStore, useLoginModalStore } from '../../stores'

const renderNav = () => {
  return render(
    <IntlProvider locale="en" messages={en}>
      <MemoryRouter>
        <Nav />
      </MemoryRouter>
    </IntlProvider>
  )
}

describe('Nav', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('shows Login when not logged in', () => {
    useAuthStore.mockImplementation((selector) => selector({ isLoggedIn: false }))
    renderNav()
    expect(screen.getByText('Login')).toBeInTheDocument()
    expect(screen.queryByText('Logout')).toBeNull()
  })

  it('shows Logout when logged in', () => {
    useAuthStore.mockImplementation((selector) => selector({ isLoggedIn: true }))
    renderNav()
    expect(screen.getByText('Logout')).toBeInTheDocument()
    expect(screen.queryByText('Login')).toBeNull()
  })

  it('opens the login modal (passkey first) instead of calling the wallet directly', () => {
    useLoginModalStore.setState({ showLoginModal: false })
    useAuthStore.mockImplementation((selector) => selector({ isLoggedIn: false }))
    renderNav()

    fireEvent.click(screen.getByText('Login'))

    expect(useLoginModalStore.getState().showLoginModal).toBe(true)
    expect(mockWalletLogin).not.toHaveBeenCalled()
  })

  // 票 18(決策 18-1 第 5、6 點):passkey 按鈕收成「後台設定」入口,桌機與手機版都是;有待審草稿時顯示篇數
  it('shows a settings entry instead of the passkey button when logged in, on desktop and mobile', () => {
    mockDrafts = []
    useAuthStore.mockImplementation((selector) => selector({ isLoggedIn: true }))
    renderNav()

    expect(screen.getByRole('link', { name: en['nav.settings'] })).toHaveAttribute('href', '/settings')
    expect(screen.getAllByText(en['nav.settings'])).toHaveLength(2)
    expect(screen.queryByText('Passkeys')).toBeNull()
    expect(screen.queryByTestId('draft-count')).toBeNull()
  })

  it('shows the number of drafts awaiting review on the settings entry', () => {
    mockDrafts = [{ id: 1 }, { id: 2 }, { id: 3 }]
    useAuthStore.mockImplementation((selector) => selector({ isLoggedIn: true }))
    renderNav()

    const counts = screen.getAllByTestId('draft-count')
    expect(counts).toHaveLength(2)
    counts.forEach(count => expect(count).toHaveTextContent('3'))
  })

  it('has no settings entry when logged out', () => {
    useAuthStore.mockImplementation((selector) => selector({ isLoggedIn: false }))
    renderNav()

    expect(screen.queryByText(en['nav.settings'])).toBeNull()
  })
})

// 票 14(決策 17-1 第 7 點):切到中文時導覽列沒有寫死的英文「Search」
import zhTW from '../../locales/zh-TW.json'

describe('Nav 跟著語系', () => {
  it('以 zh-TW render 時查不到寫死的 Search,搜尋按鈕是中文', () => {
    useAuthStore.mockImplementation((selector) => selector({ isLoggedIn: false }))
    render(
      <IntlProvider locale="zh-TW" messages={zhTW}>
        <MemoryRouter>
          <Nav />
        </MemoryRouter>
      </IntlProvider>
    )

    expect(screen.queryByText('Search')).toBeNull()
    expect(screen.getByText(zhTW['nav.search_button'])).toBeInTheDocument()
  })
})
