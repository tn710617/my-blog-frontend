import React from "react";
import {useIntl} from "react-intl";
import {useDeletePost} from "../../APIs/posts";
import {MdDelete} from "react-icons/md";
import toast from "react-hot-toast";
import {useSheetNavigate} from "../../hooks/useBackToClose";
import DeleteConfirmationSheet from "./DeleteConfirmationSheet";
import {POST_ACTION_CLASS} from "./postActionClass";


export default function DeleteButton({postId}) {
    const intl = useIntl()
    const deletePost = useDeletePost()
    // 刪除是在確認面板裡按的:回首頁時取代面板那一筆紀錄,上一頁不會回到已刪掉的文章加面板
    const navigate = useSheetNavigate()
    const [showDeleteConfirmation, setShowDeleteConfirmation] = React.useState(false)
    const handleDeletePostSuccess = () => {
        toast.success(intl.formatMessage({id: "toast.delete_post.post_deleted"}))
        navigate('/')
    }

    const handleDeleteButtonClick = async () => {
        setShowDeleteConfirmation(true)
    }

    const handleDeleteConfirmButtonClick = async () => {
        await deletePost.mutateAsync(postId, {
            onSuccess: handleDeletePostSuccess
        })
    }
    return (
        <>
            <button type="button"
                    className={POST_ACTION_CLASS + " text-gray-400 hover:text-gray-600"}
                    onClick={handleDeleteButtonClick}
            >
                <MdDelete className={"text-xl"}/>
                {intl.formatMessage({id: "show_post.delete_button"})}
            </button>
            <DeleteConfirmationSheet open={showDeleteConfirmation}
                                     handleGoBackButtonClick={handleDeleteConfirmButtonClick}
                                     onHide={() => setShowDeleteConfirmation(false)}
                                     isLoading={deletePost.isPending}
            />
        </>
    )
}
