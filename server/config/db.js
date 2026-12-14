import mongoose from "mongoose";
import Product from "../models/Product.js";

const removeLegacyProductBrandIndex = async () => {
  const database = mongoose.connection.db;
  const collections = await database
    .listCollections({ name: Product.collection.name }, { nameOnly: true })
    .toArray();

  if (collections.length === 0) {
    return;
  }

  const indexes = await Product.collection.indexes();
  const legacyBrandIndex = indexes.find(
    (index) =>
      index.name === "brand_1" &&
      index.unique === true &&
      Object.keys(index.key).length === 1 &&
      index.key.brand === 1,
  );

  if (legacyBrandIndex) {
    await Product.collection.dropIndex(legacyBrandIndex.name);
    console.log("Removed obsolete unique product brand index");
  }
};

const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing");
    }

    await mongoose.connect(process.env.MONGO_URI);
    await removeLegacyProductBrandIndex();

    console.log("MongoDB Connected Successfully");
  } catch (error) {
    console.error("MongoDB Error:", error.message);
    throw error;
  }
};

export default connectDB;
