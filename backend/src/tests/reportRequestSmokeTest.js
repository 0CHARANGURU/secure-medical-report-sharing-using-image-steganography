import axios from "axios";
import dotenv from "dotenv";
import assert from "node:assert/strict";

dotenv.config();

// ==========================================
// TEST CONFIGURATION
// ==========================================

const BASE_URL = (
    process.env.TEST_API_URL ||
    "http://localhost:5000/api"
).replace(/\/+$/, "");
// Trusted frontend origin for CSRF protection

const CLIENT_URL = process.env.CLIENT_URL;

if (!CLIENT_URL) {
    throw new Error(
        "Missing CLIENT_URL environment variable"
    );
}

const TRUSTED_ORIGIN = new URL(CLIENT_URL).origin;
const {
    TEST_DOCTOR_A_IDENTIFIER,
    TEST_DOCTOR_A_PASSWORD,
    TEST_DOCTOR_A_ID,

    TEST_DOCTOR_B_IDENTIFIER,
    TEST_DOCTOR_B_PASSWORD,
    TEST_DOCTOR_B_ID,

    TEST_PATIENT_IDENTIFIER,
    TEST_PATIENT_PASSWORD,
    TEST_PATIENT_ID
} = process.env;


// ==========================================
// VALIDATE ENVIRONMENT VARIABLES
// ==========================================

const requiredVariables = {

    TEST_DOCTOR_A_IDENTIFIER,
    TEST_DOCTOR_A_PASSWORD,
    TEST_DOCTOR_A_ID,

    TEST_DOCTOR_B_IDENTIFIER,
    TEST_DOCTOR_B_PASSWORD,
    TEST_DOCTOR_B_ID,

    TEST_PATIENT_IDENTIFIER,
    TEST_PATIENT_PASSWORD,
    TEST_PATIENT_ID

};

for (const [key, value] of Object.entries(
    requiredVariables
)) {

    if (!value) {

        throw new Error(
            `Missing environment variable: ${key}`
        );

    }

}


// ==========================================
// PREVENT PRODUCTION TESTING
// ==========================================

const testURL = new URL(BASE_URL);

if (
    !["localhost", "127.0.0.1"].includes(
        testURL.hostname
    )
) {

    throw new Error(
        "Smoke tests must run on a local test backend"
    );

}

assert.notEqual(
    TEST_DOCTOR_A_ID,
    TEST_DOCTOR_B_ID,
    "Doctor A and Doctor B must be different accounts"
);


// ==========================================
// TEST STATE
// ==========================================

let passed = 0;

let doctorA = null;
let doctorB = null;
let patient = null;

const createdRequestIds = new Set();


// ==========================================
// CONSOLE HELPERS
// ==========================================

const printHeader = (title) => {

    console.log("\n==========================================");

    console.log(title);

    console.log("==========================================\n");

};

const pass = (message) => {

    passed++;

    console.log(
        `[PASS ${passed}] ${message}`
    );

};


// ==========================================
// ASSERT HTTP STATUS
// ==========================================

const expectStatus = (
    response,
    expectedStatus,
    description
) => {

    assert.equal(

        response.status,

        expectedStatus,

        `${description}: Expected ${expectedStatus}, ` +
        `received ${response.status}. ` +
        `${response.data?.message || ""}`

    );

};


// ==========================================
// CREATE API CLIENT
// ==========================================

// ==========================================
// CREATE API CLIENT
// ==========================================

const createClient = (cookie = "") => {

    return axios.create({

        baseURL: BASE_URL,

        timeout: 15000,

        maxRedirects: 0,

        headers: {

            "Content-Type": "application/json",

            "Accept": "application/json",

            // Trusted origin for CSRF protection

            "Origin": TRUSTED_ORIGIN,

            "Referer": `${TRUSTED_ORIGIN}/`,

            // Preserve authenticated session

            ...(cookie
                ? { Cookie: cookie }
                : {})

        },

        validateStatus: () => true

    });

};

