import React, {useState} from 'react'
import {render, screen, fireEvent} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import en from '../../locales/en.json'
import IsPublicSelect from '../IsPublicSelect'
import IsFeaturedCheckbox from '../IsFeaturedCheckbox'

// 票 18(決策 18-1 第 2、8 點):新增與編輯文章可選 草稿 / 公開 / 不公開,並有「代表作」勾選。
// 兩個元件新增頁(CreatePost)與編輯頁(EditPost)共用;下面最後一條讀原始碼確認兩頁都掛上。
function Harness({initial, onForm}) {
    const [form, setForm] = useState(initial)
    const update = (next) => { setForm(next); onForm(next) }
    return (
        <IntlProvider locale="en" messages={en}>
            <IsPublicSelect form={form} setForm={update}/>
            <IsFeaturedCheckbox form={form} setForm={update}/>
        </IntlProvider>
    )
}

describe('post status select and featured checkbox', () => {
    it('offers public, private and draft, and maps each to is_public / is_draft', () => {
        const onForm = vi.fn()
        render(<Harness initial={{is_public: true, is_draft: false, is_featured: false}} onForm={onForm}/>)
        const select = screen.getByRole('combobox', {name: en['store_post.status.label']})

        expect(Array.from(select.options).map(o => o.textContent)).toEqual([
            en['store_post.is_public.option.public'], en['store_post.is_public.option.private'], en['store_post.is_public.option.draft'],
        ])

        fireEvent.change(select, {target: {value: 'draft'}})
        expect(onForm).toHaveBeenLastCalledWith(expect.objectContaining({is_draft: true, is_public: false}))
        fireEvent.change(select, {target: {value: 'private'}})
        expect(onForm).toHaveBeenLastCalledWith(expect.objectContaining({is_draft: false, is_public: false}))
        fireEvent.change(select, {target: {value: 'public'}})
        expect(onForm).toHaveBeenLastCalledWith(expect.objectContaining({is_draft: false, is_public: true}))
    })

    it('shows a draft loaded from the server as draft', () => {
        render(<Harness initial={{is_public: false, is_draft: true}} onForm={vi.fn()}/>)
        expect(screen.getByRole('combobox', {name: en['store_post.status.label']})).toHaveValue('draft')
    })

    it('has a featured checkbox that sets is_featured', () => {
        const onForm = vi.fn()
        render(<Harness initial={{is_public: true, is_draft: false, is_featured: false}} onForm={onForm}/>)

        fireEvent.click(screen.getByRole('checkbox', {name: en['store_post.is_featured.label']}))
        expect(onForm).toHaveBeenLastCalledWith(expect.objectContaining({is_featured: true}))
    })

    it.each(['CreatePost', 'EditPost'])('%s page mounts both controls', async (page) => {
        const fs = await import('node:fs')
        const source = fs.readFileSync(`src/Pages/${page}/index.jsx`, 'utf8')
        expect(source).toMatch(/<IsPublicSelect\b/)
        expect(source).toMatch(/<IsFeaturedCheckbox\b/)
        // 狀態選單不能被壓成窄條:兩頁把欄位交給 PostFormLayout,它在手機寬一欄一格、sm 起兩欄(票 36vsz)。
        // jsdom 沒有版面,量不到寬度,改守 class;實際畫面看截圖
        expect(source).toMatch(/<PostFormLayout\b/)
        const layout = fs.readFileSync('src/Components/PostFormLayout.jsx', 'utf8')
        expect(layout).toMatch(/data-testid="post-form-meta"\s+className="grid [^"]*\bgrid-cols-1 [^"]*\bsm:grid-cols-2\b/)
    })
})
