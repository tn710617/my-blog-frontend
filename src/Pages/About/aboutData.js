import {useTagExists} from "../../APIs/tags";

// 「關於我」頁的資料(決策 16)。這裡是資料不是規則:增減自我介紹的證據、技能分組名單,改這一份就好。
// 文案本身(句子)在 src/locales/*.json 的 about.* 底下;這裡只放「連到哪裡」。

// 聯絡方式。LinkedIn / Medium 沿用頁尾已在用的環境變數,不另寫一份。
// Email 由需求方 2026-11-13 指定(票 10 拷問);設成 null 頁上就不顯示 Email 那個連結。
export function getContacts() {
    return {
        email: "tn710617@gmail.com",
        linkedin: import.meta.env.VITE_LINKEDIN_URL ?? null,
        medium: import.meta.env.VITE_MEDIUM_URL ?? null,
    }
}

// 證據連結:每一筆指向文章的某一段。anchor 是那一段標題經 rehype-slug 產生的 id(文章頁 PostBody 用的同一套)。
// 有英文版的文章,en 指向英文版;沒有英文版的只寫 zh,英文介面照樣連過去,並標示「中文」。
// titleId 是連結文字在 locales 裡的 key。
export const introClaims = [
    {
        id: "distributed",
        evidence: [
            {
                titleId: "about.evidence.fortvax_deploy",
                zh: {postId: 487, anchor: "-完整的部署架構"},
                en: {postId: 488, anchor: "-complete-deployment-architecture"},
            },
            {
                titleId: "about.evidence.choose_architecture",
                zh: {postId: 421, anchor: "-架構"},
                en: {postId: 422, anchor: "-architecture"},
            },
            {
                // 決策 18-1 第 3 點:Echoss 持續部署是單機切換、撐不起「多節點」,換成 Docker Swarm 正式環境事故那一段
                titleId: "about.evidence.docker_swarm_prune",
                zh: {postId: 453, anchor: "-問題點"},
            },
        ],
    },
    {
        id: "concurrency",
        evidence: [
            {
                titleId: "about.evidence.choose_red_packet",
                zh: {postId: 421, anchor: "-搶紅包"},
                en: {postId: 422, anchor: "-grabbing-red-packets"},
            },
            {
                titleId: "about.evidence.echoss_coupons",
                zh: {postId: 423, anchor: "-大量發券"},
                en: {postId: 424, anchor: "-mass-coupon-distribution"},
            },
            {
                // 決策 18-1 第 3 點:MySQL lock 那篇篇幅短、只有中文,換成日日考核的員工編號段(有英文版)
                titleId: "about.evidence.daily_assessment_employee_id",
                zh: {postId: 425, anchor: "-員工編號"},
                en: {postId: 477, anchor: "employee-id"},
            },
        ],
    },
    {
        id: "full_stack",
        evidence: [
            {
                titleId: "about.evidence.vapt",
                zh: {postId: 463, anchor: "-前言"},
                en: {postId: 486, anchor: "introduction"},
            },
            {
                titleId: "about.evidence.vpn_before_ssh",
                zh: {postId: 447, anchor: "-前言"},
                en: {postId: 505, anchor: "-preface"},
            },
            {
                titleId: "about.evidence.own_blog",
                zh: {postId: 116, anchor: "-技術架構"},
                en: {postId: 120, anchor: "-technical-architecture"},
            },
        ],
    },
    {
        // 「AI 開發與應用」(決策 18-1 第 7、12 點,票 19):證據分「開發」「應用」兩半,各自最多三筆。
        // 開發由多 AI 協作開發流程撐、應用由 Agent All 撐(決策 30vsz);每筆都是「AI 開發與應用」系列的新文章,中英兩版。
        // 應用這一半只列 Agent All 的文章,本站語意搜尋那篇(674 / 675)不列;AI 開發 SOP(660)只是分次上線時暫留的證據,不列(決策 18-1 第 7、12 點)。
        id: "ai_workflow",
        evidenceGroups: [
            {
                id: "development",
                evidence: [
                    {
                        titleId: "about.evidence.ai_division_of_work",
                        zh: {postId: 662, anchor: "四個設計原則"},
                        en: {postId: 663, anchor: "four-design-principles"},
                    },
                    {
                        titleId: "about.evidence.ai_no_overwrite",
                        zh: {postId: 664, anchor: "原則一每張票一個獨立的工作區"},
                        en: {postId: 665, anchor: "principle-1-one-isolated-workspace-per-ticket"},
                    },
                    {
                        titleId: "about.evidence.ai_human_decides",
                        zh: {postId: 666, anchor: "決策怎麼流動"},
                        en: {postId: 667, anchor: "how-decisions-flow"},
                    },
                ],
            },
            {
                id: "application",
                evidence: [
                    {
                        titleId: "about.evidence.ai_safe_data_access",
                        zh: {postId: 668, anchor: "現在的防線一層一層往外"},
                        en: {postId: 669, anchor: "the-current-defenses-layer-by-layer"},
                    },
                    {
                        titleId: "about.evidence.ai_connect_out",
                        zh: {postId: 670, anchor: "架構"},
                        en: {postId: 671, anchor: "architecture"},
                    },
                    {
                        titleId: "about.evidence.ai_measurable_quality",
                        zh: {postId: 672, anchor: "一輪考試怎麼進行"},
                        en: {postId: 673, anchor: "how-one-round-of-testing-works"},
                    },
                ],
            },
        ],
    },
]

