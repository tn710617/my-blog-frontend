import React from 'react'
import {render, screen, within, fireEvent, waitFor} from '@testing-library/react'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {IntlProvider} from 'react-intl'
import {MemoryRouter} from 'react-router'
import {http, HttpResponse} from 'msw'
import {server} from '../../../mocks/server'
import en from '../../../locales/en.json'
import zhTW from '../../../locales/zh-TW.json'
import Timeline from '..'
import {useAuthStore} from '../../../stores'
import {clickablesMissingAppFeel} from '../../../testUtils/clickableFeel'
import {mockViewport, resetViewport} from '../../../testUtils/mockViewport'

// 票 18(決策 18-1 第 4、10 點):年表頁
const coding = {
    '2024': {
        article_count: 3, months: {
            '09': {article_count: 2, month_name: 'Sep', posts: [
                {id: 7, post_title: 'Newest coding', locale: '中文', date: '30', month: 'Sep'},
                {id: 6, post_title: 'Sep coding', locale: 'English', date: '15', month: 'Sep'},
            ]},
            '01': {article_count: 1, month_name: 'Jan', posts: [
                {id: 4, post_title: 'Jan coding', locale: 'English', date: '05', month: 'Jan'},
            ]},
        },
    },
    '2019': {
        article_count: 1, months: {
            '02': {article_count: 1, month_name: 'Feb', posts: [
                {id: 1, post_title: 'First coding', locale: '中文', date: '07', month: 'Feb'},
            ]},
        },
    },
}
const withLife = {
    ...coding,
    '2025': {article_count: 1, months: {'03': {article_count: 1, month_name: 'Mar', posts: [
        {id: 90, post_title: 'Game night', locale: '中文', date: '10', month: 'Mar'},
    ]}}},
}

let requestedCategories
beforeEach(() => {
    requestedCategories = []
    server.use(http.get('*/grouped-posts', ({request}) => {
        const categoryId = new URL(request.url).searchParams.get('category_id')
        requestedCategories.push(categoryId)
        return HttpResponse.json({data: categoryId === '2' ? coding : withLife})
    }))
})

const renderTimeline = (locale = 'en') => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    return render(
        <IntlProvider locale={locale} messages={locale === 'en' ? en : zhTW}>
            <QueryClientProvider client={queryClient}>
                <MemoryRouter initialEntries={['/timeline']}>
                    <Timeline/>
                </MemoryRouter>
            </QueryClientProvider>
        </IntlProvider>
    )
}

describe('Timeline page', () => {
    it('lists only coding posts by default, one section per year (newest first), all expanded, with a year jump nav', async () => {
        useAuthStore.setState({isLoggedIn: false})
        renderTimeline()

        expect(await screen.findByText('Newest coding')).toBeInTheDocument()
        expect(requestedCategories).toEqual(['2'])
        expect(screen.queryByText('Game night')).not.toBeInTheDocument()

        const headings = screen.getAllByRole('heading', {level: 2}).map(h => h.textContent)
        expect(headings).toEqual(['2024', '2019'])
        expect(screen.getByText('First coding')).toBeVisible()

        const nav = screen.getByRole('navigation', {name: en['timeline.year_nav']})
        expect(within(nav).getAllByRole('link').map(a => a.getAttribute('href'))).toEqual(['#year-2024', '#year-2019'])
    })

    it('each post is one line with date, a link to the article and its language', async () => {
        useAuthStore.setState({isLoggedIn: false})
        renderTimeline()

        const link = await screen.findByRole('link', {name: 'Newest coding'})
        expect(link).toHaveAttribute('href', '/single-post?post_id=7')
        const line = link.closest('li')
        expect(within(line).getByText('2024.09.30')).toBeInTheDocument()
        expect(within(line).getByText('中文')).toBeInTheDocument()

        const year2024 = screen.getByRole('region', {name: '2024'})
        expect(within(year2024).getAllByRole('link').map(a => a.textContent)).toEqual(['Newest coding', 'Sep coding', 'Jan coding'])
    })

    it('each year has a count and a bar scaled to the busiest year', async () => {
        useAuthStore.setState({isLoggedIn: false})
        renderTimeline()
        await screen.findByText('Newest coding')

        expect(screen.getByTestId('year-count-2024')).toHaveTextContent('3 articles')
        expect(screen.getByTestId('year-count-2019')).toHaveTextContent('1 articles')
        expect(screen.getByTestId('year-bar-2024')).toHaveStyle({width: '100%'})
        expect(screen.getByTestId('year-bar-2019')).toHaveStyle({width: '33%'})
    })

    it('has no "include life posts" switch for visitors', async () => {
        useAuthStore.setState({isLoggedIn: false})
        renderTimeline()
        await screen.findByText('Newest coding')

        expect(screen.queryByRole('checkbox', {name: en['timeline.include_life']})).not.toBeInTheDocument()
    })

    it('shows the switch after login, and turning it on also lists life posts', async () => {
        useAuthStore.setState({isLoggedIn: true})
        renderTimeline()
        await screen.findByText('Newest coding')

        fireEvent.click(screen.getByRole('checkbox', {name: en['timeline.include_life']}))

        expect(await screen.findByText('Game night')).toBeInTheDocument()
        await waitFor(() => expect(requestedCategories).toContain(null))
    })

    it('zh-TW: the Laravel weekly card links to the list filtered by that tag', async () => {
        useAuthStore.setState({isLoggedIn: false})
        renderTimeline('zh-TW')

        expect(await screen.findByTestId('laravel-weekly-card')).toHaveAttribute('href', '/?tags=174')
    })

    // 週報全是中文、列表只回介面語系的文章 ⇒ 英文介面不給連結,改說明「中文寫成」(票 18 grill-18)
    it('en: the Laravel weekly card has no link and says the notes are written in Chinese', async () => {
        useAuthStore.setState({isLoggedIn: false})
        renderTimeline('en')

        const card = await screen.findByTestId('laravel-weekly-card')
        expect(card.closest('a')).toBeNull()
        expect(within(card).queryByRole('link')).toBeNull()
        expect(within(card).getByText(en['about.weekly.written_in_chinese'])).toBeInTheDocument()
    })

    // 週報標籤被刪掉(後端 404)時中英都不顯示小卡(決策 21vsz-1 第 2、14 點)
    it.each(['en', 'zh-TW'])('%s: the weekly card is gone when the weekly tag is deleted', async (locale) => {
        let looked = false
        server.use(http.get('*/tags/174', () => {
            looked = true
            return HttpResponse.json({message: 'Not Found'}, {status: 404})
        }))
        renderTimeline(locale)

        await waitFor(() => expect(looked).toBe(true))
        await new Promise(resolve => setTimeout(resolve, 50))
        expect(screen.queryByTestId('laravel-weekly-card')).toBeNull()
        expect(document.querySelector('a[href="/?tags=174"]')).toBeNull()
    })
})

