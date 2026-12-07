import RelationshipList from "../../components/common/RelationshipList.jsx";

import RelationshipRequestCard from "../../components/patient/RelationshipRequestCard.jsx";

import {
    fetchSentRequests
} from "../../redux/slices/relationshipSlice.js";

const SentRequests = () => {
    return (
        <RelationshipList

            title="Sent Requests"

            description="Track all relationship requests sent to patients."

            stateKey="sentRequests"

            fetchAction={fetchSentRequests}

            showFilter={true}

            emptyMessage="No sent relationship requests found."

            renderItem={(relationship) => (
                <RelationshipRequestCard
                    relationship={relationship}
                    personType="patient"
                />
            )}

        />
    );
};

export default SentRequests;