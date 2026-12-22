/* eslint-disable import/first */
import React from 'react'
import fs from 'node:fs'
import path from 'node:path'
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { IntlProvider } from 'react-intl'
import en from '../../locales/en.json'
import zhTW from '../../locales/zh-TW.json'
import { mockViewport, resetViewport } from '../../testUtils/mockViewport'

vi.mock('../../APIs/categories', () => ({
  useCategories: () => ({ isSuccess: true, data: [] }),
}))
const { mockWalletLogin, mockLogout } = vi.hoisted(() => ({ mockWalletLogin: vi.fn(), mockLogout: vi.fn() }))
vi.mock('../../APIs/auth', () => ({
  useLoginWithMetaMask: () => ({ mutateAsync: mockWalletLogin, isPending: false }),
  useLogout: () => ({ mutateAsync: mockLogout, isPending: false }),
}))
let mockDrafts = []
let mockRevisionsTotal = 0
vi.mock('../../APIs/posts', () => ({
  useDrafts: () => ({ isSuccess: true, data: mockDrafts }),
  useRevisionsTotal: () => mockRevisionsTotal,
}))
vi.mock('./SearchBoxComponent', () => ({
  default: () => <div data-testid="search-component" />
}))
vi.mock('./LocaleDropdown', () => ({
  default: () => <div data-testid="locale-dropdown" />
}))

vi.mock('../../stores', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useAuthStore: vi.fn(),
  }
})

import Nav from '.'
import { useAuthStore, useLoginModalStore } from '../../stores'

const setLoggedIn = (isLoggedIn) =>
  useAuthStore.mockImplementation((selector) => selector({ isLoggedIn }))

const renderNav = ({ locale = 'en', messages = en } = {}) => render(
  <IntlProvider locale={locale} messages={messages}>
    <MemoryRouter>
      <Nav />
    </MemoryRouter>
  </IntlProvider>
)

// 主要導覽的五格,照順序(決策 23vsz-1 第 3 點③)
const MAIN_LINKS = [
  [en['nav.tab.posts'], '/'],
  [en['nav.tab.timeline'], '/timeline'],
  [en['nav.travel_pins'], '/travel-pins-new'],
  [en['nav.motion_detector'], '/motion-detector'],
  [en['nav.tab.about'], '/about'],
]

const expectFiveMainLinks = (nav) => {
  const links = within(nav).getAllByRole('link')
  expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual(MAIN_LINKS)
  // 手機 App 體驗標準第 8 條:長按導覽連結不選字(全站規則只涵蓋 button,連結要自己帶)
  links.forEach((link) => expect(link.className).toContain('select-none'))
}

afterEach(() => {
  vi.clearAllMocks()
  resetViewport()
})

// 票 31vsz 驗收第 1、2 條
describe('主要導覽:手機在底部、電腦在上方,同一份', () => {
  it('手機寬:底部一排五格,頁首裡沒有主要導覽', () => {
    mockViewport('mobile')
    setLoggedIn(false)
    renderNav()

    const navs = screen.getAllByTestId('main-nav')
    expect(navs).toHaveLength(1)
    expect(navs[0]).toHaveAttribute('data-placement', 'bottom')
    expect(navs[0].className).toContain('fixed')
    expect(navs[0].className).toContain('bottom-0')
    expect(within(screen.getByTestId('site-header')).queryByTestId('main-nav')).toBeNull()
    expectFiveMainLinks(navs[0])
  })

  it('電腦寬:同樣五個在上方導覽,底部沒有導覽', () => {
    mockViewport('desktop')
    setLoggedIn(false)
    renderNav()

    const navs = screen.getAllByTestId('main-nav')
    expect(navs).toHaveLength(1)
    expect(navs[0]).toHaveAttribute('data-placement', 'top')
    expect(screen.getByTestId('site-header')).toContainElement(navs[0])
    expectFiveMainLinks(navs[0])
  })

  it('未登入也列出動作偵測(點了由 ProtectedRoute 開登入小視窗)', () => {
    mockViewport('mobile')
    setLoggedIn(false)
    renderNav()
    expect(screen.getByRole('link', { name: en['nav.motion_detector'] })).toHaveAttribute('href', '/motion-detector')
  })

  it('原本手機專用的導覽元件已經拿掉:src 底下找不到它的名字', () => {
    const srcDir = path.resolve(__dirname, '../..')
    const hits = []
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) walk(full)
        else if (/\.(jsx?|tsx?)$/.test(entry.name) && full !== __filename) {
          if (fs.readFileSync(full, 'utf8').includes('EnhancedMobile' + 'Nav')) hits.push(full)
        }
      }
    }
    walk(srcDir)
    expect(hits).toEqual([])
  }, 30000)
})

