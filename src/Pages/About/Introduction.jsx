import {useIntl} from "react-intl";
import AboutSection from "./AboutSection";
import {TEXT_LINK_CLASS} from "./aboutClass";
import {evidenceGroupsOf, introClaims, resolveEvidence} from "./aboutData";

function EvidenceList({evidence, labelledBy}) {
    const intl = useIntl()
    return (
        <ul aria-labelledby={labelledBy} className={"flex flex-col text-sm"}>
            {evidence.map(item => {
                const {href, isChineseOnly} = resolveEvidence(item, intl.locale)
                return (
                    <li key={item.titleId}>
                        <a href={href} target={"_blank"} rel={"noreferrer"}
                           className={TEXT_LINK_CLASS}>
                            {intl.formatMessage({id: item.titleId})}
                            {isChineseOnly && ` ${intl.formatMessage({id: "about.evidence.zh_only"})}`}
                        </a>
                    </li>
                )
            })}
        </ul>
    )
}

// 自我介紹:四條,每條一句話,底下附連到文章段落的證據(決策 16-1 第 2 點);AI 那一條的證據分「開發」「應用」兩半,各有小標(決策 18-1 第 7 點)。
export default function Introduction() {
    const intl = useIntl()
    return (
        <AboutSection id={"intro"} title={intl.formatMessage({id: "about.intro.section_title"})}>
            <ul className={"grid gap-4 md:grid-cols-2"}>
                {introClaims.map(claim => (
                    <li key={claim.id} aria-labelledby={`intro-${claim.id}`}
                        className={"flex flex-col gap-2 rounded-xl border p-4 bg-white shadow-lg"}>
                        <h3 id={`intro-${claim.id}`} className={"font-bold text-xl"}>
                            {intl.formatMessage({id: `about.intro.${claim.id}.title`})}
                        </h3>
                        <p>{intl.formatMessage({id: `about.intro.${claim.id}.sentence`})}</p>
                        <div className={"text-sm text-gray-400"}>{intl.formatMessage({id: "about.evidence.label"})}</div>
                        {evidenceGroupsOf(claim).map(group => group.id
                            ? (
                                <div key={group.id} className={"flex flex-col gap-1"}>
                                    <h4 id={`intro-${claim.id}-${group.id}`} className={"text-sm font-semibold text-gray-600"}>
                                        {intl.formatMessage({id: `about.evidence.group.${group.id}`})}
                                    </h4>
                                    <EvidenceList evidence={group.evidence} labelledBy={`intro-${claim.id}-${group.id}`}/>
                                </div>
                            )
                            : <EvidenceList key={"all"} evidence={group.evidence}/>
                        )}
                    </li>
                ))}
            </ul>
        </AboutSection>
    )
}
