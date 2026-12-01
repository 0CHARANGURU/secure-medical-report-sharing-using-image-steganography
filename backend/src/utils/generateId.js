import Counter from "../models/Counter.js";

const prefixes = {
    admin: "ADM",
    doctor: "DOC",
    patient: "PAT",
    report: "REP",
    request: "REQ"
};

export const generateId = async (type) => {

    const prefix = prefixes[type];

    if (!prefix) {
        throw new Error("Invalid ID type");
    }

    const counter = await Counter.findOneAndUpdate(
        { _id: type },

        {
            $inc: {
                sequence: 1
            }
        },

        {
            new: true,
            upsert: true
        }
    );

    const number = String(
        counter.sequence
    ).padStart(4, "0");

    return `${prefix}${number}`;
};