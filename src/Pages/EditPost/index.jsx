import React from "react";
import {useId} from "react";
import MarkdownEditor from "../../Components/MarkdownEditor";
import {useTags} from "../../APIs/tags";
import {useCategories} from "../../APIs/categories";
import {useUpdatePost, useShowPost} from "../../APIs/posts";
import PostTitleInput from "../../Components/PostTitleInput";
import {handleUpdatePostError, handleUpdatePostSuccess} from "./handlers";
import DateInput from "../../Components/DateInput";
import IsPublicSelect from "../../Components/IsPublicSelect";
import IsFeaturedCheckbox from "../../Components/IsFeaturedCheckbox";
import {useIntl} from "react-intl";
import LocaleSelect from "../../Components/LocaleSelect";
import CategorySelection from "../../Components/CategorySelection";
import {useSearchParams} from "react-router";
import PublishMediumSelection from "../../Components/PublishMediumSelection";
import IsPreviewDisplayedSelect from "../../Components/IsPreviewDisplayedSelect";
import {useEditPostForm} from "../../hooks/useEditPostForm";
import TagMultiSelect from "../../Components/TagMultiSelect";
import PostFormLayout, {EDITOR_HEIGHT} from "../../Components/PostFormLayout";
import PostFormField, {PostFormFieldGroup} from "../../Components/PostFormField";
import PostFormQueryField, {FieldLoadError, FieldPlaceholder} from "../../Components/PostFormQueryField";
import LeaveConfirmSheet from "../../Components/LeaveConfirmSheet";
import usePostSaveFeedback from "../../hooks/usePostSaveFeedback";
import useLeaveGuard from "../../hooks/useLeaveGuard";

const ignoreFormChange = () => {}

function postLoadState(showPost) {
    if (showPost.data !== undefined) return 'ready'
    if (showPost.isError && !showPost.isFetching) return 'error'
    return 'loading'
}

