import toast from "react-hot-toast";
import {handleStorePostError} from "../CreatePost/handlers";

export const handleUpdatePostError = handleStorePostError

export function handleUpdatePostSuccess(postId, intl, navigate, clearFormFn) {
    toast.success(intl.formatMessage({id: 'edit_post.toast_edit_successfully'}))
    
    // Clear form first to reset cache state
    clearFormFn(postId)

    // Navigate to single post to show the updated post
    navigate(`/single-post?post_id=${postId}`)
}
