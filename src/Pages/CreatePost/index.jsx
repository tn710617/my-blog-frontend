import React from "react";
import {useId} from "react";
import MarkdownEditor from "../../Components/MarkdownEditor";
import {useTags} from "../../APIs/tags";
import {useCategories} from "../../APIs/categories";
import {useStorePost} from "../../APIs/posts";
import PostTitleInput from "../../Components/PostTitleInput";
import {handleStorePostError} from "./handlers";
import DateInput from "../../Components/DateInput";
import IsPublicSelect from "../../Components/IsPublicSelect";
import IsFeaturedCheckbox from "../../Components/IsFeaturedCheckbox";
import {useIntl} from "react-intl";
import LocaleSelect from "../../Components/LocaleSelect";
import CategorySelection from "../../Components/CategorySelection";
import toast from "react-hot-toast";
import PublishMediumSelection from "../../Components/PublishMediumSelection";
import IsPreviewDisplayedSelect from "../../Components/IsPreviewDisplayedSelect";
import {useCreatePostForm} from "../../hooks/useCreatePostForm";
import TagMultiSelect from "../../Components/TagMultiSelect";
import PostFormLayout, {EDITOR_HEIGHT} from "../../Components/PostFormLayout";
import PostFormField, {PostFormFieldGroup} from "../../Components/PostFormField";
import PostFormQueryField from "../../Components/PostFormQueryField";
import LeaveConfirmSheet from "../../Components/LeaveConfirmSheet";
import usePostSaveFeedback from "../../hooks/usePostSaveFeedback";
import useLeaveGuard from "../../hooks/useLeaveGuard";

export default function CreatePost() {
    // Navigation and internationalization
    const intl = useIntl()

    // API queries
    const tags = useTags()
    const categories = useCategories()
    const storePost = useStorePost()

    // Form management with our custom hook
    const { form, setForm, clearForm, markdownContentLen, handleMarkdownChange, hasContent, hasRequiredContent } = useCreatePostForm()


    const feedback = usePostSaveFeedback()
    const titleErrorElementId = useId()
    const leaveGuard = useLeaveGuard(hasContent)

    // Event handlers
    const handleResetButtonClick = (event) => {
        event.preventDefault()
        if (!hasContent) return
        clearForm()
    }

    const handleStoreButtonSuccess = () => {
        toast.success(intl.formatMessage({id: 'toast.store_post.post_created'}))
        leaveGuard.leaveTo('/')
        clearForm()
    }

    const generateAutoTitle = () => {
        const now = new Date()
        const year = now.getFullYear()
        const month = String(now.getMonth() + 1).padStart(2, '0')
        const day = String(now.getDate()).padStart(2, '0')
        const hour = String(now.getHours()).padStart(2, '0')
        const minute = String(now.getMinutes()).padStart(2, '0')

        const timeString = `${year}${month}${day}${hour}${minute}`
        const prefix = intl.formatMessage({id: "store_post.auto_title_prefix"})
        return `${prefix} ${timeString}`
    }

    const handleStoreButtonClick = (event) => {
        event.preventDefault()
        if (!hasRequiredContent || storePost.isPending) return

        // Auto-generate title for lifestyle category if title is empty
        const finalForm = {...form}
        if (form.category_id === "3" && !form.post_title) {
            finalForm.post_title = generateAutoTitle()
        }

        feedback.beginSave()
        storePost.mutate(finalForm, {
            onError: (error) => {
                handleStorePostError(error)
                feedback.handleSaveError(error)
            },
            onSuccess: handleStoreButtonSuccess
        })
    }

    return (<>
        <PostFormLayout
            heading={intl.formatMessage({id: "store_post.title"})}
            titleField={<PostFormField label={intl.formatMessage({id: "store_post.post_title.label"})}
                                       testId="post-title-field" errorId={titleErrorElementId}
                                       error={feedback.titleErrorId && intl.formatMessage({id: feedback.titleErrorId})}>
                <PostTitleInput form={form} setForm={setForm} isValid={!feedback.titleErrorId}
                                setIsValid={feedback.clearTitleError} inputRef={feedback.titleRef}
                                errorId={titleErrorElementId}/>
            </PostFormField>}
            metaFields={<>
                <PostFormQueryField query={categories} label={intl.formatMessage({id: "store_post.category.label"})}
                                    errorMessageId={"post_form.load_failed.categories"}>
                    <PostFormField label={intl.formatMessage({id: "store_post.category.label"})}>
                        <CategorySelection form={form} setForm={setForm} categories={categories}/>
                    </PostFormField>
                </PostFormQueryField>
                <PostFormField label={intl.formatMessage({id: "store_post.should_publish_medium.label"})}>
                    <PublishMediumSelection form={form} setForm={setForm}/>
                </PostFormField>
                <PostFormField label={intl.formatMessage({id: "store_post.is_preview_displayed.label"})}>
                    <IsPreviewDisplayedSelect form={form} setForm={setForm}/>
                </PostFormField>
                <PostFormField label={intl.formatMessage({id: "store_post.status.label"})}>
                    <IsPublicSelect form={form} setForm={setForm}/>
                </PostFormField>
                <PostFormQueryField query={tags} label={intl.formatMessage({id: "tags.field_label"})}
                                    errorMessageId={"post_form.load_failed.tags"} className={"sm:col-span-2 lg:col-span-1"}>
                    <PostFormFieldGroup label={intl.formatMessage({id: "tags.field_label"})} className={"sm:col-span-2 lg:col-span-1"}>
                        <TagMultiSelect
                            tags={tags.data}
                            selectedTagIds={form.tag_ids}
                            onChange={(tagIds) => setForm({...form, tag_ids: tagIds})}
                            placeholder={intl.formatMessage({id: "store_post.post_tags.placeholder"})}
                        />
                    </PostFormFieldGroup>
                </PostFormQueryField>
                <div className={"sm:self-end"}>
                    <IsFeaturedCheckbox form={form} setForm={setForm}/>
                </div>
                <PostFormField label={intl.formatMessage({id: "store_post.locale.label"})}>
                    <LocaleSelect form={form} setForm={setForm}/>
                </PostFormField>
                <PostFormField label={intl.formatMessage({id: "store_post.created_at.label"})}>
                    <DateInput form={form} setForm={setForm}/>
                </PostFormField>
            </>}
            editor={<MarkdownEditor
                value={form.post_content}
                onChange={handleMarkdownChange}
                height={EDITOR_HEIGHT}
                onRevert={handleResetButtonClick}
                onSave={handleStoreButtonClick}
                onQuit={() => leaveGuard.navigate('/')}
            />}
            contentLength={markdownContentLen}
            onSave={handleStoreButtonClick}
            canSave={hasRequiredContent}
            isSaving={storePost.isPending}
            onReset={handleResetButtonClick}
            canReset={hasContent}
            saveError={feedback.saveErrorId && intl.formatMessage({id: feedback.saveErrorId})}
        />
        <LeaveConfirmSheet guard={leaveGuard}/>
    </>)
}
