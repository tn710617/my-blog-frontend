import React from "react";
import {useIntl} from "react-intl";
import ConfirmSheet from "./ConfirmSheet";

export default function LeaveConfirmSheet({guard}) {
    const intl = useIntl()
    return (
        <ConfirmSheet
            open={guard.isAsking}
            onClose={guard.stay}
            title={intl.formatMessage({id: "post_form.leave.title"})}
            body={intl.formatMessage({id: "post_form.leave.body"})}
            confirmText={intl.formatMessage({id: "post_form.leave.confirm"})}
            cancelText={intl.formatMessage({id: "post_form.leave.stay"})}
            onConfirm={guard.confirmLeave}
        />
    )
}
