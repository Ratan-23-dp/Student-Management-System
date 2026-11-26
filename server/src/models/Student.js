import mongoose from "mongoose";

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  age: { type: Number, required: true, min: 1, max: 120 },
  marks: { type: Number, required: true, min: 0, max: 100 },
  city: { type: String, required: true, trim: true },
  department: { type: String, required: true, trim: true }
}, { timestamps: true });

studentSchema.index({ name: "text", email: "text" });
export default mongoose.model("Student", studentSchema);
