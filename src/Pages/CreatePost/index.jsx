import React from "react";
import {useState} from "react";
import MarkdownEditor from "../../Components/MarkdownEditor";
import {useTags} from "../../APIs/tags";
import {useCategories} from "../../APIs/categories";
import {useStorePost} from "../../APIs/posts";
import PostTitleInput from "../../Components/PostTitleInput";
import {useNavigate} from "react-router";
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

export default function CreatePost() {
    // Navigation and internationalization
    const navigate = useNavigate()
    const intl = useIntl()

    // API queries
    const tags = useTags()
    const categories = useCategories()
    const storePost = useStorePost()

    // Form management with our custom hook
    const { form, setForm, clearForm, markdownContentLen, handleMarkdownChange, hasContent, hasRequiredContent } = useCreatePostForm()


    // Local UI state
    const [postTitleValid, setPostTitleValid] = useState(true)

    // Event handlers
    const handleResetButtonClick = (event) => {
        event.preventDefault()
        if (!hasContent) return
        clearForm()
    }

    const handleStoreButtonSuccess = () => {
        toast.success(intl.formatMessage({id: 'toast.store_post.post_created'}))
        clearForm()
        navigate('/')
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

        storePost.mutate(finalForm, {
            onError: (error) => handleStorePostError(error, setPostTitleValid),
            onSuccess: handleStoreButtonSuccess
        })
    }

    return (
        <PostFormLayout
            heading={intl.formatMessage({id: "store_post.title"})}
            titleField={<PostTitleInput form={form} setForm={setForm} isValid={postTitleValid}
                                        setIsValid={setPostTitleValid}/>}
            metaFields={<>
                <CategorySelection form={form} setForm={setForm} categories={categories}/>
                <PublishMediumSelection form={form} setForm={setForm}/>
                <IsPreviewDisplayedSelect form={form} setForm={setForm}/>
                <IsPublicSelect form={form} setForm={setForm}/>
                <div className={"sm:col-span-2 lg:col-span-1"}>
                    <TagMultiSelect
                        tags={tags.data}
                        selectedTagIds={form.tag_ids}
                        onChange={(tagIds) => setForm({...form, tag_ids: tagIds})}
                        placeholder={intl.formatMessage({id: "store_post.post_tags.placeholder"})}
                    />
                </div>
                <IsFeaturedCheckbox form={form} setForm={setForm}/>
                <LocaleSelect form={form} setForm={setForm}/>
                <DateInput form={form} setForm={setForm}/>
            </>}
            editor={<MarkdownEditor
                value={form.post_content}
                onChange={handleMarkdownChange}
                height={EDITOR_HEIGHT}
                onRevert={handleResetButtonClick}
                onSave={handleStoreButtonClick}
                onQuit={() => navigate('/')}
            />}
            contentLength={markdownContentLen}
            onSave={handleStoreButtonClick}
            canSave={hasRequiredContent}
            isSaving={storePost.isPending}
            onReset={handleResetButtonClick}
            canReset={hasContent}
        />
    )
}
