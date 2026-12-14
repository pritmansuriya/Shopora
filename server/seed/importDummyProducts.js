import mongoose from "mongoose";
import dotenv from "dotenv";
import Product from "../models/Product.js";
import { fetchApparelAndShoeProducts } from "../utils/dummyJsonProducts.js";

dotenv.config();

const importDummyProducts = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing in .env");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    const products = await fetchApparelAndShoeProducts();

    let inserted = 0;
    let skipped = 0;

    for (const item of products) {
      const product = {
        name: item.title,
        description: item.description,
        price: item.price,
        compareAtPrice: Math.round(item.price * 1.2),
        category: item.category,
        brand: item.brand || "Generic",
        sku: `DUMMY-${item.id}`,
        stock: item.stock ?? 0,
        images: (item.images?.length ? item.images : [item.thumbnail])
          .filter(Boolean)
          .map((url) => ({ url })),
        status: "active",
      };

      const result = await Product.updateOne(
        { sku: product.sku },
        { $setOnInsert: product },
        { upsert: true },
      );

      if (result.upsertedCount > 0) {
        inserted++;
        console.log(`Added: ${product.name}`);
      } else {
        skipped++;
        console.log(`Already exists: ${product.name}`);
      }
    }
    console.log("\nDummyJSON import completed!");
    console.log(`New products: ${inserted}`);
    console.log(`Already existed: ${skipped}`);
  } catch (error) {
    console.error("Import failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

importDummyProducts();
