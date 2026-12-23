// ==========================================
// EXTRACT ERROR MESSAGE
// ==========================================

export const getRequestError = (
    error,
    fallback = "Request failed"
) => {

    if (typeof error === "string") {
        return error;
    }

    return (
        error?.response?.data?.message ||
        error?.message ||
        fallback
    );

};

// ==========================================
// EXTRACT MONGODB OBJECT ID
// ==========================================

export const getEntityId = (entity) => {

    if (!entity) {
        return "";
    }

    if (typeof entity === "string") {
        return entity;
    }

    return String(entity._id || entity.id || "");

};

export const isObjectId = (value) => {

    return /^[a-fA-F0-9]{24}$/.test(
        String(value || "")
    );

};

// ==========================================
// EXTRACT RESPONSE ARRAY
// ==========================================

export const extractArray = (response) => {

    const payload = response?.data ?? response;

    if (Array.isArray(payload)) {
        return payload;
    }

    const candidates = [

        payload?.relationships,

        payload?.patients,

        payload?.doctors,

        payload?.items,

        payload?.data

    ];

    return candidates.find(Array.isArray) || [];

};

// ==========================================
// NORMALIZE APPROVED PATIENTS
// ==========================================

export const normalizeApprovedPatients = (
    response
) => {

    const rows = extractArray(response);

    const patients = new Map();

    for (const row of rows) {

        // Exclude non-approved relationships

        if (
            row.status &&
            row.status !== "approved"
        ) {
            continue;
        }

        const patient =
            row.patient ||
            row.patientId ||
            row;

        const id = getEntityId(patient);

        if (!isObjectId(id)) {
            continue;
        }

        patients.set(id, {

            _id: id,

            userId: patient?.userId || "",

            name: patient?.name || "Patient"

        });

    }

    return Array.from(patients.values());

};

// ==========================================
// NORMALIZE DOCTOR DIRECTORY
// ==========================================

export const normalizeDoctors = (
    response,
    currentDoctorId
) => {

    const rows = extractArray(response);

    const doctors = new Map();

    for (const row of rows) {

        const doctor = row.doctor || row;

        const id = getEntityId(doctor);

        if (
            !isObjectId(id) ||
            id === String(currentDoctorId)
        ) {
            continue;
        }

        if (doctor.isActive === false) {
            continue;
        }

        doctors.set(id, {

            _id: id,

            doctorId: doctor.doctorId || "",

            name: doctor.name || "Doctor"

        });

    }

    return Array.from(doctors.values());

};

// ==========================================
// FORMAT DATE AND TIME
// ==========================================

export const formatRequestDate = (value) => {

    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleString("en-IN");

};

// ==========================================
// CHECK AVAILABLE REQUEST ACTIONS
// ==========================================

export const canCancelRequest = (
    request,
    currentDoctorId
) => {

    return (

        request?.isActive === true &&

        getEntityId(request.requesterDoctorId) ===
            String(currentDoctorId) &&

        ["PENDING", "AWAITING_CONSENT"].includes(
            request.status
        )

    );

};

export const canRespondToRequest = (
    request,
    currentDoctorId
) => {

    return (

        request?.isActive === true &&

        request.status === "PENDING" &&

        getEntityId(request.recipientDoctorId) ===
            String(currentDoctorId)

    );

};