// 一條說法的證據分組:分了「開發」「應用」那種兩半的照它的 evidenceGroups,其餘是沒有小標的一組。
export function evidenceGroupsOf(claim) {
    return claim.evidenceGroups ?? [{id: null, evidence: claim.evidence}]
}

// 依介面語系挑證據要連的那一版。回傳 {href, isChineseOnly}。
export function resolveEvidence(evidence, locale) {
    const target = locale === "en" && evidence.en ? evidence.en : evidence.zh
    return {
        href: `/single-post?post_id=${target.postId}#${encodeURIComponent(target.anchor)}`,
        isChineseOnly: locale === "en" && !evidence.en,
    }
}

// 技能區的靜態分組名單(決策 16-1 第 4 點)。tags 是後端標籤的 tag_name 原字;
// 名單裡寫了、後端沒有的標籤不顯示,一個都沒有的分組整組不顯示(SkillSection.jsx,決策 18-1 第 3 點:頁上沒有點不開的灰字)。
// 不在名單內的標籤留在「全部標籤」。High Concurrency、Tailwind CSS 底下沒有公開文章(2026-11-14 從正式站公開 API 量到),決策 18-1 第 3 點拿掉;不加 Kubernetes、NextJS。
export const skillGroups = [
    {id: "backend", tags: ["Laravel", "PHP", "MySQL", "Redis", "PHP-FPM"]},
    {id: "infrastructure", tags: ["Docker", "Docker Swarm", "CI/CD", "Nginx", "GCP", "AWS"]},
    {id: "security", tags: ["VAPT", "WireGuard", "SSH", "Cookie", "Networking"]},
    {id: "frontend", tags: ["React", "TypeScript", "JavaScript", "Browser", "CSS"]},
    {id: "blockchain", tags: ["Blockchain", "Ethereum", "MetaMask", "Blockchain Node", "Tron"]},
    // AI 開發與應用(票 19):「AI 開發與應用」系列七篇文章實際掛的標籤(正式站標籤 176–181、183)。
    // Claude Code(175)後端有、但 2026-11-15 從正式站公開 API 量到底下 0 篇,不列。
    {id: "ai", tags: ["AI", "AI Dev", "AI App", "Multi-Agent Orchestration", "Git Worktree", "Human-in-the-Loop", "Semantic Search"]},
]

// 「Laravel 週報」標籤(正式站資料庫裡的 id 174,決策 18-1 第 10 點):頁首那一格與年表區的小卡連到依它篩的首頁列表。
// 標籤由後台管理、可能被刪(決策 21vsz-1 第 2、14 點):被刪了那兩處就不顯示,判斷用 useLaravelWeeklyTagExists(不看介面語言)。
export const LARAVEL_WEEKLY_TAG_ID = 174
export const laravelWeeklyHref = `/?tags=${LARAVEL_WEEKLY_TAG_ID}`
// true:還在 / false:被刪了 / undefined:還在查(查的時候兩處先不顯示,免得閃一下又收起來)
export const useLaravelWeeklyTagExists = () => useTagExists(LARAVEL_WEEKLY_TAG_ID)
// 依標籤篩的列表只回目前介面語系的文章,週報全是中文 ⇒ 只有中文介面給連結;
// 英文介面保留文字、拿掉連結、補一句「中文寫成」(票 18 grill-18,決策 18-1 第 10 點)
export const isLaravelWeeklyLinked = (locale) => locale === "zh-TW"

// 頁上的區塊與導覽順序。id 同時是區塊的錨點。
export const sections = ["intro", "experience", "portfolio", "skills", "posts"]
