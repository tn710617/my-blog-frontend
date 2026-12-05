import React from "react";
import {AiFillEdit} from "react-icons/ai";
import {useIntl} from "react-intl";
import {Link} from "react-router";
import {POST_ACTION_CLASS} from "./postActionClass";

export default function EditButton({postId}) {
    const intl = useIntl()
    return (
        <Link to={`/edit-post?post_id=${postId}`}
              className={POST_ACTION_CLASS + " text-gray-400 hover:text-gray-600"}>
            <AiFillEdit className={"text-xl"}/>
            {intl.formatMessage({id: "show_post.edit_button"})}
        </Link>
    )
}