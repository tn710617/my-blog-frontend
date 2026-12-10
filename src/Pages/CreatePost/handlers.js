import toast from "react-hot-toast";
import {classifySaveError} from "../../hooks/usePostSaveFeedback";

export function handleStorePostError(error, setPostTitleValid = () => {}) {
    const kind = classifySaveError(error)
    if (kind === 'title_taken') {
        setPostTitleValid(false)
        toast.error('文章標題已經被使用')
    }

    if (kind === 'title_required') {
        setPostTitleValid(false)
        toast.error('文章標題不能為空')
    }
    return kind
}
