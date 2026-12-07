import {
    useDispatch,
    useSelector
} from "react-redux";

import { toast } from "react-toastify";

import RelationshipList from "../../components/common/RelationshipList.jsx";

import RelationshipRequestCard from "../../components/patient/RelationshipRequestCard.jsx";

import {
    fetchMyDoctors,
    revokeRelationship
} from "../../redux/slices/relationshipSlice.js";

const MyDoctors = () => {
    const dispatch = useDispatch();

    const { actionLoading } = useSelector(
        (state) => state.relationships
    );

    const handleRevoke = async (
        relationship,
        refresh
    ) => {
        if (actionLoading) {
            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to revoke this doctor-patient relationship?"
        );

        if (!confirmed) {
            return;
        }

        try {
            const response = await dispatch(
                revokeRelationship({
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
                    : "Unable to revoke relationship"
            );

        } finally {
            refresh();
        }
    };

    return (
        <RelationshipList

            title="My Doctors"

            description="View and manage your approved doctor relationships."

            stateKey="myDoctors"

            fetchAction={fetchMyDoctors}

            emptyMessage="You do not have any approved doctor relationships yet."

            renderItem={(relationship, refresh) => (
                <RelationshipRequestCard

                    relationship={relationship}

                    personType="doctor"

                    loading={actionLoading}

                    onRevoke={(item) =>
                        handleRevoke(
                            item,
                            refresh
                        )
                    }

                />
            )}

        />
    );
};

export default MyDoctors;