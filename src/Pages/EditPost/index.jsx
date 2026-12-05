import React, {useEffect} from "react";
import {useState} from "react";
import MarkdownEditor from "../../Components/MarkdownEditor";
import {useTags} from "../../APIs/tags";
import {useCategories} from "../../APIs/categories";
import {useUpdatePost, useShowPost} from "../../APIs/posts";
import PostTitleInput from "../../Components/PostTitleInput";
import {useNavigate} from "react-router";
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

export default function EditPost() {
    // Route and navigation
    const [searchParams] = useSearchParams()
    const postId = searchParams.get("post_id")
    const navigate = useNavigate()
    const intl = useIntl()

    // API queries
    const showPost = useShowPost(postId, {enabled: !!postId})
    const updatePost = useUpdatePost()
    const tags = useTags()
    const categories = useCategories()

    // Form management with caching
    const {displayForm, hasUnsavedChanges, setForm, clearForm} = useEditPostForm(
        postId,
        showPost.data
    )


    // Local state
    const [postTitleValid, setPostTitleValid] = useState(true)
    const [markdownContentLen, setMarkdownContentLen] = useState(displayForm.post_content?.length || 0)

    // Event handlers
    const handleResetButtonClick = (event) => {
        event.preventDefault()
        if (!hasUnsavedChanges) return

        clearForm()
    }

    const handleUpdateButtonClick = async (event) => {
        event.preventDefault()
        if (!hasUnsavedChanges || updatePost.isPending) return

        const data = {...displayForm, postId}
        await updatePost.mutateAsync(data, {
            onSuccess: () => handleUpdatePostSuccess(postId, intl, navigate, clearForm),
            onError: (error) => handleUpdatePostError(error, setPostTitleValid),
        })
    }

    const handleMarkdownChange = (value = "") => {
        setForm({...displayForm, post_content: value})
        setMarkdownContentLen(value.length)
    }

    return (
        <PostFormLayout
            heading={intl.formatMessage({id: "edit_post.title"})}
            titleField={<PostTitleInput form={displayForm} setForm={setForm} isValid={postTitleValid}
                                        setIsValid={setPostTitleValid}/>}
            metaFields={<>
                <CategorySelection form={displayForm} setForm={setForm} categories={categories}/>
                <PublishMediumSelection form={displayForm} setForm={setForm}/>
                <IsPreviewDisplayedSelect form={displayForm} setForm={setForm} isEditMode={true}/>
                <IsPublicSelect form={displayForm} setForm={setForm}/>
                <div className={"sm:col-span-2 lg:col-span-1"}>
                    <TagMultiSelect
                        tags={tags.data}
                        selectedTagIds={displayForm.tag_ids}
                        onChange={(tagIds) => setForm({...displayForm, tag_ids: tagIds})}
                        placeholder={intl.formatMessage({id: "store_post.post_tags.placeholder"})}
                    />
                </div>
                <IsFeaturedCheckbox form={displayForm} setForm={setForm}/>
                <LocaleSelect form={displayForm} setForm={setForm}/>
                <DateInput form={displayForm} setForm={setForm}/>
            </>}
            editor={<MarkdownEditor
                value={displayForm.post_content}
                onChange={handleMarkdownChange}
                height={EDITOR_HEIGHT}
                onRevert={handleResetButtonClick}
                onSave={handleUpdateButtonClick}
                onQuit={() => navigate('/')}
            />}
            contentLength={markdownContentLen}
            onSave={handleUpdateButtonClick}
            canSave={hasUnsavedChanges}
            isSaving={updatePost.isPending}
            onReset={handleResetButtonClick}
            canReset={hasUnsavedChanges}
        />
    )
}
