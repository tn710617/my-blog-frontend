import {useCallback, useRef, useState} from "react";
import {useIntl} from "react-intl";
import toast from "react-hot-toast";

const TITLE_TAKEN = "The post title has already been taken."
const TITLE_REQUIRED = "The post title field is required."

export function classifySaveError(error) {
    const message = error?.response?.data?.message
    if (message === TITLE_TAKEN) return "title_taken"
    if (message === TITLE_REQUIRED) return "title_required"
    if (!error?.response) return "network"
    const status = error.response.status
    if (status === 401 || status === 419) return "auth"
    return "server"
}

const TITLE_ERROR_MESSAGE_IDS = {
    title_taken: "post_form.title_error.taken",
    title_required: "post_form.title_error.required",
}

const SAVE_ERROR_MESSAGE_IDS = {
    network: "post_form.save_failed.network",
    auth: "post_form.save_failed.auth",
    server: "post_form.save_failed.server",
}

export default function usePostSaveFeedback() {
    const intl = useIntl()
    const titleRef = useRef(null)
    const [titleError, setTitleError] = useState(null)
    const [saveError, setSaveError] = useState(null)

    const beginSave = useCallback(() => setSaveError(null), [])

    const handleSaveError = useCallback((error) => {
        const kind = classifySaveError(error)
        if (TITLE_ERROR_MESSAGE_IDS[kind]) {
            setTitleError(kind)
            titleRef.current?.focus()
            return kind
        }
        setSaveError(kind)
        if (kind === "auth") toast.error(intl.formatMessage({id: SAVE_ERROR_MESSAGE_IDS.auth}), {duration: 10000})
        return kind
    }, [intl])

    const clearTitleError = useCallback(() => setTitleError(null), [])

    return {
        titleRef,
        titleErrorId: titleError ? TITLE_ERROR_MESSAGE_IDS[titleError] : null,
        clearTitleError,
        saveErrorId: saveError ? SAVE_ERROR_MESSAGE_IDS[saveError] : null,
        beginSave,
        handleSaveError,
    }
}
