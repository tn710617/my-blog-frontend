/* eslint-disable import/first */
import React from 'react'
import fs from 'node:fs'
import path from 'node:path'
import {render, screen, within, fireEvent, waitFor} from '@testing-library/react'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {IntlProvider} from 'react-intl'
import {MemoryRouter, Route, Routes} from 'react-router'
import {http, HttpResponse} from 'msw'
import {server} from '../../../mocks/server'
import en from '../../../locales/en.json'
import zhTW from '../../../locales/zh-TW.json'
import portfolioData from '../portfolioData.json'
import {getWorkExperiencesEn} from '../WorkExperiencesEn'
import {skillGroups, sections} from '../aboutData'

// 頁面測試給固定的假聯絡方式(LinkedIn / Medium 來自環境變數,測試環境沒有),驗頁面有把它們做成連結;
// 真正的 Email 值由 aboutData.test.js 守
vi.mock('../aboutData', async (importOriginal) => {
    const actual = await importOriginal()
    return {
        ...actual,
        getContacts: () => ({
            email: 'me@example.test',
            linkedin: 'https://linkedin.example.test/in/me',
            medium: 'https://medium.example.test/@me',
        }),
    }
})

import About from '..'
import {clickablesMissingAppFeel} from '../../../testUtils/clickableFeel'

// 文章年表:程式技術兩年、共 7 篇,中英混在一起;每年的 article_count 加總就是頁上的篇數
const groupedPosts = {
    '2023': {
        article_count: 3,
        months: {
            '10': {
                article_count: 3, month_name: 'Oct', posts: [
                    {id: 3, post_title: 'Old post C', locale: 'English', date: '20', month: 'Oct'},
                    {id: 2, post_title: 'Old post B', locale: 'English', date: '10', month: 'Oct'},
                    {id: 1, post_title: 'Old post A', locale: 'English', date: '01', month: 'Oct'},
                ],
            },
        },
    },
    '2024': {
        article_count: 4,
        months: {
            '01': {
                article_count: 1, month_name: 'Jan', posts: [
                    {id: 4, post_title: 'January post', locale: 'English', date: '05', month: 'Jan'},
                ],
            },
            '09': {
                article_count: 3, month_name: 'Sep', posts: [
                    {id: 7, post_title: 'Newest post', locale: '中文', date: '30', month: 'Sep'},
                    {id: 6, post_title: 'Second newest', locale: 'English', date: '15', month: 'Sep'},
                    {id: 5, post_title: 'Third newest', locale: '中文', date: '02', month: 'Sep'},
                ],
            },
        },
    },
}

// 不帶分類時後端會多回生活文(而且比較新):前端沒帶 category_id=2 的話,最近 5 篇就會混進它們
const groupedPostsWithLife = {
    ...groupedPosts,
    '2025': {
        article_count: 2,
        months: {
            '03': {
                article_count: 2, month_name: 'Mar', posts: [
                    {id: 91, post_title: 'Game night post', locale: '中文', date: '10', month: 'Mar'},
                    {id: 90, post_title: 'Trip diary post', locale: 'English', date: '01', month: 'Mar'},
                ],
            },
        },
    },
}

// 技能分組名單裡的每個標籤(含 AI 那一組:票 19 的文章帶進來的標籤),加一個不在名單裡的
const aiTagNames = skillGroups.find(g => g.id === 'ai').tags
const listedTagNames = skillGroups.flatMap(g => g.tags)
const tags = [
    ...listedTagNames.map((name, i) => ({id: 100 + i, tag_name: name})),
    {id: 999, tag_name: 'Unlisted Tag'},
]

beforeEach(() => {
    server.use(
        http.get('*/grouped-posts', ({request}) => {
            const categoryId = new URL(request.url).searchParams.get('category_id')
            return HttpResponse.json({data: categoryId === '2' ? groupedPosts : groupedPostsWithLife})
        }),
        http.get('*/tags', () => HttpResponse.json({data: tags})),
    )
})

const renderAbout = (locale = 'en', path = '/about') => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    return render(
        <IntlProvider locale={locale} messages={locale === 'en' ? en : zhTW}>
            <QueryClientProvider client={queryClient}>
                <MemoryRouter initialEntries={[path]}>
                    <Routes>
                        <Route path="/about" element={<About/>}/>
                    </Routes>
                </MemoryRouter>
            </QueryClientProvider>
        </IntlProvider>
    )
}

const section = (id) => document.getElementById(id)
// 有 demo 的卡裡有好幾個連結,開文章的是第一個(圖與標題),決策 31ve4-1 第 6 點
const portfolioCards = () => Array.from(section('portfolio').querySelectorAll('[data-portfolio-card]'))
const articleHref = (card) => (card.matches('a') ? card : within(card).getAllByRole('link')[0]).getAttribute('href')
const cardTitled = (title) => portfolioCards().find(card => within(card).getByRole('heading').textContent === title)