// 票 35vsz(決策 23vsz-1 第 2、6 點):手機與電腦兩種寬度都正式做好
describe('Timeline page: phone and desktop layout', () => {
    afterEach(() => resetViewport())

    it('every link and button has a press state, hover, a visible Tab focus and a 44px tap area', async () => {
        useAuthStore.setState({isLoggedIn: true})
        const {container} = renderTimeline('zh-TW')
        await screen.findByText('Newest coding')
        await screen.findByTestId('laravel-weekly-card')

        expect(clickablesMissingAppFeel(container)).toEqual([])
        // 「含生活文」勾選框:整個 label 是點擊區
        const label = screen.getByRole('checkbox', {name: zhTW['timeline.include_life']}).closest('label')
        expect(label).toHaveClass('min-h-11')
    })

    it('a whole post line is the tap area, not only the title text', async () => {
        useAuthStore.setState({isLoggedIn: false})
        renderTimeline()
        const link = await screen.findByRole('link', {name: 'Newest coding'})
        expect(link).toHaveClass('after:absolute', 'after:inset-0')
        expect(link.closest('li')).toHaveClass('relative', 'min-h-11')
    })

    it('phone: the year jump is one row that scrolls sideways instead of wrapping into several sticky rows', async () => {
        useAuthStore.setState({isLoggedIn: false})
        renderTimeline()
        await screen.findByText('Newest coding')
        const nav = screen.getByRole('navigation', {name: en['timeline.year_nav']})
        const list = nav.querySelector('ul')
        expect(list).toHaveClass('overflow-x-auto')
        expect(list).not.toHaveClass('flex-wrap')
    })

    it('desktop: content is capped and centred, with the year jump and weekly card in a sticky side column', async () => {
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: false})
        renderTimeline('zh-TW')
        await screen.findByText('Newest coding')
        const nav = screen.getByRole('navigation', {name: zhTW['timeline.year_nav']})
        const aside = nav.closest('aside')
        expect(aside).not.toBeNull()
        expect(aside).toHaveClass('lg:sticky')
        expect(within(aside).getByTestId('laravel-weekly-card')).toBeInTheDocument()
        expect(aside.parentElement).toHaveClass('mx-auto', 'max-w-6xl', 'lg:flex-row')
        expect(screen.getAllByRole('navigation', {name: zhTW['timeline.year_nav']})).toHaveLength(1)
    })

    it('desktop: links still get the app feel in the side column', async () => {
        mockViewport('desktop')
        useAuthStore.setState({isLoggedIn: false})
        const {container} = renderTimeline('zh-TW')
        await screen.findByText('Newest coding')
        await screen.findByTestId('laravel-weekly-card')
        expect(clickablesMissingAppFeel(container)).toEqual([])
    })
})
