import {useIntl} from "react-intl";
import {useEffect, useMemo, useState} from "react";
import {Link} from "react-router";
import {useQueryClient} from "@tanstack/react-query";
import {useTags} from "../../APIs/tags";
import {useAuthStore} from "../../stores";
import AboutSection from "./AboutSection";
import {skillGroups} from "./aboutData";
import {FOCUS_RING, TOGGLE_CLASS} from "./aboutClass";

// 外觀維持小膠囊;after: 上下各外擴 8px,點擊區湊滿 44px 高(同首頁熱門標籤,票 34vsz / 35vsz),列距 gap-y-4 讓上下兩列的點擊區不重疊
const tagClassName = `relative inline-block py-1 px-3 border-2 border-blue-400 rounded-2xl text-xs font-semibold bg-slate-200 select-none transition-colors duration-300 cursor-pointer hover:bg-slate-400 active:bg-slate-500 after:absolute after:inset-x-0 after:-inset-y-2 after:content-[''] ${FOCUS_RING}`

// 點了到首頁、只列帶這個標籤的文章(首頁從網址的 tags 讀標籤)。開新分頁,「關於我」這一頁留在原分頁。
function TagLink({tag}) {
    return (
        <Link to={`/?tags=${tag.id}`} target={"_blank"} rel={"noreferrer"} className={tagClassName}>
            {tag.tag_name}
        </Link>
    )
}

// 技能區:前端一份靜態分組名單(決策 16-1 第 4 點),名單外的標籤收在「全部標籤」;不顯示篇數。
export default function SkillSection() {
    const intl = useIntl()
    const indexTags = useTags()
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn)
    const queryClient = useQueryClient()
    const [showAllTags, setShowAllTags] = useState(false)

    useEffect(() => {
        queryClient.invalidateQueries({queryKey: ['tags']})
    }, [isLoggedIn, queryClient]);

    const tagsByName = useMemo(() => {
        const map = new Map()
        if (indexTags.isSuccess) indexTags.data.forEach(tag => map.set(tag.tag_name, tag))
        return map
    }, [indexTags.isSuccess, indexTags.data])

    // 名單裡後端沒有的標籤不顯示、整組都沒有就不顯示整組:頁上沒有點不開的灰字(決策 18-1 第 3 點)
    const visibleGroups = useMemo(() => skillGroups
        .map(group => ({...group, tags: group.tags.map(name => tagsByName.get(name)).filter(Boolean)}))
        .filter(group => group.tags.length > 0), [tagsByName])

    const unlistedTags = useMemo(() => {
        const listed = new Set(skillGroups.flatMap(group => group.tags))
        return indexTags.isSuccess ? indexTags.data.filter(tag => !listed.has(tag.tag_name)) : []
    }, [indexTags.isSuccess, indexTags.data])

    return (
        <AboutSection id={"skills"} title={intl.formatMessage({id: "about.skill"})}>
            <p>{intl.formatMessage({id: "about.skill_description"})}</p>
            <div className={"grid gap-4 md:grid-cols-2"}>
                {visibleGroups.map(group => (
                    <div key={group.id} className={"rounded-xl border p-4 bg-white shadow-lg flex flex-col gap-3"}>
                        <h3 className={"font-bold text-lg"}>{intl.formatMessage({id: `about.skills.group.${group.id}`})}</h3>
                        <ul className={"flex flex-wrap gap-x-2 gap-y-4 py-1"}>
                            {group.tags.map(tag => <li key={tag.id}><TagLink tag={tag}/></li>)}
                        </ul>
                    </div>
                ))}
            </div>
            {unlistedTags.length > 0 &&
                <div className={"flex flex-col gap-3"}>
                    <div>
                        <button type={"button"} aria-expanded={showAllTags}
                                onClick={() => setShowAllTags(pre => !pre)}
                                className={TOGGLE_CLASS}>
                            {intl.formatMessage({id: showAllTags ? "about.skills.hide_all_tags" : "about.skills.all_tags"})}
                        </button>
                    </div>
                    {showAllTags &&
                        <ul className={"flex flex-wrap gap-x-2 gap-y-4 rounded-xl border p-4 bg-white shadow-lg"}>
                            {unlistedTags.map(tag => <li key={tag.id}><TagLink tag={tag}/></li>)}
                        </ul>
                    }
                </div>
            }
        </AboutSection>
    )
}