describe('About page', () => {
    it('shows every section without any click, and has no show/hide toggle', async () => {
        renderAbout('en')

        // 頂部定位
        expect(screen.getByText(en['about.position'])).toBeInTheDocument()
        // 五個區塊各有標題與至少一筆內容
        expect(within(section('intro')).getByText(en['about.intro.distributed.title'])).toBeInTheDocument()
        expect(within(section('experience')).getByText(getWorkExperiencesEn()[0].title)).toBeInTheDocument()
        expect(within(section('portfolio')).getByText(portfolioData.en[0].title)).toBeInTheDocument()
        expect(await within(section('skills')).findByRole('link', {name: 'Laravel'})).toBeInTheDocument()
        expect(await within(section('posts')).findByText('Newest post')).toBeInTheDocument()

        expect(screen.queryByRole('button', {name: /^\(?\s*(show|hide)\s*\)?$/i})).not.toBeInTheDocument()
        expect(screen.queryByText(/^\(?\s*(show|hide)\s*\)?$/i)).not.toBeInTheDocument()
    })

    it('has no show/hide toggle in zh-TW either', async () => {
        renderAbout('zh-TW')
        await within(section('posts')).findByText('Newest post')
        expect(screen.queryByText(/^\(?\s*(顯示|隱藏)\s*\)?$/)).not.toBeInTheDocument()
    })

    it('header has name, title, position, three contact links, stats and no GitHub', async () => {
        renderAbout('en')

        expect(screen.getByText(en['about.name'])).toBeInTheDocument()
        expect(screen.getByText(en['about.job_title'])).toBeInTheDocument()
        expect(screen.getByRole('link', {name: /email/i})).toHaveAttribute('href', 'mailto:me@example.test')
        expect(screen.getByRole('link', {name: /linkedin/i})).toHaveAttribute('href', 'https://linkedin.example.test/in/me')
        expect(screen.getByRole('link', {name: /medium/i})).toHaveAttribute('href', 'https://medium.example.test/@me')

        // 篇數 = 各年 article_count 加總(3 + 4)
        expect(await screen.findByText('7 articles')).toBeInTheDocument()
        expect(screen.getByText('Writing since 2023')).toBeInTheDocument()
        expect(screen.getByText(`${getWorkExperiencesEn().length} positions`)).toBeInTheDocument()
        expect(screen.getByText(`${portfolioData.en.length} projects`)).toBeInTheDocument()

        expect(screen.queryByText(/github/i)).not.toBeInTheDocument()
        document.querySelectorAll('a').forEach(a => {
            expect(a.getAttribute('href') ?? '').not.toMatch(/github/i)
        })
    })

    it('intro is four claims, each linking evidence to a section anchor (AI claim: two halves of at most 3)', () => {
        renderAbout('en')

        const claims = within(section('intro')).getAllByRole('listitem', {name: /.+/})
        expect(claims).toHaveLength(4)
        claims.forEach(claim => {
            const isAi = claim.getAttribute('aria-labelledby') === 'intro-ai_workflow'
            const lists = isAi ? within(claim).getAllByRole('list') : [claim]
            expect(lists).toHaveLength(isAi ? 2 : 1)
            lists.forEach(list => {
                const links = within(list).getAllByRole('link')
                expect(links.length).toBeGreaterThanOrEqual(2)
                expect(links.length).toBeLessThanOrEqual(3)
                links.forEach(link => {
                    expect(link.getAttribute('href')).toMatch(/^\/single-post\?post_id=\d+#.+/)
                })
            })
        })
    })

    // 決策 18-1 第 7 點:AI 那一條的證據分「開發」「應用」兩半,開發由多 AI 協作開發流程撐、應用由 Agent All 撐(決策 30vsz)
    const aiHalfHrefs = (name) => within(document.getElementById('intro-ai_workflow').closest('li'))
        .getAllByRole('list', {name}).flatMap(list => within(list).getAllByRole('link'))
        .map(a => decodeURIComponent(a.getAttribute('href')))

    it.each([
        ['en', en, {
            development: ['/single-post?post_id=663#four-design-principles', '/single-post?post_id=665#principle-1-one-isolated-workspace-per-ticket', '/single-post?post_id=667#how-decisions-flow'],
            application: ['/single-post?post_id=669#the-current-defenses-layer-by-layer', '/single-post?post_id=671#architecture', '/single-post?post_id=673#how-one-round-of-testing-works'],
        }],
        ['zh-TW', zhTW, {
            development: ['/single-post?post_id=662#四個設計原則', '/single-post?post_id=664#原則一每張票一個獨立的工作區', '/single-post?post_id=666#決策怎麼流動'],
            application: ['/single-post?post_id=668#現在的防線一層一層往外', '/single-post?post_id=670#架構', '/single-post?post_id=672#一輪考試怎麼進行'],
        }],
    ])('%s: the AI claim\'s evidence is split into development and applications, each linking the new articles in that language', (locale, messages, expected) => {
        renderAbout(locale)

        expect(aiHalfHrefs(messages['about.evidence.group.development'])).toEqual(expected.development)
        expect(aiHalfHrefs(messages['about.evidence.group.application'])).toEqual(expected.application)
        // 舊證據只剩 AI 開發 SOP 可以出現,而它也不再列(兩半都是新文章);英文介面每一筆都有英文版、不標「中文」
        const aiClaim = document.getElementById('intro-ai_workflow').closest('li')
        within(aiClaim).getAllByRole('link').forEach(a => expect(a.getAttribute('href')).not.toMatch(/post_id=660#/))
        expect(aiClaim.textContent).not.toContain(messages['about.evidence.zh_only'])
    })

    // 決策 18-1 第 3 點的證據重配:每一條連到的文章編號與錨點,英文介面連英文版(有的話)
    const evidenceHrefs = (claimId) => within(document.getElementById(`intro-${claimId}`).closest('li'))
        .getAllByRole('link').map(a => decodeURIComponent(a.getAttribute('href')))

    it.each([
        ['en', {
            distributed: ['/single-post?post_id=488#-complete-deployment-architecture', '/single-post?post_id=422#-architecture', '/single-post?post_id=453#-問題點'],
            concurrency: ['/single-post?post_id=422#-grabbing-red-packets', '/single-post?post_id=424#-mass-coupon-distribution', '/single-post?post_id=477#employee-id'],
            full_stack: ['/single-post?post_id=486#introduction', '/single-post?post_id=505#-preface', '/single-post?post_id=120#-technical-architecture'],
        }],
        ['zh-TW', {
            distributed: ['/single-post?post_id=487#-完整的部署架構', '/single-post?post_id=421#-架構', '/single-post?post_id=453#-問題點'],
            concurrency: ['/single-post?post_id=421#-搶紅包', '/single-post?post_id=423#-大量發券', '/single-post?post_id=425#-員工編號'],
            full_stack: ['/single-post?post_id=463#-前言', '/single-post?post_id=447#-前言', '/single-post?post_id=116#-技術架構'],
        }],
    ])('evidence posts and anchors in %s follow the re-assignment', (locale, expected) => {
        renderAbout(locale)
        Object.entries(expected).forEach(([claimId, hrefs]) => expect(evidenceHrefs(claimId)).toEqual(hrefs))
    })

    it.each([['en', en], ['zh-TW', zhTW]])('%s has the renamed AI claim and the weekly stat, told as a finished record', async (locale, messages) => {
        renderAbout(locale)

        expect(within(section('intro')).getByText(messages['about.intro.ai_workflow.title'])).toBeInTheDocument()
        expect(messages['about.intro.ai_workflow.title']).toMatch(locale === 'en' ? /AI development & applications/ : /AI 開發與應用/)
        expect(messages['about.stats.weekly']).toMatch(/2022–2025/)
        ;['about.stats.weekly', 'about.weekly.card_title', 'about.weekly.card_body', 'about.intro.ai_workflow.sentence']
            .forEach(id => expect(messages[id]).not.toMatch(/持續|continu|keep up/i))
    })

    it('each experience shows at most 4 highlights, the rest behind "see full details"', () => {
        renderAbout('en')

        const experiences = getWorkExperiencesEn()
        const items = within(section('experience')).getAllByRole('article')
        expect(items).toHaveLength(experiences.length)

        items.forEach((item, index) => {
            expect(within(item).getByText(experiences[index].period)).toBeInTheDocument()
            expect(within(item).getByText(experiences[index].work_company_name)).toBeInTheDocument()
            const highlights = within(item).getAllByRole('listitem')
            expect(highlights.length).toBeGreaterThanOrEqual(3)
            expect(highlights.length).toBeLessThanOrEqual(4)
        })

        // 第一段的細項(例:Nginx Buffer 那一條)預設看不到,點了才出現
        const first = items[0]
        expect(within(first).queryByText(/Nginx/)).not.toBeInTheDocument()
        fireEvent.click(within(first).getByRole('button', {name: en['about.experience.show_details']}))
        expect(within(first).getByText(/Nginx/)).toBeInTheDocument()
    })

    // 決策 18-1 第 7 點、決策 34ve4-1 第 11 點、決策 35ve4-1 第 9 點:作品集兩張 AI 卡連到各自那一語系的總覽文章
    it.each([
        ['en', {platform: 681, workflow: 687}],
        ['zh-TW', {platform: 680, workflow: 686}],
    ])('%s: portfolio gains the two AI cards, each with an image and linking to its article', (locale, ids) => {
        renderAbout(locale)

        const cards = portfolioCards()
        expect(cards).toHaveLength(7 + 2)
        const hrefs = cards.map(articleHref)
        expect(hrefs).toContain(`/single-post?post_id=${ids.platform}`)
        expect(hrefs).toContain(`/single-post?post_id=${ids.workflow}`)
        ;[ids.platform, ids.workflow].forEach(id => {
            const card = cards.find(c => articleHref(c) === `/single-post?post_id=${id}`)
            expect(within(card).getByRole('img').getAttribute('src')).toBeTruthy()
        })
    })

    // 決策 30vsz-1 第 1、5 點:AI 平台卡中英都叫 Agent All;決策 34ve4-1 第 11 點起連到產品總覽
    it.each([
        ['en', 681],
        ['zh-TW', 680],
    ])('%s: the AI platform card is named Agent All, links to the product overview, and the portfolio is still nine cards', (locale, postId) => {
        renderAbout(locale)

        const portfolio = section('portfolio')
        expect(portfolioCards()).toHaveLength(9)
        const card = within(portfolio).getByRole('heading', {name: 'Agent All'}).closest('a')
        expect(card).toHaveAttribute('href', `/single-post?post_id=${postId}`)
        expect(screen.queryByText(/AI agent 維運平台/)).not.toBeInTheDocument()
        expect(screen.queryByText(/AI Agent Operations Platform/)).not.toBeInTheDocument()
    })

    // 決策 29vsz-1 第 2~5、16 點:PGCS 卡講現在的產品,名稱與位置不動
    const pgcs = {
        en: {
            postId: 476,
            summary: 'An invite-only private site for sharing text and files: passkey sign-in, real-time sync across multiple devices and rooms, and push notifications even when the page is closed.',
        },
        'zh-TW': {
            postId: 418,
            summary: '邀請制的私人文字與檔案分享站:passkey 登入,多裝置、多房間即時同步,關掉網頁也收得到推播。',
        },
    }
    const fourthCard = () => portfolioCards()[3]

    it.each(['en', 'zh-TW'])('%s: the fourth card is still PGCS, linking to its article, told as the current product', (locale) => {
        renderAbout(locale)

        const card = fourthCard()
        expect(within(card).getByRole('heading').textContent).toBe('PGCS')
        expect(card).toHaveAttribute('href', `/single-post?post_id=${pgcs[locale].postId}`)
        expect(card.textContent).toContain(pgcs[locale].summary)
        expect(screen.queryByText(/Pokemon Go/i)).not.toBeInTheDocument()
    })

    it.each(['en', 'zh-TW'])('%s: the PGCS card lists exactly its five tech tags, in order', (locale) => {
        renderAbout(locale)

        const tags = within(fourthCard()).getAllByRole('listitem').map(item => item.textContent)
        expect(tags).toEqual(['Laravel', 'Next.js', 'Laravel Reverb', 'Passkey', 'Web Push'])
    })

    it('the PGCS card shows the same in-site picture in both languages, and that picture has no text in it', () => {
        const pictureSrc = (locale) => {
            const {unmount} = renderAbout(locale)
            const src = within(fourthCard()).getByRole('img').getAttribute('src')
            unmount()
            return src
        }

        const src = pictureSrc('en')
        expect(pictureSrc('zh-TW')).toBe(src)
        expect(src).toMatch(/^\/portfolio\/[\w-]+\.svg$/)
        const svg = fs.readFileSync(path.resolve(__dirname, '../../../../public', src.slice(1)), 'utf8')
        expect(svg).not.toMatch(/<text\b/)
    })

    it('portfolio has one card per project, each with a sentence and tech tags, linking to its article', () => {
        renderAbout('en')

        const cards = portfolioCards()
        expect(cards).toHaveLength(portfolioData.en.length)
        cards.forEach((card, index) => {
            const project = portfolioData.en[index]
            expect(articleHref(card)).toBe(`/single-post?post_id=${project.post_id}`)
            expect(within(card).getByText(project.summary)).toBeInTheDocument()
            expect(project.tags.length).toBeGreaterThan(0)
            project.tags.forEach(tag => expect(within(card).getByText(tag)).toBeInTheDocument())
        })
    })

    // 決策 31ve4-1 第 6 點:有 demo 的卡底部並排「看 demo」「讀文章」,圖與標題仍開文章;沒有 demo 的卡維持整張一個連結
    it.each([
        ['en', 422],
        ['zh-TW', 421],
    ])('%s: the Choose card has "view demo" to /demo/choose beside "read the article"; picture and title still open the article', (locale, postId) => {
        renderAbout(locale)
        const messages = locale === 'en' ? en : zhTW
        const card = cardTitled('Choose')

        expect(card.matches('a')).toBe(false)
        expect(within(card).getByRole('link', {name: messages['about.portfolio.view_demo']})).toHaveAttribute('href', '/demo/choose')
        expect(within(card).getByRole('link', {name: new RegExp(messages['about.portfolio.read_article'])}))
            .toHaveAttribute('href', `/single-post?post_id=${postId}`)
        const titleLink = within(card).getByRole('heading', {name: 'Choose'}).closest('a')
        expect(titleLink).toHaveAttribute('href', `/single-post?post_id=${postId}`)
        expect(within(titleLink).getByRole('img')).toBeInTheDocument()
    })

    it.each(['en', 'zh-TW'])('%s: the LearnOrDie Blog card has no "view demo" and is still one link to its article', (locale) => {
        renderAbout(locale)
        const messages = locale === 'en' ? en : zhTW
        const card = cardTitled('LearnOrDie Blog')

        expect(within(card).queryByText(messages['about.portfolio.view_demo'])).not.toBeInTheDocument()
        expect(card.matches('a')).toBe(true)
        expect(within(section('portfolio')).getAllByRole('link', {name: messages['about.portfolio.view_demo']})).toHaveLength(4)
    })

    // 決策 34ve4-1 第 11、12 點:Agent All 卡連產品總覽、帶「看 demo」,介紹句與標籤照劇本〈作品卡〉
    const agentAll = {
        en: {
            postId: 681,
            summary: 'An AI-native enterprise platform I helped build: AI assists every step in modules like Q&A, HR and accounting, while the final decision stays with the user.',
        },
        'zh-TW': {
            postId: 680,
            summary: '參與打造的 AI 原生企業平台:問答、人事、會計等模組由 AI 協助每個流程環節,最終決定權留在使用者手上。',
        },
    }

    it.each(['en', 'zh-TW'])('%s: the Agent All card has "view demo" to /demo/agent-all beside "read the article" to the overview, with its sentence and four tags', (locale) => {
        renderAbout(locale)
        const messages = locale === 'en' ? en : zhTW
        const {postId, summary} = agentAll[locale]
        const card = cardTitled('Agent All')

        expect(card.matches('a')).toBe(false)
        expect(within(card).getByRole('link', {name: messages['about.portfolio.view_demo']})).toHaveAttribute('href', '/demo/agent-all')
        expect(within(card).getByRole('link', {name: new RegExp(messages['about.portfolio.read_article'])}))
            .toHaveAttribute('href', `/single-post?post_id=${postId}`)
        const titleLink = within(card).getByRole('heading', {name: 'Agent All'}).closest('a')
        expect(titleLink).toHaveAttribute('href', `/single-post?post_id=${postId}`)
        expect(card.textContent).toContain(summary)
        expect(within(card).getAllByRole('listitem').map(item => item.textContent)).toEqual(['AI Native', 'Human-in-the-Loop', 'LLM Agent', 'RPA'])
    })

    it('the Agent All card shows the same in-site picture in both languages, and that picture has no text in it', () => {
        const pictureSrc = (locale) => {
            const {unmount} = renderAbout(locale)
            const src = within(cardTitled('Agent All')).getByRole('img').getAttribute('src')
            unmount()
            return src
        }

        const src = pictureSrc('en')
        expect(pictureSrc('zh-TW')).toBe(src)
        expect(src).toBe('/portfolio/ai-agent-platform.svg')
        const svg = fs.readFileSync(path.resolve(__dirname, '../../../../public', src.slice(1)), 'utf8')
        expect(svg).not.toMatch(/<text\b/)
    })

    // 決策 35ve4-1 第 9 點:多 AI 協作開發流程卡標題照留,連總覽、帶「看 demo」,介紹句與標籤照劇本〈作品卡〉,圖照 demo 開場畫、不放文字
    const dispatchFlow = {
        en: {
            title: 'Multi-AI Development Workflow',
            postId: 687,
            summary: "Dispatch Flow, an AI development workflow I designed: a team of AIs takes a one-line request all the way to a merged release, while I make the trade-offs from my phone; correctness comes from structure, and it isn't tied to any one AI vendor or account.",
        },
        'zh-TW': {
            title: '多 AI 協作開發流程',
            postId: 686,
            summary: '自己設計的 AI 開發流程 Dispatch Flow:從一句需求到合併上線交給一群 AI 跑,人只在手機上做取捨;正確靠結構保證,不綁任何一家 AI 或帳號。',
        },
    }

    it.each(['en', 'zh-TW'])('%s: the multi-AI workflow card has "view demo" to /demo/dispatch-flow beside "read the article" to the overview, with its sentence and four tags', (locale) => {
        renderAbout(locale)
        const messages = locale === 'en' ? en : zhTW
        const {title, postId, summary} = dispatchFlow[locale]
        const card = cardTitled(title)

        expect(card.matches('a')).toBe(false)
        expect(within(card).getByRole('link', {name: messages['about.portfolio.view_demo']})).toHaveAttribute('href', '/demo/dispatch-flow')
        expect(within(card).getByRole('link', {name: new RegExp(messages['about.portfolio.read_article'])}))
            .toHaveAttribute('href', `/single-post?post_id=${postId}`)
        expect(within(card).getByRole('heading', {name: title}).closest('a')).toHaveAttribute('href', `/single-post?post_id=${postId}`)
        expect(card.textContent).toContain(summary)
        expect(within(card).getAllByRole('listitem').map(item => item.textContent))
            .toEqual(['Multi-Agent Orchestration', 'Git Worktree', 'Human-in-the-Loop', 'Multi-LLM'])
    })

    it('the multi-AI workflow card shows the same in-site picture in both languages, and that picture has no text in it', () => {
        const pictureSrc = (locale) => {
            const {unmount} = renderAbout(locale)
            const src = within(cardTitled(dispatchFlow[locale].title)).getByRole('img').getAttribute('src')
            unmount()
            return src
        }

        const src = pictureSrc('en')
        expect(pictureSrc('zh-TW')).toBe(src)
        expect(src).toBe('/portfolio/multi-ai-workflow.svg')
        const svg = fs.readFileSync(path.resolve(__dirname, '../../../../public', src.slice(1)), 'utf8')
        expect(svg).not.toMatch(/<text\b/)
    })

    const fortvax = {
        en: {
            postId: 488,
            summary: 'Backend of a blockchain cold wallet: rotating API keys when providers rate-limit, switching to another provider when one goes down, keeping old and new app versions working during app review, all on a production Docker Swarm cluster built for high traffic.',
        },
        'zh-TW': {
            postId: 487,
            summary: '區塊鏈冷錢包的後端:服務商限流就輪流換 key、掛了自動換一家、App 送審期間新舊版同時能用,跑在 Docker Swarm 叢集上的正式架構撐住高流量。',
        },
    }

    it.each(['en', 'zh-TW'])('%s: the FortVax card has "view demo" to /demo/fortvax beside "read the article", with its updated sentence and four tags', (locale) => {
        renderAbout(locale)
        const messages = locale === 'en' ? en : zhTW
        const {postId, summary} = fortvax[locale]
        const card = cardTitled('FortVax')

        expect(card.matches('a')).toBe(false)
        expect(within(card).getByRole('link', {name: messages['about.portfolio.view_demo']})).toHaveAttribute('href', '/demo/fortvax')
        expect(within(card).getByRole('link', {name: new RegExp(messages['about.portfolio.read_article'])}))
            .toHaveAttribute('href', `/single-post?post_id=${postId}`)
        expect(within(card).getByRole('heading', {name: 'FortVax'}).closest('a')).toHaveAttribute('href', `/single-post?post_id=${postId}`)
        expect(card.textContent).toContain(summary)
        expect(within(card).getAllByRole('listitem').map(item => item.textContent))
            .toEqual(['Docker Swarm', 'API Key Rotation', 'Provider Failover', 'API Versioning'])
    })

    it('the FortVax card shows the same in-site picture in both languages, and that picture has no text in it', () => {
        const pictureSrc = (locale) => {
            const {unmount} = renderAbout(locale)
            const src = within(cardTitled('FortVax')).getByRole('img').getAttribute('src')
            unmount()
            return src
        }

        const src = pictureSrc('en')
        expect(pictureSrc('zh-TW')).toBe(src)
        expect(src).toBe('/portfolio/fortvax.svg')
        const svg = fs.readFileSync(path.resolve(__dirname, '../../../../public', src.slice(1)), 'utf8')
        expect(svg).not.toMatch(/<text\b/)
    })

    it('opening /about#portfolio scrolls the portfolio section into view', () => {
        const scrolled = []
        const original = Element.prototype.scrollIntoView
        Element.prototype.scrollIntoView = function () {
            scrolled.push(this.id)
        }
        try {
            renderAbout('en', '/about#portfolio')
            expect(scrolled).toContain('portfolio')
        } finally {
            Element.prototype.scrollIntoView = original
        }
    })

    it('skills are static groups of clickable tags leading to that tag\'s articles, without counts', async () => {
        renderAbout('en')
        const skills = section('skills')

        const laravel = await within(skills).findByRole('link', {name: 'Laravel'})
        skillGroups.forEach(group => {
            expect(within(skills).getByRole('heading', {name: en[`about.skills.group.${group.id}`]})).toBeInTheDocument()
        })
        // 點標籤導向帶該標籤的文章列表:首頁從網址的 tags 讀標籤(src/Pages/Posts/index.jsx)
        const laravelId = tags.find(t => t.tag_name === 'Laravel').id
        expect(laravel).toHaveAttribute('href', `/?tags=${laravelId}`)

        // 不在名單內的標籤收在「全部標籤」
        expect(within(skills).queryByRole('link', {name: 'Unlisted Tag'})).not.toBeInTheDocument()
        fireEvent.click(within(skills).getByRole('button', {name: en['about.skills.all_tags']}))
        expect(within(skills).getByRole('link', {name: 'Unlisted Tag'})).toBeInTheDocument()

        // 不顯示篇數
        expect(skills.textContent).not.toMatch(/\d+\s*(articles?|篇)/i)
    })

    it('skills: the AI group shows every listed tag as a link, none of them grey text', async () => {
        renderAbout('en')
        const skills = section('skills')
        await within(skills).findByRole('link', {name: 'Laravel'})

        const aiGroup = within(skills).getByRole('heading', {name: en['about.skills.group.ai']}).parentElement
        const items = within(aiGroup).getAllByRole('listitem')
        expect(items.map(item => within(item).getByRole('link').textContent)).toEqual(aiTagNames)
        // 名單只收新文章實際掛的標籤:沒有文章的 Claude Code 不列(2026-11-15 從正式站公開 API 量到它底下 0 篇)
        expect(aiTagNames).toEqual(expect.arrayContaining(['Multi-Agent Orchestration', 'Git Worktree', 'Human-in-the-Loop', 'Semantic Search']))
        expect(aiTagNames).not.toContain('Claude Code')
    })

    it('skills show no grey, unclickable tag: every listed tag is a link and a group with no existing tag is hidden', async () => {
        // 後端沒有 AI 那一組的標籤時(例:本機資料庫還沒在後台建那幾個標籤),整組不顯示
        server.use(http.get('*/tags', () => HttpResponse.json({data: tags.filter(t => !aiTagNames.includes(t.tag_name))})))
        renderAbout('en')
        const skills = section('skills')
        await within(skills).findByRole('link', {name: 'Laravel'})

        within(skills).getAllByRole('listitem').forEach(item => {
            expect(within(item).getByRole('link')).toBeInTheDocument()
        })
        aiTagNames.forEach(name => expect(within(skills).queryByText(name)).not.toBeInTheDocument())
        expect(within(skills).queryByRole('heading', {name: en['about.skills.group.ai']})).not.toBeInTheDocument()
        ;['High Concurrency', 'Tailwind CSS'].forEach(name => {
            expect(skillGroups.flatMap(g => g.tags)).not.toContain(name)
        })
    })

    it('article timeline lists the total, exactly the latest 5 coding posts (both languages) as links, and a see-all entry to the timeline page', async () => {
        renderAbout('en')
        const posts = section('posts')

        expect(await within(posts).findByText('7 articles in total')).toBeInTheDocument()
        // 頁首的總篇數同一個算法(只算程式技術)
        expect(screen.getByText('7 articles')).toBeInTheDocument()
        expect(within(posts).queryByText('Game night post')).not.toBeInTheDocument()
        expect(within(posts).queryByText('Trip diary post')).not.toBeInTheDocument()
        const list = within(posts).getByRole('list')
        const items = within(list).getAllByRole('link')
        expect(items).toHaveLength(5)
        expect(items.map(a => a.textContent)).toEqual([
            expect.stringContaining('Newest post'),
            expect.stringContaining('Second newest'),
            expect.stringContaining('Third newest'),
            expect.stringContaining('January post'),
            expect.stringContaining('Old post C'),
        ])
        expect(items[0]).toHaveAttribute('href', '/single-post?post_id=7')
        // 中英都列:最近 5 篇裡兩種語系都有(Newest post、Third newest 是中文)
        const recentIds = items.map(a => Number(new URL(a.href, 'http://x').searchParams.get('post_id')))
        const locales = new Set(Object.values(groupedPosts).flatMap(y => Object.values(y.months).flatMap(m => m.posts))
            .filter(p => recentIds.includes(p.id)).map(p => p.locale))
        expect(locales).toEqual(new Set(['English', '中文']))
        expect(within(posts).getByRole('link', {name: new RegExp(`^${en['about.posts.view_all']}`)})).toHaveAttribute('href', '/timeline')
    })

    // 依標籤篩的列表只回目前介面語系的文章,週報全是中文 ⇒ 英文介面不給連結、改說明「中文寫成」(票 18 grill-18)
    // 週報標籤還在、只是英文介面底下沒有文章:不算「不在」,照舊有字、不連結(決策 21vsz-1 第 14 點)
    it('en: the weekly stat and card are plain text with a "written in Chinese" note, no link', async () => {
        renderAbout('en')

        const stat = await screen.findByText(en['about.stats.weekly'])
        expect(stat.closest('a')).toBeNull()
        const card = await within(section('posts')).findByTestId('laravel-weekly-card')
        expect(card.closest('a')).toBeNull()
        expect(within(card).queryByRole('link')).toBeNull()
        expect(within(card).getByText(en['about.weekly.written_in_chinese'])).toBeInTheDocument()
        expect(screen.getAllByText(en['about.weekly.written_in_chinese'])).toHaveLength(2)
        expect(en['about.weekly.written_in_chinese']).toMatch(/Chinese/)
        expect(screen.queryByRole('link', {name: new RegExp(en['about.weekly.card_link'])})).toBeNull()
    })

    it('zh-TW: the weekly stat and card still link to the list filtered by the weekly tag', async () => {
        renderAbout('zh-TW')

        expect(await screen.findByRole('link', {name: zhTW['about.stats.weekly']})).toHaveAttribute('href', '/?tags=174')
        expect(await within(section('posts')).findByTestId('laravel-weekly-card')).toHaveAttribute('href', '/?tags=174')
        expect(screen.queryByText(en['about.weekly.written_in_chinese'])).toBeNull()
    })

    // 週報標籤在後台被刪掉(後端查它回 404):中英兩邊的頁首那一格與小卡都不顯示,不連到空列表(決策 21vsz-1 第 2、14 點)
    it.each([['en', en], ['zh-TW', zhTW]])('%s: when the weekly tag is deleted, neither the weekly stat nor the card shows', async (locale, messages) => {
        let looked = false
        server.use(http.get('*/tags/174', () => {
            looked = true
            return HttpResponse.json({message: 'Not Found'}, {status: 404})
        }))
        renderAbout(locale)

        await waitFor(() => expect(looked).toBe(true))
        await screen.findByText(messages['about.stats.posts'].replace('{count}', '7'))
        await new Promise(resolve => setTimeout(resolve, 50))
        expect(screen.queryByText(messages['about.stats.weekly'])).toBeNull()
        expect(screen.queryByTestId('laravel-weekly-card')).toBeNull()
        expect(screen.queryByRole('link', {name: /tags=174/})).toBeNull()
        expect(document.querySelector('a[href="/?tags=174"]')).toBeNull()
    })

    it('section nav links point at each section anchor', () => {
        renderAbout('en')
        const nav = screen.getByRole('navigation', {name: en['about.nav.label']})
        const links = within(nav).getAllByRole('link')
        expect(links.map(a => a.getAttribute('href'))).toEqual(sections.map(id => `#${id}`))
        sections.forEach(id => expect(section(id)).not.toBeNull())
    })

    it('en shows no Chinese characters; zh-TW shows section titles in Chinese and no hard-coded English UI strings', async () => {
        const {unmount} = renderAbout('en')
        await within(section('posts')).findByText('Newest post')
        await within(section('skills')).findByRole('link', {name: 'Laravel'})
        expect(screen.getByText(en['about.intro.section_title'])).toBeInTheDocument()
        expect(document.body.textContent).not.toMatch(/[㐀-鿿]/)
        unmount()

        renderAbout('zh-TW')
        await within(section('posts')).findByText('Newest post')
        ;['about.intro.section_title', 'about.work_experience_title', 'about.portfolio', 'about.skill', 'about.posts_history']
            .forEach(id => expect(within(document.body).getAllByText(zhTW[id]).length).toBeGreaterThan(0))
        expect(document.body.textContent).not.toMatch(/show (more|less) tags/i)
    })
})

// 票 35vsz(決策 23vsz-1 第 2、6 點):手機與電腦兩種寬度都正式做好
describe('About page: phone and desktop layout', () => {
    it('every link and button has a press state, hover, a visible Tab focus and a 44px tap area', async () => {
        const {container} = renderAbout('en')
        await within(section('posts')).findByText('Newest post')
        await within(section('skills')).findByRole('link', {name: 'Laravel'})
        // 原地展開的那兩處也打開,裡面的連結一起量
        fireEvent.click(within(section('skills')).getByRole('button', {name: en['about.skills.all_tags']}))
        within(section('experience')).getAllByRole('button', {name: en['about.experience.show_details']})
            .forEach(button => fireEvent.click(button))

        expect(clickablesMissingAppFeel(container)).toEqual([])
    })

    it('content stops growing on wide screens and is centred', () => {
        renderAbout('en')
        const card = section('intro').parentElement
        expect(card).toHaveClass('mx-auto', 'max-w-6xl')
    })

    it('wide screens use the space: experiences go two per row from xl', () => {
        renderAbout('en')
        const list = section('experience').querySelector('article').parentElement
        expect(list).toHaveClass('xl:grid-cols-2')
    })

    // 手機寬底部有五格導覽(fixed bottom-0、56px 高 + 安全區):回頂端鈕要浮在它上面,不疊在一起
    it('back-to-top floats above the phone bottom nav, and back at the corner on desktop', () => {
        renderAbout('en')
        Object.defineProperty(window, 'scrollY', {configurable: true, value: window.innerHeight + 1})
        fireEvent.scroll(window)
        const button = screen.getByRole('button', {name: en['about.back_to_top']})
        expect(button.className).toContain('bottom-[calc(56px+env(safe-area-inset-bottom)+16px)]')
        expect(button).toHaveClass('lg:bottom-6')
        expect(clickablesMissingAppFeel(button.parentElement)).toEqual([])
        delete window.scrollY
    })
})
