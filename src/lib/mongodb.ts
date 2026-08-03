import mongoose from "mongoose";

export const connectToDatabase = async () => {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    throw new Error("Please add your Mongodb URI to .env");
  }

  try {
    const { connection } = await mongoose.connect(uri);

    if (connection.readyState === 1) {
      return true;
    }

    throw new Error("MongoDB connection is not ready");
  } catch (error) {
    console.error("Error connecting to database:", error);
    throw error;
  }
};
