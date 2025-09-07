import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { PrismaClient } from "@prisma/client";

const app = express();
const prisma = new PrismaClient();

app.use(cors({ origin: "*" })); // adjust port if you run frontend on Live Server
app.use(helmet());
app.use(morgan("tiny"));
app.use(express.json());

// Health check
app.get("/api/health", (req, res) => res.json({ ok: true }));

// Students
app.post("/api/students", async (req, res) => {
  const { studentCode, name, mandalId } = req.body;
  try {
    const s = await prisma.student.create({
      data: { studentCode, name, mandalId: parseInt(mandalId) },
      include: { mandal: true },
    });
    res.json(s);
  } catch (err) {
    res.status(400).json({ error: "STUDENT_CREATE_FAILED" });
  }
});

// Events
app.post("/api/events", async (req, res) => {
  const { name, eventDate } = req.body;
  const e = await prisma.event.create({ data: { name, eventDate: new Date(eventDate) } });
  res.json(e);
});

// Attendance
app.post("/api/attendance", async (req, res) => {
  const { studentCode, eventId, method } = req.body;
  const student = await prisma.student.findUnique({ where: { studentCode } });
  if (!student) return res.status(404).json({ error: "STUDENT_NOT_FOUND" });

  try {
    const att = await prisma.attendance.create({
      data: { studentId: student.id, eventId, method },
    });
    res.json(att);
  } catch (err) {
    return res.status(409).json({ error: "DUPLICATE_ATTENDANCE" });
  }
});

app.listen(process.env.PORT || 8080, () =>
  console.log("Backend running on port", process.env.PORT || 8080)
);

// Get all mandals
app.get("/api/mandals", async (req, res) => {
  const mandals = await prisma.mandal.findMany();
  res.json(mandals);
});

// Create mandal
app.post("/api/mandals", async (req, res) => {
  const { name, area } = req.body;
  try {
    const mandal = await prisma.mandal.create({ data: { name, area } });
    res.json(mandal);
  } catch (err) {
    res.status(400).json({ error: "MANDAL_EXISTS_OR_INVALID" });
  }
});


// Delete mandal
app.delete("/api/mandals/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    await prisma.mandal.delete({ where: { id } });
    res.json({ success: true });
  } catch {
    res.status(404).json({ error: "MANDAL_NOT_FOUND" });
  }
});

// Students
app.get("/api/students", async (req, res) => {
  const students = await prisma.student.findMany({ include: { mandal: true } });
  res.json(students);
});

// Delete Student
app.delete("/api/students/:id", async (req, res) => {
  const studentCode = req.params.id;
  try {
    await prisma.student.delete({ where: { studentCode } });
    res.json({ success: true });
  } catch (err) {
    res.status(404).json({ error: "STUDENT_NOT_FOUND" });
  }
});

// Users
app.post("/api/users", async (req, res) => {
  const { username, password } = req.body;
  try {
    // You should have a User model in Prisma
    const user = await prisma.user.create({
      data: { username, password },
    });
    res.json(user);
  } catch (err) {
    res.status(400).json({ error: "USER_CREATE_FAILED" });
  }
});

