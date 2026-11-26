import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";

await mongoose.connect(process.env.MONGO_URI);
const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error("Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in .env");
const email = ADMIN_EMAIL.toLowerCase();
const existing = await User.findOne({ email });
if (existing) {
  existing.role = "admin";
  existing.name = ADMIN_NAME;
  existing.password = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await existing.save();
  console.log("Existing account promoted to admin");
} else {
  await User.create({ name: ADMIN_NAME, email, password: await bcrypt.hash(ADMIN_PASSWORD, 12), role: "admin" });
  console.log("Admin account created");
}
await mongoose.disconnect();
