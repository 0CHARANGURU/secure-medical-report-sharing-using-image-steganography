
import {
  getMyPatients,
} from "../services/relationshipService.js";

const isObjectId = (value) =>
  typeof value === "string" &&
  /^[a-f0-9]{24}$/i.test(value);

// ==========================================
// LOAD APPROVED PATIENTS
// ==========================================

export const loadApprovedReportPatients =
  async () => {
    const response = await getMyPatients();

    // Support common existing response wrappers.

    const result = response?.data ?? response;

    const payload = result?.data ?? result;

    const records = Array.isArray(payload)
      ? payload
      : payload?.patients ??
        payload?.relationships ??
        payload?.items;

    if (!Array.isArray(records)) {
      throw new Error(
        "Unexpected approved patient list response"
      );
    }

    const patients = records
      .filter((record) => {
        const status =
          record.status ??
          record.relationship?.status;

        // getMyPatients must be the existing
        // approved-patients operation.
        // If a status is present, verify it.

        return (
          status === undefined ||
          status === "approved"
        );
      })
      .map((record) => {
        const reference =
          record.patient ?? record;

        const user =
          reference.user ?? reference;

        const mongoId =
          typeof user === "string"
            ? user
            : user._id;

        if (!isObjectId(mongoId)) {
          return null;
        }

        return {
          id: mongoId,

          name:
            user.name ||
            reference.name ||
            record.name ||
            "Patient",

          patientCode:
            user.patientId ||
            reference.patientId ||
            user.userId ||
            "",
        };
      })
      .filter(Boolean);

    // Remove duplicate patient entries.

    return Array.from(
      new Map(
        patients.map((patient) => [
          patient.id,
          patient,
        ])
      ).values()
    );
  };
