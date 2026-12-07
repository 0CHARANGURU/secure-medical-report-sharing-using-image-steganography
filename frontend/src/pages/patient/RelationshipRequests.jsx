import {
    useDispatch,
    useSelector
} from "react-redux";

import { toast } from "react-toastify";

import RelationshipList from "../../components/common/RelationshipList.jsx";

import RelationshipRequestCard from "../../components/patient/RelationshipRequestCard.jsx";

import {
    fetchReceivedRequests,
    approveRelationship,
    rejectRelationship
} from "../../redux/slices/relationshipSlice.js";

const RelationshipRequests = () => {
    const dispatch = useDispatch();

    const { actionLoading } = useSelector(
        (state) => state.relationships
    );

    const handleAction = async (
        relationship,
        action,
        refresh
    ) => {
        if (actionLoading) {
            return;
        }

        const isApproval = action === "approve";

        const confirmed = window.confirm(
            isApproval
                ? "Do you want to approve this doctor-patient relationship?"
                : "Do you want to reject this relationship request?"
        );

        if (!confirmed) {
            return;
        }

        try {
            const thunk = isApproval
                ? approveRelationship
                : rejectRelationship;

            const response = await dispatch(
                thunk({
                    id: relationship._id,

                    requestVersion:
                        relationship.requestVersion
                })
            ).unwrap();

            toast.success(response.message);

        } catch (error) {
            toast.error(
                typeof error === "string"
                    ? error
                    : "Unable to update relationship"
            );

        } finally {
            refresh();
        }
    };

    return (
        <RelationshipList

            title="Relationship Requests"

            description="Review and manage requests received from doctors."

            stateKey="receivedRequests"

            fetchAction={fetchReceivedRequests}

            showFilter={true}

            initialStatus="pending"

            emptyMessage="No relationship requests found for the selected status."

            renderItem={(relationship, refresh) => (
                <RelationshipRequestCard

                    relationship={relationship}

                    personType="doctor"

                    loading={actionLoading}

                    onApprove={(item) =>
                        handleAction(
                            item,
                            "approve",
                            refresh
                        )
                    }

                    onReject={(item) =>
                        handleAction(
                            item,
                            "reject",
                            refresh
                        )
                    }

                />
            )}

        />
    );
};

export default RelationshipRequests;