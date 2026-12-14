import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import connectDB from "../config/db.js";
import User from "../models/User.js";

dotenv.config();

const createAdmin = async () => {
  try {
    await connectDB();

    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error("Admin environment variables are missing");
    }

    if (ADMIN_PASSWORD.length < 12) {
      throw new Error("Admin password must be at least 12 characters");
    }

    const email = ADMIN_EMAIL.trim().toLowerCase();

    const existingAdmin = await User.findOne({ email });

    if (existingAdmin) {
      if (existingAdmin.role !== "admin") {
        throw new Error("This email already belongs to a customer account");
      }

      const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

      existingAdmin.name = ADMIN_NAME;
      existingAdmin.password = hashedPassword;
      existingAdmin.status = "active";
      await existingAdmin.save();

      console.log("Admin account synchronized successfully!");
      console.log("Admin Email:", email);
      return;
    }

    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

    await User.create({
      name: ADMIN_NAME,
      email,
      password: hashedPassword,
      role: "admin",
      status: "active",
    });

    console.log("Admin created successfully!");
    console.log("Admin Email:", email);
  } catch (error) {
    console.error("Admin Creation Error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