export default function EditPost() {
    // Route and navigation
    const [searchParams] = useSearchParams()
    const postId = searchParams.get("post_id")
    const intl = useIntl()

    // API queries
    const showPost = useShowPost(postId, {enabled: !!postId})
    const updatePost = useUpdatePost()
    const tags = useTags()
    const categories = useCategories()

    // Form management with caching
    const {displayForm, hasUnsavedChanges, setForm: setLoadedForm, clearForm} = useEditPostForm(
        postId,
        showPost.data
    )
    const loadState = postId ? postLoadState(showPost) : 'ready'
    const isReady = loadState === 'ready'
    const setForm = isReady ? setLoadedForm : ignoreFormChange


    const feedback = usePostSaveFeedback()
    const titleErrorElementId = useId()
    const leaveGuard = useLeaveGuard(hasUnsavedChanges)
    // 從表單內容算,不另存:文章讀回來之前表單是空的,另存的話字數會一直停在 0
    const markdownContentLen = displayForm.post_content?.length || 0

    // Event handlers
    const handleResetButtonClick = (event) => {
        event.preventDefault()
        if (!hasUnsavedChanges || !isReady) return

        clearForm()
    }

    const handleUpdateButtonClick = (event) => {
        event.preventDefault()
        if (!hasUnsavedChanges || !isReady || updatePost.isPending) return

        const data = {...displayForm, postId}
        feedback.beginSave()
        updatePost.mutate(data, {
            onSuccess: () => handleUpdatePostSuccess(postId, intl, leaveGuard.leaveTo, clearForm),
            onError: (error) => {
                handleUpdatePostError(error)
                feedback.handleSaveError(error)
            },
        })
    }

    const handleMarkdownChange = (value = "") => {
        setForm({...displayForm, post_content: value})
    }

    const titleLabel = intl.formatMessage({id: "store_post.post_title.label"})
    const contentLabel = intl.formatMessage({id: "edit_post.content_label"})
    const titleField = isReady
        ? <PostFormField label={titleLabel}
                         testId="post-title-field" errorId={titleErrorElementId}
                         error={feedback.titleErrorId && intl.formatMessage({id: feedback.titleErrorId})}>
            <PostTitleInput form={displayForm} setForm={setForm} isValid={!feedback.titleErrorId}
                            setIsValid={feedback.clearTitleError} inputRef={feedback.titleRef}
                            errorId={titleErrorElementId}/>
        </PostFormField>
        : <PostFormFieldGroup label={titleLabel} testId="post-title-field">
            {loadState === 'error'
                ? <FieldLoadError role="alert" errorMessageId={"edit_post.load_failed"} onRetry={() => showPost.refetch()}/>
                : <FieldPlaceholder label={titleLabel}/>}
        </PostFormFieldGroup>
    const editor = isReady
        ? <MarkdownEditor
            value={displayForm.post_content}
            onChange={handleMarkdownChange}
            height={EDITOR_HEIGHT}
            onRevert={handleResetButtonClick}
            onSave={handleUpdateButtonClick}
            onQuit={() => leaveGuard.navigate('/')}
        />
        : <div data-testid="post-form-editor" style={{height: EDITOR_HEIGHT}}>
            <PostFormFieldGroup label={contentLabel} className="h-full p-3">
                {loadState === 'error'
                    ? <div aria-hidden="true" className="min-h-0 flex-1 rounded-md bg-gray-100"/>
                    : <FieldPlaceholder label={contentLabel} className="flex min-h-0 flex-1 flex-col"
                                        style={{flex: 1, height: "auto"}}/>}
            </PostFormFieldGroup>
        </div>

    return (<>
        <PostFormLayout
            heading={intl.formatMessage({id: "edit_post.title"})}
            titleField={titleField}
            metaFields={<fieldset disabled={!isReady} className="contents">
                <PostFormQueryField query={categories} label={intl.formatMessage({id: "store_post.category.label"})}
                                    errorMessageId={"post_form.load_failed.categories"}>
                    <PostFormField label={intl.formatMessage({id: "store_post.category.label"})}>
                        <CategorySelection form={displayForm} setForm={setForm} categories={categories}/>
                    </PostFormField>
                </PostFormQueryField>
                <PostFormField label={intl.formatMessage({id: "store_post.should_publish_medium.label"})}>
                    <PublishMediumSelection form={displayForm} setForm={setForm}/>
                </PostFormField>
                <PostFormField label={intl.formatMessage({id: "store_post.is_preview_displayed.label"})}>
                    <IsPreviewDisplayedSelect form={displayForm} setForm={setForm} isEditMode={true}/>
                </PostFormField>
                <PostFormField label={intl.formatMessage({id: "store_post.status.label"})}>
                    <IsPublicSelect form={displayForm} setForm={setForm}/>
                </PostFormField>
                <PostFormQueryField query={tags} label={intl.formatMessage({id: "tags.field_label"})}
                                    errorMessageId={"post_form.load_failed.tags"} className={"sm:col-span-2 lg:col-span-1"}>
                    <PostFormFieldGroup label={intl.formatMessage({id: "tags.field_label"})} className={"sm:col-span-2 lg:col-span-1"}>
                        <TagMultiSelect
                            tags={tags.data}
                            selectedTagIds={displayForm.tag_ids}
                            onChange={(tagIds) => setForm({...displayForm, tag_ids: tagIds})}
                            placeholder={intl.formatMessage({id: "store_post.post_tags.placeholder"})}
                        />
                    </PostFormFieldGroup>
                </PostFormQueryField>
                <div className={"sm:self-end"}>
                    <IsFeaturedCheckbox form={displayForm} setForm={setForm}/>
                </div>
                <PostFormField label={intl.formatMessage({id: "store_post.locale.label"})}>
                    <LocaleSelect form={displayForm} setForm={setForm}/>
                </PostFormField>
                <PostFormField label={intl.formatMessage({id: "store_post.created_at.label"})}>
                    <DateInput form={displayForm} setForm={setForm}/>
                </PostFormField>
            </fieldset>}
            editor={editor}
            contentLength={markdownContentLen}
            onSave={handleUpdateButtonClick}
            canSave={hasUnsavedChanges && isReady}
            isSaving={updatePost.isPending}
            onReset={handleResetButtonClick}
            canReset={hasUnsavedChanges && isReady}
            saveError={feedback.saveErrorId && intl.formatMessage({id: feedback.saveErrorId})}
        />
        <LeaveConfirmSheet guard={leaveGuard}/>
    </>)
}
