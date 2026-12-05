import React, {useState} from "react";
import {useIntl} from "react-intl";
import toast from "react-hot-toast";
import {AiOutlineTags} from "react-icons/ai";
import Modal from "../../Components/Modal";
import Spinner from "../../Components/Spinner";
import {conflictingTagName, useCreateTag, useDeleteTag, useTagPostCount, useTags, useUpdateTag} from "../../APIs/tags";
import {matchTags} from "../../Components/tagMatch";

const buttonClass = "rounded-md px-3 py-1.5 text-sm font-semibold"

// 三選一篩選(決策 22vsz-1 第 6 點):「沒有文章」看後端給管理者的 post_count,含草稿與不公開都是 0 才列入
const FILTERS = {
    all: () => true,
    private: (tag) => tag.is_private,
    unused: (tag) => tag.post_count === 0,
}

// 標籤管理(決策 21vsz-1 第 2、3、5、6 點):新增、改名、切換私人、刪除。
// 登入後的標籤清單含私人與沒有文章的(後端 GET v1/tags 對管理者全部列出);
// 刪除前當場數掛著它的文章(含草稿)並要確認;同名被擋時說出撞到哪一個。
// 決策 22vsz-1 第 2~6 點(票 30vsz):清單在限高、框內捲動的區塊裡,上方是模糊搜尋(比對規則與標籤欄共用 tagMatch.js)
// 與「全部 / 私人 / 沒有文章」三選一,每一列顯示掛著幾篇。守它的是 __tests__/TagManagement.test.js。
export default function TagManagement() {
    const intl = useIntl()
    const tags = useTags()
    const createTag = useCreateTag()
    const updateTag = useUpdateTag()
    const deleteTag = useDeleteTag()
    const [newName, setNewName] = useState("")
    const [createError, setCreateError] = useState(null)
    const [editing, setEditing] = useState(null) // {id, name, error}
    const [pendingDelete, setPendingDelete] = useState(null)
    const postCount = useTagPostCount(pendingDelete?.id ?? null)
    const [search, setSearch] = useState("")
    const [filter, setFilter] = useState("all")

    const list = tags.data ?? []
    const shown = matchTags(list.filter(FILTERS[filter]), search)

    const errorMessage = (error) => {
        const name = conflictingTagName(error)
        return name
            ? intl.formatMessage({id: "tags.duplicate"}, {name})
            : intl.formatMessage({id: "tags.action_failed"})
    }

    const handleCreate = async (event) => {
        event.preventDefault()
        if (newName.trim() === "") return
        try {
            await createTag.mutateAsync(newName.trim())
            setNewName("")
            setCreateError(null)
            toast.success(intl.formatMessage({id: "settings.tags.created"}))
        } catch (error) {
            setCreateError(errorMessage(error))
        }
    }

    const handleRename = async (event) => {
        event.preventDefault()
        if (editing.name.trim() === "") return
        try {
            await updateTag.mutateAsync({id: editing.id, tag_name: editing.name.trim()})
            setEditing(null)
            toast.success(intl.formatMessage({id: "settings.tags.renamed"}))
        } catch (error) {
            setEditing({...editing, error: errorMessage(error)})
        }
    }

    const togglePrivate = async (tag) => {
        try {
            await updateTag.mutateAsync({id: tag.id, is_private: !tag.is_private})
        } catch (error) {
            toast.error(errorMessage(error))
        }
    }

    const reallyDelete = async (tag) => {
        try {
            await deleteTag.mutateAsync(tag.id)
            toast.success(intl.formatMessage({id: "settings.tags.deleted"}))
        } catch (error) {
            toast.error(errorMessage(error))
        } finally {
            setPendingDelete(null)
        }
    }

    return (
        <section id="tags" aria-labelledby="settings-tags-title" className="rounded-xl bg-white p-6 shadow-lg">
            <div className="flex items-center gap-2 border-b-2 border-black pb-4">
                <AiOutlineTags className="text-2xl text-indigo-600" aria-hidden="true"/>
                <h2 id="settings-tags-title" className="text-xl font-semibold">{intl.formatMessage({id: "settings.tags.title"})}</h2>
            </div>
            <p className="mt-4 text-sm text-gray-600">{intl.formatMessage({id: "settings.tags.description"})}</p>

            <form onSubmit={handleCreate} className="mt-4 flex flex-col gap-2 sm:flex-row">
                <label className="sr-only" htmlFor="new-tag-name">{intl.formatMessage({id: "settings.tags.name_label"})}</label>
                <input id="new-tag-name" value={newName} maxLength={255}
                       onChange={(e) => { setNewName(e.target.value); setCreateError(null) }}
                       placeholder={intl.formatMessage({id: "settings.tags.name_placeholder"})}
                       className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none sm:max-w-xs"/>
                <button type="submit" disabled={createTag.isPending || newName.trim() === ""}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 font-semibold text-gray-100 transition-colors duration-500 hover:bg-blue-500 disabled:opacity-70">
                    {createTag.isPending ? <Spinner/> : intl.formatMessage({id: "settings.tags.create_button"})}
                </button>
            </form>
            {createError && <p role="alert" className="mt-2 text-sm text-red-600">{createError}</p>}

            {tags.isLoading && <p className="mt-6 text-gray-500">{intl.formatMessage({id: "settings.loading"})}</p>}
            {tags.isError && <p className="mt-6 text-red-600">{intl.formatMessage({id: "settings.load_failed"})}</p>}
            {tags.isSuccess && list.length === 0 &&
                <p className="mt-6 rounded-lg bg-gray-50 p-4 text-center text-gray-500">{intl.formatMessage({id: "settings.tags.empty"})}</p>}

            {list.length > 0 && <>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <label className="sr-only" htmlFor="tag-search">{intl.formatMessage({id: "settings.tags.search_label"})}</label>
                    <input id="tag-search" type="search" value={search}
                           onChange={(e) => setSearch(e.target.value)}
                           placeholder={intl.formatMessage({id: "settings.tags.search_placeholder"})}
                           className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none sm:max-w-xs"/>
                    <fieldset className="flex shrink-0 self-start overflow-hidden rounded-md border border-gray-300 text-sm sm:self-auto">
                        <legend className="sr-only">{intl.formatMessage({id: "settings.tags.filter_label"})}</legend>
                        {Object.keys(FILTERS).map((key) => (
                            <label key={key}
                                   className="cursor-pointer border-l border-gray-300 px-3 py-2 first-of-type:border-l-0 has-[:checked]:bg-indigo-600 has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-300">
                                <input type="radio" name="tag-filter" value={key} checked={filter === key}
                                       onChange={() => setFilter(key)} className="sr-only"/>
                                {intl.formatMessage({id: `settings.tags.filter.${key}`})}
                            </label>
                        ))}
                    </fieldset>
                </div>
                <div data-testid="tag-list-scroll" className="mt-3 max-h-[60vh] overflow-y-auto overscroll-contain rounded-lg border border-gray-100">
                {shown.length === 0 &&
                    <p className="p-4 text-center text-sm text-gray-500">{intl.formatMessage({id: "settings.tags.no_match"})}</p>}
                <ul className="divide-y divide-gray-100 px-3">
                    {shown.map((tag) => (
                        <li key={tag.id} data-testid="tag-row" className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                            {editing?.id === tag.id
                                ? <form onSubmit={handleRename} className="flex min-w-0 flex-1 flex-col gap-2">
                                    <div className="flex flex-col gap-2 sm:flex-row">
                                        <label className="sr-only" htmlFor={`rename-tag-${tag.id}`}>{intl.formatMessage({id: "settings.tags.rename_label"}, {name: tag.tag_name})}</label>
                                        <input id={`rename-tag-${tag.id}`} value={editing.name} maxLength={255} autoFocus
                                               onChange={(e) => setEditing({...editing, name: e.target.value, error: null})}
                                               className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none sm:max-w-xs"/>
                                        <div className="flex gap-2">
                                            <button type="submit" disabled={updateTag.isPending}
                                                    className={`${buttonClass} bg-indigo-600 text-white hover:bg-indigo-500`}>
                                                {intl.formatMessage({id: "settings.tags.save_button"})}
                                            </button>
                                            <button type="button" onClick={() => setEditing(null)}
                                                    className={`${buttonClass} bg-gray-100 text-gray-700 hover:bg-gray-200`}>
                                                {intl.formatMessage({id: "passkeys.cancel_button"})}
                                            </button>
                                        </div>
                                    </div>
                                    {editing.error && <p role="alert" className="text-sm text-red-600">{editing.error}</p>}
                                </form>
                                : <>
                                    <div className="flex min-w-0 flex-1 items-center gap-2">
                                        <span data-testid="tag-name" className="break-all font-medium text-gray-900">{tag.tag_name}</span>
                                        {tag.post_count !== undefined &&
                                            <span data-testid="tag-post-count" className="shrink-0 text-xs text-gray-500">
                                                {intl.formatMessage({id: "settings.tags.post_count"}, {count: tag.post_count})}
                                            </span>}
                                        {tag.is_private &&
                                            <span className="rounded bg-gray-200 px-2 py-0.5 text-xs text-gray-700">{intl.formatMessage({id: "settings.tags.private_badge"})}</span>}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button type="button" onClick={() => setEditing({id: tag.id, name: tag.tag_name, error: null})}
                                                aria-label={intl.formatMessage({id: "settings.tags.rename_label"}, {name: tag.tag_name})}
                                                className={`${buttonClass} bg-gray-100 text-gray-700 hover:bg-gray-200`}>
                                            {intl.formatMessage({id: "settings.tags.rename_button"})}
                                        </button>
                                        <button type="button" onClick={() => togglePrivate(tag)} disabled={updateTag.isPending}
                                                aria-label={intl.formatMessage({id: tag.is_private ? "settings.tags.make_public_label" : "settings.tags.make_private_label"}, {name: tag.tag_name})}
                                                className={`${buttonClass} bg-gray-100 text-gray-700 hover:bg-gray-200`}>
                                            {intl.formatMessage({id: tag.is_private ? "settings.tags.make_public" : "settings.tags.make_private"})}
                                        </button>
                                        <button type="button" onClick={() => setPendingDelete(tag)} disabled={deleteTag.isPending}
                                                aria-label={intl.formatMessage({id: "settings.tags.delete_label"}, {name: tag.tag_name})}
                                                className={`${buttonClass} bg-red-50 text-red-700 hover:bg-red-100`}>
                                            {intl.formatMessage({id: "settings.tags.delete_button"})}
                                        </button>
                                    </div>
                                </>}
                        </li>
                    ))}
                </ul>
                </div>
            </>}

            <Modal
                open={pendingDelete !== null}
                type="danger"
                title={intl.formatMessage({id: "settings.tags.confirm_delete.title"}, {name: pendingDelete?.tag_name ?? ""})}
                body={postCount.isSuccess
                    ? intl.formatMessage({id: "settings.tags.confirm_delete.body"}, {count: postCount.data})
                    : postCount.isError
                        ? intl.formatMessage({id: "settings.tags.confirm_delete.count_failed"})
                        : intl.formatMessage({id: "settings.tags.confirm_delete.counting"})}
                goBackButtonText={intl.formatMessage({id: "settings.tags.delete_button"})}
                handleGoBackButtonClick={() => postCount.isSuccess && reallyDelete(pendingDelete)}
                isLoading={deleteTag.isPending || postCount.isFetching}
                secondaryButtonText={intl.formatMessage({id: "passkeys.cancel_button"})}
                onSecondaryClick={() => setPendingDelete(null)}
                onHide={() => setPendingDelete(null)}
            />
        </section>
    )
}
