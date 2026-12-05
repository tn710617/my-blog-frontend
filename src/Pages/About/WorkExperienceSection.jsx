import {useIntl} from "react-intl";
import {getWorkExperiencesZhTw} from "./WorkExperiencesZhTw";
import {getWorkExperiencesEn} from "./WorkExperiencesEn";
import SingleWorkExperience from "./SingleWorkExperience";
import AboutSection from "./AboutSection";

export default function WorkExperienceSection() {
    const intl = useIntl()
    const workExperiences = intl.locale === "en" ? getWorkExperiencesEn() : getWorkExperiencesZhTw()

    return (
        <AboutSection id={"experience"} title={intl.formatMessage({id: "about.work_experience_title"})}>
            {/* xl 起一排兩段,寬螢幕不留大片空白;items-start:一段展開「看完整內容」時旁邊那段不跟著拉高 */}
            <div className={"grid gap-4 xl:grid-cols-2 items-start"}>
                {workExperiences.map((workExperience, index) => (
                    <SingleWorkExperience key={index}
                                          jobTitle={workExperience.title}
                                          period={workExperience.period}
                                          companyName={workExperience.work_company_name}
                                          highlights={workExperience.highlights}
                                          details={workExperience.work_experience_description}
                                          companyLogo={workExperience.work_company_logo}
                    />
                ))}
            </div>
        </AboutSection>
    )
}
