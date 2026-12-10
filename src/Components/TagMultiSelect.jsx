import React, {useMemo, useState} from "react";
import {useIntl} from "react-intl";
import toast from "react-hot-toast";
import {Combobox, ComboboxInput, ComboboxOption, ComboboxOptions} from "@headlessui/react";
import {IoClose} from "react-icons/io5";
import {conflictingTagName, useCreateTag} from "../APIs/tags";
import {matchTags} from "./tagMatch";

const normalize = (name) => (name ?? "").trim().toLowerCase()

// 寫文章 / 改文章的標籤欄(決策 21vsz-1 第 6、7 點):Headless UI 的多選下拉,可多選、可打字篩選,
// 打一個不存在的名字時多一個「建立」選項,當場建好並掛上。同名(去頭尾空白、不分大小寫)由後端擋,
// 撞到時改掛那個既有的標籤並提示撞到哪一個。打字篩選與後台標籤管理共用 tagMatch.js 的比對規則(決策 22vsz-1 第 7 點,票 30vsz),
// 這裡不顯示篇數、不加篩選。守它的是 src/Pages/CreatePost/__tests__/TagField.test.js。
export default function TagMultiSelect({tags = [], selectedTagIds = [], onChange, placeholder}) {
    const intl = useIntl()
    const createTag = useCreateTag()
    const [query, setQuery] = useState("")
    // 剛建好、標籤清單還沒重新讀回來之前,先記在這裡,選取的那一顆才顯示得出名字
    const [justCreated, setJustCreated] = useState([])

    const allTags = useMemo(() => {
        const map = new Map()
        ;[...(tags ?? []), ...justCreated].forEach(tag => map.set(tag.id, tag))
        return [...map.values()]
    }, [tags, justCreated])
    const tagsById = useMemo(() => new Map(allTags.map(tag => [tag.id, tag])), [allTags])
    const selectedTags = (selectedTagIds ?? []).map(id => tagsById.get(id)).filter(Boolean)

    const typed = query.trim()
    const filtered = matchTags(allTags, typed)
    const canCreate = typed !== "" && !allTags.some(tag => normalize(tag.tag_name) === normalize(typed))

    const emit = (ids) => onChange?.([...new Set(ids)])

    const handleChange = async (values) => {
        const newOne = values.find(value => value.isNew)
        const ids = values.filter(value => !value.isNew).map(value => value.id)
        setQuery("")
        if (!newOne) {
            emit(ids)
            return
        }
        try {
            const tag = await createTag.mutateAsync(newOne.tag_name)
            setJustCreated(previous => [...previous, tag])
            emit([...ids, tag.id])
        } catch (error) {
            const name = conflictingTagName(error)
            const conflictId = error?.response?.data?.conflicting_tag?.id
            toast.error(name
                ? intl.formatMessage({id: "tags.duplicate"}, {name})
                : intl.formatMessage({id: "tags.action_failed"}))
            emit(conflictId ? [...ids, conflictId] : ids)
        }
    }

    const removeTag = (id) => emit((selectedTagIds ?? []).filter(selectedId => selectedId !== id))

    return (
        <Combobox multiple immediate value={selectedTags} by="id" onChange={handleChange} onClose={() => setQuery("")}>
            <div className={"relative"}>
                <div className={"flex flex-wrap items-center gap-2 w-full min-h-12 border border-gray-300 rounded-md shadow-sm bg-white px-2 py-1 focus-within:border-indigo-300 focus-within:ring focus-within:ring-indigo-200 focus-within:ring-opacity-50"}>
                    {selectedTags.map(tag => (
                        <span key={tag.id} data-testid={"selected-tag"}
                              className={"inline-flex max-w-full items-center gap-1 rounded-2xl bg-slate-200 border border-blue-400 px-2 py-0.5 text-sm"}>
                            <span className={"min-w-0 break-all"}>{tag.tag_name}</span>
                            <button type={"button"} onClick={() => removeTag(tag.id)}
                                    aria-label={intl.formatMessage({id: "tags.remove_from_post"}, {name: tag.tag_name})}
                                    className={"relative rounded-full text-gray-500 select-none hover:text-gray-900 active:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 after:absolute after:-inset-3.5 after:content-['']"}>
                                <IoClose aria-hidden={"true"}/>
                            </button>
                        </span>
                    ))}
                    {/* 焦點框只留外層那圈淡藍 ring(與標題欄一致):outline-0 只把寬度設 0,瀏覽器 outline-style:auto 的焦點框照畫,要用 outline-none */}
                    <ComboboxInput
                        aria-label={intl.formatMessage({id: "tags.field_label"})}
                        placeholder={placeholder}
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        className={"flex-1 min-w-[8rem] h-10 text-lg outline-none border-0 focus:ring-0 px-2 bg-transparent"}
                    />
                </div>
                <ComboboxOptions
                    className={"absolute z-20 mt-1 max-h-60 w-full overflow-auto overscroll-contain rounded-md bg-white py-1 shadow-lg ring-1 ring-black/5 empty:invisible"}>
                    {canCreate &&
                        <ComboboxOption value={{id: null, tag_name: typed, isNew: true}}
                                        className={"flex min-h-11 cursor-pointer select-none items-center px-4 py-2 text-indigo-700 data-[focus]:bg-indigo-50 active:bg-indigo-100"}>
                            {intl.formatMessage({id: "tags.create_option"}, {name: typed})}
                        </ComboboxOption>}
                    {filtered.map(tag => (
                        <ComboboxOption key={tag.id} value={tag}
                                        className={"group flex min-h-11 cursor-pointer select-none items-center justify-between px-4 py-2 data-[focus]:bg-indigo-50 active:bg-indigo-100"}>
                            <span>{tag.tag_name}</span>
                            <span className={"invisible text-indigo-600 group-data-[selected]:visible"} aria-hidden={"true"}>✓</span>
                        </ComboboxOption>
                    ))}
                </ComboboxOptions>
            </div>
        </Combobox>
    )
}