// ==========================================
// LOGIN AND CREATE SEPARATE SESSION
// ==========================================

const login = async (
    identifier,
    password,
    expectedId,
    expectedRole
) => {

    const client = createClient();

    const response = await client.post(

        "/auth/login",

        {

            identifier,

            password

        }

    );

    expectStatus(
        response,
        200,
        `Login ${identifier}`
    );

    assert.equal(
        response.data.success,
        true
    );

    const user = response.data.user;

    assert.ok(
        user,
        "Login response does not contain user"
    );

    assert.equal(
        String(user._id),
        expectedId
    );

    assert.equal(
        user.role,
        expectedRole
    );

    assert.equal(
        user.isActive,
        true
    );

    assert.equal(
        user.mustChangePassword,
        false,
        "Complete first login password change first"
    );

    // Extract authentication cookie

    const cookies =
        response.headers["set-cookie"] || [];

    const accessTokenCookie = cookies.find(

        (cookie) =>
            cookie.startsWith("accessToken=")

    );

    assert.ok(
        accessTokenCookie,
        "accessToken cookie not found"
    );

    // Preserve all cookies returned by login

    const cookieHeader = cookies

        .map(
            (cookie) => cookie.split(";")[0]
        )

        .join("; ");

    return {

        user,

        api: createClient(cookieHeader)

    };

};


// ==========================================
// VERIFY AUTHENTICATED USER
// ==========================================

const verifySession = async (
    session,
    expectedId,
    expectedRole
) => {

    const response = await session.api.get(
        "/auth/me"
    );

    expectStatus(
        response,
        200,
        "Verify authenticated session"
    );

    assert.equal(
        response.data.success,
        true
    );

    assert.equal(
        String(response.data.user._id),
        expectedId
    );

    assert.equal(
        response.data.user.role,
        expectedRole
    );

};


// ==========================================
// CREATE TEST REQUEST
// ==========================================

const createTestRequest = async (purpose) => {

    const response = await doctorA.api.post(

        "/requests",

        {

            recipientDoctorId:
                TEST_DOCTOR_B_ID,

            patientId:
                TEST_PATIENT_ID,

            purpose

        }

    );

    // Existing request protection

    if (response.status === 409) {

        throw new Error(

            "An active request already exists. " +
            "Resolve or cancel your existing test request " +
            "before running this smoke test."

        );

    }

    expectStatus(
        response,
        201,
        "Create test report request"
    );

    const request = response.data.data;

    assert.ok(
        request?._id,
        "Created request ID missing"
    );

    // Track only requests created by this test

    createdRequestIds.add(
        String(request._id)
    );

    assert.equal(
        response.data.success,
        true
    );

    assert.equal(
        request.status,
        "PENDING"
    );

    assert.equal(
        request.reportId,
        null
    );

    assert.equal(
        request.isActive,
        true
    );

    return request;

};


// ==========================================
// MAIN SMOKE TEST
// ==========================================