// 票 31vsz 驗收第 3 條
describe('手機寬的細頁首與「我的」面板', () => {
  beforeEach(() => mockViewport('mobile'))

  it('頁首左邊是網站名稱、右邊是「我的」', () => {
    setLoggedIn(false)
    renderNav()
    const header = screen.getByTestId('site-header')
    expect(within(header).getByRole('link', { name: /Learn or Die/ })).toHaveAttribute('href', '/')
    expect(within(header).getByRole('button', { name: en['nav.me'] })).toBeInTheDocument()
  })

  it('未登入:面板裡只有語言切換與登入', async () => {
    setLoggedIn(false)
    renderNav()
    fireEvent.click(screen.getByRole('button', { name: en['nav.me'] }))

    const panel = await screen.findByTestId('me-panel')
    expect(within(panel).getByRole('group', { name: en['nav.me.language'] })).toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: '繁中' })).toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: 'EN' })).toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: en['nav.login_button'] })).toBeInTheDocument()
    expect(within(panel).queryByText(en['nav.create_post'])).toBeNull()
    expect(within(panel).queryByText(en['nav.settings'])).toBeNull()
    expect(within(panel).queryByText(en['nav.logout_button'])).toBeNull()
  })

  it('登入且有 2 篇待審草稿:面板多出寫文章、設定(數字 2)、登出', async () => {
    mockDrafts = [{ id: 1 }, { id: 2 }]
    setLoggedIn(true)
    renderNav()
    fireEvent.click(screen.getByRole('button', { name: en['nav.me'] }))

    const panel = await screen.findByTestId('me-panel')
    expect(within(panel).getByText(en['nav.create_post'])).toBeInTheDocument()
    expect(within(panel).getByText(en['nav.settings'])).toBeInTheDocument()
    expect(within(panel).getByText(en['nav.logout_button'])).toBeInTheDocument()
    expect(within(panel).getByTestId('pending-count')).toHaveTextContent('2')
    expect(within(panel).queryByText(en['nav.login_button'])).toBeNull()
  })

  // 待審篇數含修訂版(決策 31ve4-1 第 13 點):只有修訂、沒有草稿時也顯示篇數
  it('登入、沒有草稿但有 2 份待審修訂:面板的設定旁顯示 2', async () => {
    mockDrafts = []
    mockRevisionsTotal = 2
    setLoggedIn(true)
    renderNav()
    fireEvent.click(screen.getByRole('button', { name: en['nav.me'] }))

    const panel = await screen.findByTestId('me-panel')
    expect(Number(within(panel).getByTestId('pending-count').textContent)).toBeGreaterThan(0)
    expect(within(panel).getByTestId('pending-count')).toHaveTextContent('2')
    mockRevisionsTotal = 0
  })

  it('電腦寬:有 1 篇草稿與 2 份修訂時,設定入口顯示 3', async () => {
    mockViewport('desktop')
    mockDrafts = [{ id: 1 }]
    mockRevisionsTotal = 2
    setLoggedIn(true)
    renderNav()

    expect(await screen.findByTestId('pending-count')).toHaveTextContent('3')
    mockRevisionsTotal = 0
    resetViewport()
  })

  it('面板裡按登入:面板關掉、打開登入小視窗(passkey 優先),不直接叫錢包', async () => {
    useLoginModalStore.setState({ showLoginModal: false })
    setLoggedIn(false)
    renderNav()
    fireEvent.click(screen.getByRole('button', { name: en['nav.me'] }))
    const panel = await screen.findByTestId('me-panel')

    fireEvent.click(within(panel).getByRole('button', { name: en['nav.login_button'] }))

    expect(useLoginModalStore.getState().showLoginModal).toBe(true)
    expect(mockWalletLogin).not.toHaveBeenCalled()
    await waitFor(() => expect(screen.queryByTestId('me-panel')).toBeNull())
  })
})

// 票 31vsz 驗收第 3 條(電腦寬那一半)
describe('電腦寬(1280 以上):語言、登入與管理者入口排在上方導覽右側', () => {
  beforeEach(() => mockViewport('desktop'))

  it('未登入:右側看得到語言切換與登入,沒有「我的」按鈕', () => {
    setLoggedIn(false)
    renderNav()
    const account = within(screen.getByTestId('site-header')).getByTestId('desktop-account')
    expect(within(account).getByTestId('locale-dropdown')).toBeInTheDocument()
    expect(within(account).getByText(en['nav.login_button'])).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: en['nav.me'] })).toBeNull()
  })

  it('按登入打開登入小視窗,不直接叫錢包', () => {
    useLoginModalStore.setState({ showLoginModal: false })
    setLoggedIn(false)
    renderNav()
    fireEvent.click(screen.getByText(en['nav.login_button']))
    expect(useLoginModalStore.getState().showLoginModal).toBe(true)
    expect(mockWalletLogin).not.toHaveBeenCalled()
  })

  it('登入且有 3 篇待審草稿:寫文章、設定(數字 3)、登出', () => {
    mockDrafts = [{ id: 1 }, { id: 2 }, { id: 3 }]
    setLoggedIn(true)
    renderNav()
    const account = screen.getByTestId('desktop-account')
    expect(within(account).getByRole('link', { name: en['nav.create_post'] })).toHaveAttribute('href', '/create-post')
    expect(within(account).getByRole('link', { name: new RegExp(en['nav.settings']) })).toHaveAttribute('href', '/settings')
    expect(within(account).getByTestId('pending-count')).toHaveTextContent('3')
    expect(within(account).getByText(en['nav.logout_button'])).toBeInTheDocument()
    expect(screen.queryByText('Passkeys')).toBeNull()
  })

  it('沒有草稿時不顯示數字;未登入沒有設定入口', () => {
    mockDrafts = []
    setLoggedIn(true)
    const { unmount } = renderNav()
    expect(screen.queryByTestId('pending-count')).toBeNull()
    unmount()

    setLoggedIn(false)
    renderNav()
    expect(screen.queryByText(en['nav.settings'])).toBeNull()
  })
})

