import mongoose from "mongoose";
import { env } from "./env.js";

const connectDB = async () => {
    try {
        const connection = await mongoose.connect(
            env.MONGO_URI
        );

        console.log(
            `MongoDB Connected: ${connection.connection.host}`
        );

        return connection;

    } catch (error) {
        console.error(
            `MongoDB Connection Error: ${error.message}`
        );

        throw error;
    }
};

export default connectDB;