const runSmokeTest = async () => {

    try {

        printHeader(
            "PHASE 8 - REPORT REQUEST SMOKE TEST"
        );


        // ==================================
        // SECTION 1: AUTHENTICATION
        // ==================================

        printHeader(
            "SECTION 1 - AUTHENTICATION"
        );


        // TEST 1: Doctor A login

        doctorA = await login(

            TEST_DOCTOR_A_IDENTIFIER,

            TEST_DOCTOR_A_PASSWORD,

            TEST_DOCTOR_A_ID,

            "doctor"

        );

        pass(
            `Doctor A login - ${doctorA.user.userId}`
        );


        // TEST 2: Doctor B login

        doctorB = await login(

            TEST_DOCTOR_B_IDENTIFIER,

            TEST_DOCTOR_B_PASSWORD,

            TEST_DOCTOR_B_ID,

            "doctor"

        );

        pass(
            `Doctor B login - ${doctorB.user.userId}`
        );


        // TEST 3: Patient login

        patient = await login(

            TEST_PATIENT_IDENTIFIER,

            TEST_PATIENT_PASSWORD,

            TEST_PATIENT_ID,

            "patient"

        );

        pass(
            `Patient login - ${patient.user.userId}`
        );


        // TEST 4: Doctor A session

        await verifySession(

            doctorA,

            TEST_DOCTOR_A_ID,

            "doctor"

        );

        pass(
            "Doctor A session verified"
        );


        // TEST 5: Doctor B session

        await verifySession(

            doctorB,

            TEST_DOCTOR_B_ID,

            "doctor"

        );

        pass(
            "Doctor B session verified"
        );


        // TEST 6: Patient session

        await verifySession(

            patient,

            TEST_PATIENT_ID,

            "patient"

        );

        pass(
            "Patient session verified"
        );


        // ==================================
        // SECTION 2: ACCESS CONTROL
        // ==================================

        printHeader(
            "SECTION 2 - ACCESS CONTROL"
        );


        // TEST 7: Unauthenticated access

        const anonymousClient = createClient();

        const anonymousResponse =
            await anonymousClient.get(
                "/requests/sent"
            );

        expectStatus(

            anonymousResponse,

            401,

            "Unauthenticated access"

        );

        pass(
            "Unauthenticated access blocked"
        );


        // TEST 8: Patient cannot access doctor routes

        const patientAccessResponse =
            await patient.api.get(
                "/requests/sent"
            );

        expectStatus(

            patientAccessResponse,

            403,

            "Patient accessing doctor route"

        );

        pass(
            "Patient accessing doctor routes blocked"
        );


        // TEST 9: Patient cannot create doctor request

        const patientCreateResponse =
            await patient.api.post(

                "/requests",

                {

                    recipientDoctorId:
                        TEST_DOCTOR_B_ID,

                    patientId:
                        TEST_PATIENT_ID,

                    purpose:
                        "Testing unauthorized patient request"

                }

            );

        expectStatus(

            patientCreateResponse,

            403,

            "Patient report request creation"

        );

        pass(
            "Patient report request creation blocked"
        );


        // ==================================
        // SECTION 3: VALIDATION
        // ==================================

        printHeader(
            "SECTION 3 - REQUEST VALIDATION"
        );


        // TEST 10: Empty request body

        const emptyBodyResponse =
            await doctorA.api.post(
                "/requests",
                {}
            );

        expectStatus(

            emptyBodyResponse,

            400,

            "Empty request body"

        );

        pass(
            "Empty request body rejected"
        );


        // TEST 11: Invalid doctor ID

        const invalidDoctorResponse =
            await doctorA.api.post(

                "/requests",

                {

                    recipientDoctorId:
                        "INVALID_ID",

                    patientId:
                        TEST_PATIENT_ID,

                    purpose:
                        "Testing invalid doctor identifier"

                }

            );

        expectStatus(

            invalidDoctorResponse,

            400,

            "Invalid doctor ID"

        );

        pass(
            "Invalid doctor ObjectId rejected"
        );


        // TEST 12: Invalid patient ID

        const invalidPatientResponse =
            await doctorA.api.post(

                "/requests",

                {

                    recipientDoctorId:
                        TEST_DOCTOR_B_ID,

                    patientId:
                        "INVALID_ID",

                    purpose:
                        "Testing invalid patient identifier"

                }

            );

        expectStatus(

            invalidPatientResponse,

            400,

            "Invalid patient ID"

        );

        pass(
            "Invalid patient ObjectId rejected"
        );


        // TEST 13: Short purpose

        const shortPurposeResponse =
            await doctorA.api.post(

                "/requests",

                {

                    recipientDoctorId:
                        TEST_DOCTOR_B_ID,

                    patientId:
                        TEST_PATIENT_ID,

                    purpose: "Test"

                }

            );

        expectStatus(

            shortPurposeResponse,

            400,

            "Short request purpose"

        );

        pass(
            "Short request purpose rejected"
        );


        // TEST 14: Self-request

        const selfRequestResponse =
            await doctorA.api.post(

                "/requests",

                {

                    recipientDoctorId:
                        TEST_DOCTOR_A_ID,

                    patientId:
                        TEST_PATIENT_ID,

                    purpose:
                        "Testing prevention of self requests"

                }

            );

        expectStatus(

            selfRequestResponse,

            400,

            "Doctor requesting own report"

        );

        pass(
            "Doctor self-request blocked"
        );


        // TEST 15: Invalid request ID

        const invalidRequestResponse =
            await doctorA.api.get(
                "/requests/INVALID_ID"
            );

        expectStatus(

            invalidRequestResponse,

            400,

            "Invalid report request ID"

        );

        pass(
            "Invalid report request ID rejected"
        );


        // TEST 16: Invalid status filter

        const invalidStatusResponse =
            await doctorA.api.get(

                "/requests/sent",

                {

                    params: {

                        status: "UNKNOWN_STATUS"

                    }

                }

            );

        expectStatus(

            invalidStatusResponse,

            400,

            "Invalid status filter"

        );

        pass(
            "Invalid request status rejected"
        );


        // TEST 17: Invalid pagination

        const invalidPageResponse =
            await doctorA.api.get(

                "/requests/sent",

                {

                    params: {

                        page: 0,

                        limit: 101

                    }

                }

            );

        expectStatus(

            invalidPageResponse,

            400,

            "Invalid pagination"

        );

        pass(
            "Invalid pagination rejected"
        );


        // ==================================
        // SECTION 4: CREATE REPORT REQUEST
        // ==================================

        printHeader(
            "SECTION 4 - CREATE REPORT REQUEST"
        );


        // TEST 18: Create request

        const request = await createTestRequest(

            "Phase 8 automated smoke test for " +
            "medical report sharing"

        );

        const requestId = String(request._id);

        pass(
            "Report request created successfully"
        );

        console.log(
            "Request ID:", requestId
        );


        // TEST 19: Verify requester

        assert.equal(

            String(request.requesterDoctorId._id),

            TEST_DOCTOR_A_ID

        );

        pass(
            "Requesting doctor verified"
        );


        // TEST 20: Verify recipient

        assert.equal(

            String(request.recipientDoctorId._id),

            TEST_DOCTOR_B_ID

        );

        pass(
            "Receiving doctor verified"
        );


        // TEST 21: Verify patient

        assert.equal(

            String(request.patientId._id),

            TEST_PATIENT_ID

        );

        pass(
            "Requested patient verified"
        );


        // TEST 22: Duplicate request prevention

        const duplicateResponse =
            await doctorA.api.post(

                "/requests",

                {

                    recipientDoctorId:
                        TEST_DOCTOR_B_ID,

                    patientId:
                        TEST_PATIENT_ID,

                    purpose:
                        "Testing duplicate request prevention"

                }

            );

        // Track unexpected successful creation

        if (
            duplicateResponse.status === 201 &&
            duplicateResponse.data?.data?._id
        ) {

            createdRequestIds.add(
                String(duplicateResponse.data.data._id)
            );

        }

        expectStatus(

            duplicateResponse,

            409,

            "Duplicate active request"

        );

        pass(
            "Duplicate active request blocked"
        );


        // ==================================
        // SECTION 5: REQUEST RETRIEVAL
        // ==================================

        printHeader(
            "SECTION 5 - REQUEST RETRIEVAL"
        );


        // TEST 23: Sent requests

        const sentResponse =
            await doctorA.api.get(
                "/requests/sent"
            );

        expectStatus(

            sentResponse,

            200,

            "Get sent requests"

        );

        assert.ok(

            sentResponse.data.data.some(

                (item) =>
                    String(item._id) === requestId

            ),

            "New request missing from sent requests"

        );

        pass(
            "Doctor A sent requests verified"
        );


        // TEST 24: Received requests

        const receivedResponse =
            await doctorB.api.get(
                "/requests/received"
            );

        expectStatus(

            receivedResponse,

            200,

            "Get received requests"

        );

        assert.ok(

            receivedResponse.data.data.some(

                (item) =>
                    String(item._id) === requestId

            ),

            "New request missing from received requests"

        );

        pass(
            "Doctor B received requests verified"
        );


        // TEST 25: Request details - Doctor A

        const requesterDetails =
            await doctorA.api.get(
                `/requests/${requestId}`
            );

        expectStatus(

            requesterDetails,

            200,

            "Doctor A request details"

        );

        assert.equal(

            String(requesterDetails.data.data._id),

            requestId

        );

        pass(
            "Doctor A can view request details"
        );


        // TEST 26: Request details - Doctor B

        const recipientDetails =
            await doctorB.api.get(
                `/requests/${requestId}`
            );

        expectStatus(

            recipientDetails,

            200,

            "Doctor B request details"

        );

        assert.equal(

            String(recipientDetails.data.data._id),

            requestId

        );

        pass(
            "Doctor B can view request details"
        );


        // TEST 27: Status filtering

        const filteredResponse =
            await doctorA.api.get(

                "/requests/sent",

                {

                    params: {

                        status: "PENDING",

                        page: 1,

                        limit: 100

                    }

                }

            );

        expectStatus(

            filteredResponse,

            200,

            "Filter pending requests"

        );

        assert.ok(

            filteredResponse.data.data.every(

                (item) =>
                    item.status === "PENDING"

            )

        );

        assert.ok(

            filteredResponse.data.data.some(

                (item) =>
                    String(item._id) === requestId

            )

        );

        pass(
            "Status filtering verified"
        );


        // TEST 28: Pagination

        const paginationResponse =
            await doctorA.api.get(

                "/requests/sent",

                {

                    params: {

                        page: 1,

                        limit: 1

                    }

                }

            );

        expectStatus(

            paginationResponse,

            200,

            "Request pagination"

        );

        assert.equal(

            paginationResponse.data.pagination.page,

            1

        );

        assert.equal(

            paginationResponse.data.pagination.limit,

            1

        );

        assert.ok(
            paginationResponse.data.data.length <= 1
        );

        pass(
            "Pagination verified"
        );


        // ==================================
        // SECTION 6: REQUEST AUTHORIZATION
        // ==================================

        printHeader(
            "SECTION 6 - REQUEST AUTHORIZATION"
        );


        // TEST 29: Requester cannot select reports

        const requesterReportResponse =
            await doctorA.api.get(
                `/requests/${requestId}/reports`
            );

        expectStatus(

            requesterReportResponse,

            404,

            "Requester selecting recipient reports"

        );

        pass(
            "Requester report selection blocked"
        );


        // TEST 30: Requester cannot reject own request

        const requesterRejectResponse =
            await doctorA.api.patch(

                `/requests/${requestId}/reject`,

                {

                    responseMessage:
                        "Unauthorized rejection test"

                }

            );

        expectStatus(

            requesterRejectResponse,

            404,

            "Requester rejecting own request"

        );

        pass(
            "Requester rejection blocked"
        );


        // TEST 31: Recipient cannot cancel request

        const recipientCancelResponse =
            await doctorB.api.patch(

                `/requests/${requestId}/cancel`,

                {}

            );

        expectStatus(

            recipientCancelResponse,

            404,

            "Recipient cancelling received request"

        );

        pass(
            "Recipient cancellation blocked"
        );


        // ==================================
        // SECTION 7: REPORT SELECTION
        // ==================================

        printHeader(
            "SECTION 7 - MEDICAL REPORT SELECTION"
        );


        // TEST 32: Get eligible reports

        const reportsResponse =
            await doctorB.api.get(
                `/requests/${requestId}/reports`
            );

        expectStatus(

            reportsResponse,

            200,

            "Get eligible reports"

        );

        const reports =
            reportsResponse.data.data;

        assert.ok(
            Array.isArray(reports)
        );

        assert.ok(

            reports.length > 0,

            "Doctor B has no eligible reports for Patient A. " +
            "Upload an active medical report through Phase 7."

        );

        assert.equal(

            reportsResponse.data.count,

            reports.length

        );

        pass(
            "Eligible medical reports retrieved"
        );

        console.log(
            "Eligible report count:",
            reports.length
        );


        // Automatically select the first eligible report

        const selectedReport = reports[0];

        const reportId = String(selectedReport._id);

        assert.match(
            reportId,
            /^[a-fA-F0-9]{24}$/
        );

        console.log(
            "Selected Report ID:",
            reportId
        );


        // TEST 33: Verify safe response fields

        const allowedReportFields = new Set([

            "_id",
            "title",
            "reportType",
            "description",
            "createdAt",
            "updatedAt"

        ]);

        for (const report of reports) {

            for (const key of Object.keys(report)) {

                assert.ok(

                    allowedReportFields.has(key),

                    `Unexpected report response field: ${key}`

                );

            }

        }

        pass(
            "Eligible report response contains only allowed fields"
        );


        // TEST 34: Requester cannot accept own request

        const requesterAcceptResponse =
            await doctorA.api.patch(

                `/requests/${requestId}/accept`,

                {

                    reportId,

                    responseMessage:
                        "Unauthorized acceptance test"

                }

            );

        expectStatus(

            requesterAcceptResponse,

            404,

            "Requester accepting own request"

        );

        pass(
            "Requester acceptance blocked"
        );


        // TEST 35: Accept without report ID

        const missingReportResponse =
            await doctorB.api.patch(

                `/requests/${requestId}/accept`,

                {}

            );

        expectStatus(

            missingReportResponse,

            400,

            "Acceptance without report ID"

        );

        pass(
            "Missing report ID rejected"
        );


        // TEST 36: Nonexistent report ID

        const missingMedicalReportResponse =
            await doctorB.api.patch(

                `/requests/${requestId}/accept`,

                {

                    reportId:
                        "000000000000000000000000",

                    responseMessage:
                        "Testing nonexistent medical report"

                }

            );

        expectStatus(

            missingMedicalReportResponse,

            404,

            "Nonexistent medical report"

        );

        pass(
            "Nonexistent medical report rejected"
        );


        // ==================================
        // SECTION 8: ACCEPTANCE WORKFLOW
        // ==================================

        printHeader(
            "SECTION 8 - ACCEPT REPORT REQUEST"
        );


        // TEST 37: Accept request

        const acceptResponse =
            await doctorB.api.patch(

                `/requests/${requestId}/accept`,

                {

                    reportId,

                    responseMessage:
                        "Accepted by Phase 8 smoke test"

                }

            );

        expectStatus(

            acceptResponse,

            200,

            "Accept report request"

        );

        assert.equal(

            acceptResponse.data.success,

            true

        );

        assert.equal(

            acceptResponse.data.data.status,

            "AWAITING_CONSENT"

        );

        assert.equal(

            String(acceptResponse.data.data.reportId),

            reportId

        );

        assert.equal(

            acceptResponse.data.data.isActive,

            true

        );

        assert.ok(

            acceptResponse.data.data.respondedAt

        );

        pass(
            "Report request accepted successfully"
        );


        // TEST 38: Verify awaiting consent

        const consentResponse =
            await doctorA.api.get(
                `/requests/${requestId}`
            );

        expectStatus(

            consentResponse,

            200,

            "Verify awaiting consent status"

        );

        assert.equal(

            consentResponse.data.data.status,

            "AWAITING_CONSENT"

        );

        assert.notEqual(

            consentResponse.data.data.status,

            "APPROVED"

        );

        pass(
            "Request is awaiting patient consent"
        );


        // TEST 39: Repeated acceptance

        const repeatedAcceptResponse =
            await doctorB.api.patch(

                `/requests/${requestId}/accept`,

                {

                    reportId

                }

            );

        expectStatus(

            repeatedAcceptResponse,

            409,

            "Repeated request acceptance"

        );

        pass(
            "Repeated acceptance blocked"
        );


        // TEST 40: Reject accepted request

        const rejectAcceptedResponse =
            await doctorB.api.patch(

                `/requests/${requestId}/reject`,

                {

                    responseMessage:
                        "Testing invalid status transition"

                }

            );

        expectStatus(

            rejectAcceptedResponse,

            409,

            "Reject accepted request"

        );

        pass(
            "Rejection after acceptance blocked"
        );


        // TEST 41: Report selection after acceptance

        const repeatedReportsResponse =
            await doctorB.api.get(
                `/requests/${requestId}/reports`
            );

        expectStatus(

            repeatedReportsResponse,

            409,

            "Report selection after acceptance"

        );

        pass(
            "Report selection after acceptance blocked"
        );


        // TEST 42: Duplicate while awaiting consent

        const awaitingDuplicateResponse =
            await doctorA.api.post(

                "/requests",

                {

                    recipientDoctorId:
                        TEST_DOCTOR_B_ID,

                    patientId:
                        TEST_PATIENT_ID,

                    purpose:
                        "Testing duplicate awaiting consent request"

                }

            );

        if (
            awaitingDuplicateResponse.status === 201 &&
            awaitingDuplicateResponse.data?.data?._id
        ) {

            createdRequestIds.add(
                String(awaitingDuplicateResponse.data.data._id)
            );

        }

        expectStatus(

            awaitingDuplicateResponse,

            409,

            "Duplicate request awaiting consent"

        );

        pass(
            "Duplicate awaiting consent request blocked"
        );


        // ==================================
        // SECTION 9: CANCELLATION
        // ==================================

        printHeader(
            "SECTION 9 - CANCEL REPORT REQUEST"
        );


        // TEST 43: Cancel accepted request

        const cancelResponse =
            await doctorA.api.patch(

                `/requests/${requestId}/cancel`,

                {}

            );

        expectStatus(

            cancelResponse,

            200,

            "Cancel report request"

        );

        assert.equal(

            cancelResponse.data.data.status,

            "CANCELLED"

        );

        assert.equal(

            cancelResponse.data.data.isActive,

            false

        );

        assert.ok(

            cancelResponse.data.data.cancelledAt

        );

        createdRequestIds.delete(requestId);

        pass(
            "Awaiting consent request cancelled"
        );


        // TEST 44: Repeat cancellation

        const repeatedCancelResponse =
            await doctorA.api.patch(

                `/requests/${requestId}/cancel`,

                {}

            );

        expectStatus(

            repeatedCancelResponse,

            409,

            "Repeated request cancellation"

        );

        pass(
            "Repeated cancellation blocked"
        );


        // TEST 45: Accept cancelled request

        const acceptCancelledResponse =
            await doctorB.api.patch(

                `/requests/${requestId}/accept`,

                {

                    reportId

                }

            );

        expectStatus(

            acceptCancelledResponse,

            409,

            "Accept cancelled request"

        );

        pass(
            "Acceptance of cancelled request blocked"
        );


        // ==================================
        // SECTION 10: REJECTION WORKFLOW
        // ==================================

        printHeader(
            "SECTION 10 - REJECT REPORT REQUEST"
        );


        // TEST 46: Create request after cancellation

        const secondRequest =
            await createTestRequest(

                "Phase 8 automated rejection workflow test"

            );

        const secondRequestId =
            String(secondRequest._id);

        pass(
            "New request created after cancellation"
        );


        // TEST 47: Reject without reason

        const emptyRejectResponse =
            await doctorB.api.patch(

                `/requests/${secondRequestId}/reject`,

                {}

            );

        expectStatus(

            emptyRejectResponse,

            400,

            "Reject request without reason"

        );

        pass(
            "Missing rejection reason blocked"
        );


        // TEST 48: Reject request

        const rejectResponse =
            await doctorB.api.patch(

                `/requests/${secondRequestId}/reject`,

                {

                    responseMessage:
                        "Rejected by Phase 8 smoke test"

                }

            );

        expectStatus(

            rejectResponse,

            200,

            "Reject report request"

        );

        assert.equal(

            rejectResponse.data.data.status,

            "REJECTED"

        );

        assert.equal(

            rejectResponse.data.data.isActive,

            false

        );

        assert.ok(

            rejectResponse.data.data.respondedAt

        );

        createdRequestIds.delete(secondRequestId);

        pass(
            "Report request rejected successfully"
        );


        // TEST 49: Repeated rejection

        const repeatedRejectResponse =
            await doctorB.api.patch(

                `/requests/${secondRequestId}/reject`,

                {

                    responseMessage:
                        "Repeated rejection test"

                }

            );

        expectStatus(

            repeatedRejectResponse,

            409,

            "Repeated rejection"

        );

        pass(
            "Repeated rejection blocked"
        );


        // TEST 50: Cancel rejected request

        const cancelRejectedResponse =
            await doctorA.api.patch(

                `/requests/${secondRequestId}/cancel`,

                {}

            );

        expectStatus(

            cancelRejectedResponse,

            409,

            "Cancel rejected request"

        );

        pass(
            "Cancellation of rejected request blocked"
        );


        // ==================================
        // SECTION 11: PENDING CANCELLATION
        // ==================================

        printHeader(
            "SECTION 11 - PENDING REQUEST CANCELLATION"
        );


        // TEST 51: Create request after rejection

        const thirdRequest =
            await createTestRequest(

                "Phase 8 pending cancellation workflow test"

            );

        const thirdRequestId =
            String(thirdRequest._id);

        pass(
            "New request created after rejection"
        );


        // TEST 52: Cancel pending request

        const pendingCancelResponse =
            await doctorA.api.patch(

                `/requests/${thirdRequestId}/cancel`,

                {}

            );

        expectStatus(

            pendingCancelResponse,

            200,

            "Cancel pending request"

        );

        assert.equal(

            pendingCancelResponse.data.data.status,

            "CANCELLED"

        );

        assert.equal(

            pendingCancelResponse.data.data.isActive,

            false

        );

        createdRequestIds.delete(thirdRequestId);

        pass(
            "Pending request cancelled successfully"
        );


        // ==================================
        // FINAL TEST SUMMARY
        // ==================================

        printHeader(
            "FINAL SMOKE TEST SUMMARY"
        );

        console.log(
            `Total Tests Passed : ${passed}`
        );

        console.log(
            "Total Tests Failed : 0"
        );

        console.log(
            "Result             : SUCCESS"
        );

        console.log(
            "\nAll Phase 8 report request smoke tests passed."
        );

        console.log(
            "Complete the remaining security checks before Part C."
        );


    } catch (error) {

        printHeader(
            "SMOKE TEST FAILED"
        );

        console.error(

            "Error:",

            error.message

        );

        console.error(
            `Tests passed before failure: ${passed}`
        );

        process.exitCode = 1;

    } finally {

        // ==================================
        // CLEANUP UNFINISHED TEST REQUESTS
        // ==================================

        if (
            doctorA &&
            createdRequestIds.size > 0
        ) {

            printHeader(
                "CLEANUP UNFINISHED TEST REQUESTS"
            );

            for (const requestId of createdRequestIds) {

                try {

                    const cleanupResponse =
                        await doctorA.api.patch(

                            `/requests/${requestId}/cancel`,

                            {}

                        );

                    if (cleanupResponse.status === 200) {

                        console.log(

                            "[CLEANUP] Request cancelled:",

                            requestId

                        );

                    } else {

                        console.error(

                            "[CLEANUP FAILED]",

                            requestId,

                            cleanupResponse.data?.message

                        );

                        process.exitCode = 1;

                    }

                } catch (cleanupError) {

                    console.error(

                        "[CLEANUP ERROR]",

                        cleanupError.message

                    );

                    process.exitCode = 1;

                }

            }

        }

        console.log(
            "\nSmoke test execution finished.\n"
        );

    }

};


// ==========================================
// START SMOKE TEST
// ==========================================

runSmokeTest();