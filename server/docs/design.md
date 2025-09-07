# Yuva Mandal QR Attendance — Free‑Tier Starter Guide (Node.js + MySQL)

Here’s a minimal starter setup for your app using **Node.js (Express)**, **Prisma ORM**, and **PlanetScale MySQL (free tier)**. This will let you host everything without paying.

---

## 1) Prerequisites

* [Node.js 20+](https://nodejs.org/)
* [Git](https://git-scm.com/)
* Free accounts:

  * [PlanetScale](https://planetscale.com/) (MySQL)
  * [Render](https://render.com/) or [Railway](https://railway.app/) (backend API)
  * [Vercel](https://vercel.com/) (frontend)

---

## 2) Project structure

```
mandal-attendance/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── server.ts
│   └── routes/
│       └── attendance.ts
├── package.json
├── tsconfig.json
├── .env
└── Dockerfile (optional)
```

---

## 3) Initialize project

```bash
mkdir mandal-attendance && cd mandal-attendance
npm init -y
npm i express cors helmet morgan jsonwebtoken bcryptjs express-rate-limit zod dotenv
npm i prisma @prisma/client
npx prisma init
npm i -D typescript tsx nodemon @types/node @types/express @types/jsonwebtoken
```

---

## 4) `.env` (local)

```ini
DATABASE_URL="mysql://USERNAME:PASSWORD@HOST/DATABASE"
JWT_SECRET=superlongrandomsecret
PORT=8080
```

👉 Replace with credentials from PlanetScale.

---

## 5) `prisma/schema.prisma`

```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model Student {
  id          Int       @id @default(autoincrement())
  studentCode String    @unique
  name        String
  mandal      String
  createdAt   DateTime  @default(now())
  Attendance  Attendance[]
}

model Event {
  id        Int       @id @default(autoincrement())
  name      String
  eventDate DateTime
  Attendance Attendance[]
}

model Attendance {
  id        Int      @id @default(autoincrement())
  student   Student  @relation(fields: [studentId], references: [id])
  studentId Int
  event     Event    @relation(fields: [eventId], references: [id])
  eventId   Int
  method    String
  markedAt  DateTime @default(now())
  @@unique([studentId, eventId])
}
```

---

## 6) Minimal Express backend (`src/server.ts`)

```ts
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { PrismaClient } from '@prisma/client';

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(helmet());
app.use(morgan('tiny'));
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => res.json({ ok: true }));

// Add student
app.post('/api/students', async (req, res) => {
  const { studentCode, name, mandal } = req.body;
  const s = await prisma.student.create({ data: { studentCode, name, mandal } });
  res.json(s);
});

// Create event
app.post('/api/events', async (req, res) => {
  const { name, eventDate } = req.body;
  const e = await prisma.event.create({ data: { name, eventDate: new Date(eventDate) } });
  res.json(e);
});

// Mark attendance
app.post('/api/attendance', async (req, res) => {
  const { studentCode, eventId, method } = req.body;
  const student = await prisma.student.findUnique({ where: { studentCode } });
  if (!student) return res.status(404).json({ error: 'STUDENT_NOT_FOUND' });
  try {
    const att = await prisma.attendance.create({ data: { studentId: student.id, eventId, method } });
    res.json(att);
  } catch (err) {
    return res.status(409).json({ error: 'DUPLICATE_ATTENDANCE' });
  }
});

app.listen(process.env.PORT || 8080, () => {
  console.log('API running on port', process.env.PORT || 8080);
});
```

---

## 7) Connect to PlanetScale

1. Create DB in PlanetScale.
2. Get **connection string** (copy to `.env`).
3. Run:

```bash
npx prisma db push
```

---

## 8) Deploy (free tier)

### Backend (API)

1. Push repo to GitHub.
2. Connect repo to **Render** (Free Web Service).
3. Add environment variables (`DATABASE_URL`, `JWT_SECRET`).
4. Render builds and hosts API.

### Database

* PlanetScale (free 5 GB). No hosting cost.

### Frontend

1. Push your existing HTML/JS/CSS to GitHub.
2. Import into **Vercel**.
3. Set env var `API_BASE_URL` to your Render API URL.
4. Vercel gives you `app.vercel.app` link.

---

## 9) Workflow

1. Dev locally → `npm run dev` (use tsx/nodemon).
2. Push to GitHub → auto‑deploy on Render + Vercel.
3. Use PlanetScale web UI to see database.
4. Open frontend URL → scan QR → attendance API call → stored in MySQL.

---

## 10) Next steps

* Add **JWT login** and **roles** (admin/volunteer).
* Add **reports API** for events.
* Make frontend call `/api/attendance` instead of storing locally.

---

✅ With this setup, you’ll have **0 monthly cost** unless you hit big scale.
