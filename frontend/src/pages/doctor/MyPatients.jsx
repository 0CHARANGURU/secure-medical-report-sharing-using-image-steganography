import RelationshipList from "../../components/common/RelationshipList.jsx";

import RelationshipRequestCard from "../../components/patient/RelationshipRequestCard.jsx";

import {
    fetchMyPatients
} from "../../redux/slices/relationshipSlice.js";

const MyPatients = () => {
    return (
        <RelationshipList

            title="My Patients"

            description="View patients who have approved a relationship with you."

            stateKey="myPatients"

            fetchAction={fetchMyPatients}

            emptyMessage="You do not have any associated patients yet."

            renderItem={(relationship) => (
                <RelationshipRequestCard
                    relationship={relationship}
                    personType="patient"
                />
            )}

        />
    );
};

export default MyPatients;