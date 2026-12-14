import { Badge } from "react-bootstrap";

import {

    REPORT_REQUEST_STATUS_LABELS,

    REPORT_REQUEST_STATUS_COLORS

} from "../../constants/reportRequestConstants.js";

const RequestStatusBadge = ({ status }) => {

    return (

        <Badge

            bg={
                REPORT_REQUEST_STATUS_COLORS[status] ||
                "secondary"
            }

            text={
                status === "PENDING" ||
                status === "AWAITING_CONSENT"
                    ? "dark"
                    : undefined
            }

            className="px-3 py-2"

        >

            {
                REPORT_REQUEST_STATUS_LABELS[status] ||
                status ||
                "Unknown"
            }

        </Badge>

    );

};

export default RequestStatusBadge;