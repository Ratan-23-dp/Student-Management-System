import { Router } from "express";
import Student from "../models/Student.js";
import { protect, adminOnly } from "../middleware/auth.js";

const router = Router();

router.use(protect);

router.get("/", async (req, res) => {
try {

if (req.user.role !== "admin") {
const student = await Student.findOne({
email: req.user.email
});

  if (!student) {
    return res.status(404).json({
      message: "Student profile not found"
    });
  }

  return res.json({
    students: [student],
    pagination: {
      total: 1,
      page: 1,
      limit: 1,
      pages: 1
    }
  });
}

const {
  search = "",
  city = "",
  department = "",
  minMarks,
  minAge,
  maxAge,
  sort = "newest"
} = req.query;

const page = Math.max(1, parseInt(req.query.page, 10) || 1);
const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

const filter = {};

if (search.trim()) {
  filter.$or = ["name", "email"].map(key => ({
    [key]: {
      $regex: search.trim(),
      $options: "i"
    }
  }));
}

if (city) {
  filter.city = { $regex: city, $options: "i" };
}

if (department) {
  filter.department = { $regex: department, $options: "i" };
}

if (minMarks !== undefined && minMarks !== "") {
  filter.marks = {
    ...filter.marks,
    $gt: Number(minMarks)
  };
}

if (minAge !== undefined && minAge !== "") {
  filter.age = {
    ...filter.age,
    $gte: Number(minAge)
  };
}

if (maxAge !== undefined && maxAge !== "") {
  filter.age = {
    ...filter.age,
    $lte: Number(maxAge)
  };
}

const sortMap = {
  marks_asc: { marks: 1 },
  marks_desc: { marks: -1 },
  name_asc: { name: 1 },
  newest: { createdAt: -1 }
};

const [students, total] = await Promise.all([
  Student.find(filter)
    .sort(sortMap[sort] || sortMap.newest)
    .skip((page - 1) * limit)
    .limit(limit),

  Student.countDocuments(filter)
]);

res.json({
  students,
  pagination: {
    total,
    page,
    limit,
    pages: Math.ceil(total / limit)
  }
});

} catch (error) {
console.error("Fetch students error:", error);

res.status(500).json({
  message: "Could not fetch students"
});

}
});

router.get("/:id", async (req, res) => {
try {
const student = await Student.findById(req.params.id);

if (!student) {
  return res.status(404).json({
    message: "Student not found"
  });
}

if (
  req.user.role !== "admin" &&
  student.email.toLowerCase() !== req.user.email.toLowerCase()
) {
  return res.status(403).json({
    message: "You are not authorized to view this profile"
  });
}

res.json({ student });

} catch {
res.status(400).json({
message: "Invalid student ID"
});
}
});

router.post("/", adminOnly, async (req, res) => {
try {
const student = await Student.create(req.body);

res.status(201).json({ student });

} catch (err) {
res.status(400).json({
message: err.message || "Invalid student data"
});
}
});

router.put("/:id", adminOnly, async (req, res) => {
try {
const student = await Student.findByIdAndUpdate(
req.params.id,
req.body,
{
new: true,
runValidators: true
}
);

if (!student) {
  return res.status(404).json({
    message: "Student not found"
  });
}

res.json({ student });

} catch (err) {
res.status(400).json({
message: err.message || "Could not update student"
});
}
});

router.delete("/:id", adminOnly, async (req, res) => {
try {
const student = await Student.findByIdAndDelete(req.params.id);

if (!student) {
  return res.status(404).json({
    message: "Student not found"
  });
}

res.json({
  message: "Student deleted"
});

} catch {
res.status(400).json({
message: "Invalid student ID"
});
}
});

export default router;