// 決策 23vsz-1 第 6 點:中間寬度只求不超出、不重疊。
describe('電腦寬 1024~1279、管理者登入:收進「我的」', () => {
  beforeEach(() => mockViewport('laptop'))

  const LocationDisplay = () => <div data-testid="location">{useLocation().pathname}</div>
  const renderNavWithLocation = () => render(
    <IntlProvider locale="en" messages={en}>
      <MemoryRouter>
        <Nav />
        <LocationDisplay />
      </MemoryRouter>
    </IntlProvider>
  )

  const openMePanel = async () => {
    const account = screen.getByTestId('desktop-account')
    fireEvent.click(within(account).getByRole('button', { name: new RegExp(`^${en['nav.me']}`) }))
    return screen.findByTestId('me-panel')
  }

  it('上方導覽右側只有「我的」(帶待審篇數),沒有整排的語言、寫文章、設定、登出', () => {
    mockDrafts = [{ id: 1 }, { id: 2 }, { id: 3 }]
    setLoggedIn(true)
    renderNav()
    const account = screen.getByTestId('desktop-account')
    expect(within(account).getByRole('button', { name: new RegExp(`^${en['nav.me']}`) })).toBeInTheDocument()
    expect(within(account).getByTestId('pending-count')).toHaveTextContent('3')
    expect(within(account).queryByTestId('locale-dropdown')).toBeNull()
    expect(within(account).queryByRole('link')).toBeNull()
    expect(within(account).queryByText(en['nav.logout_button'])).toBeNull()
    expectFiveMainLinks(within(screen.getByTestId('site-header')).getByTestId('main-nav'))
  })

  it('「我的」面板裡寫文章、設定(數字 3)、登出都有名字;點寫文章換到寫文章頁', async () => {
    mockDrafts = [{ id: 1 }, { id: 2 }, { id: 3 }]
    setLoggedIn(true)
    renderNavWithLocation()
    const panel = await openMePanel()

    expect(within(panel).getByRole('group', { name: en['nav.me.language'] })).toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: en['nav.create_post'] })).toBeEnabled()
    expect(within(panel).getByRole('button', { name: new RegExp(en['nav.settings']) })).toBeEnabled()
    expect(within(panel).getByTestId('pending-count')).toHaveTextContent('3')
    expect(within(panel).getByRole('button', { name: en['nav.logout_button'] })).toBeEnabled()

    fireEvent.click(within(panel).getByRole('button', { name: en['nav.create_post'] }))
    expect(screen.getByTestId('location')).toHaveTextContent('/create-post')
  })

  it('面板裡點設定換到設定頁', async () => {
    setLoggedIn(true)
    renderNavWithLocation()
    const panel = await openMePanel()
    fireEvent.click(within(panel).getByRole('button', { name: new RegExp(en['nav.settings']) }))
    expect(screen.getByTestId('location')).toHaveTextContent('/settings')
  })

  it('面板裡點登出會登出', async () => {
    setLoggedIn(true)
    renderNav()
    const panel = await openMePanel()
    fireEvent.click(within(panel).getByRole('button', { name: en['nav.logout_button'] }))
    await waitFor(() => expect(mockLogout).toHaveBeenCalledTimes(1))
  })

  it('未登入:照舊是語言切換與登入,沒有「我的」', () => {
    setLoggedIn(false)
    renderNav()
    const account = screen.getByTestId('desktop-account')
    expect(within(account).getByTestId('locale-dropdown')).toBeInTheDocument()
    expect(within(account).getByText(en['nav.login_button'])).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: new RegExp(`^${en['nav.me']}`) })).toBeNull()
  })
})

// 票 14(決策 17-1 第 7 點):切到中文時導覽列沒有寫死的英文「Search」
describe('Nav 跟著語系', () => {
  it.each(['mobile', 'desktop'])('%s:以 zh-TW render 時搜尋按鈕是中文,查不到 Search', (kind) => {
    mockViewport(kind)
    setLoggedIn(false)
    renderNav({ locale: 'zh-TW', messages: zhTW })

    expect(screen.queryByText('Search')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Search' })).toBeNull()
    expect(screen.getByRole('button', { name: zhTW['nav.search_button'] })).toBeInTheDocument()
  })
})
