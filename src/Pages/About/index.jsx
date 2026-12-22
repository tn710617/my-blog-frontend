import Title from "./Title";
import Introduction from "./Introduction";
import SkillSection from "./SkillSection";
import WorkExperienceSection from "./WorkExperienceSection";
import {useEffect} from "react";
import {useCategoryStore} from "../../stores";
import PostsTimeline from "./PostsTimeline";
import Portfolio from "./Portfolio";
import SectionNav from "./SectionNav";
import BackToTop from "./BackToTop";
import {useIntl} from "react-intl";
import usePageMeta from "../../hooks/usePageMeta";
import useScrollToHash from "../SinglePost/useScrollToHash";

export default function About() {
    const intl = useIntl()
    usePageMeta(intl.formatMessage({id: "page_title.about"}))
    useScrollToHash(true)
    const setCategoryId = useCategoryStore((state) => state.setCategoryId)
    useEffect(() => {
        setCategoryId(null)
    }, [setCategoryId]);

    return (
        <>
            {/* 手機寬左右各留一點邊;電腦寬最寬 max-w-6xl 置中,寬螢幕不再無限拉寬(票 35vsz,決策 23vsz-1 第 6 點②) */}
            <div className={"px-3 py-4 lg:px-6 lg:py-8"}>
                <div
                    className={"mx-auto flex flex-col w-full max-w-6xl min-w-0 gap-10 rounded-xl px-4 sm:px-8 lg:px-12 shadow-xl bg-gray-50 py-7"}>
                    <Title/>
                    <SectionNav/>
                    <Introduction/>
                    <WorkExperienceSection/>
                    <Portfolio/>
                    <SkillSection/>
                    <PostsTimeline/>
                </div>
            </div>
            <BackToTop/>
        </>
    )
}
