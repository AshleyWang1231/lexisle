import { PrismaClient } from "@prisma/client";
import { selfCheck } from "../src/lib/srs/sm2";

const prisma = new PrismaClient();

async function main() {
  selfCheck();

  await prisma.activityAttempt.deleteMany();
  await prisma.srsCard.deleteMany();
  await prisma.lessonProgress.deleteMany();
  await prisma.target.deleteMany();
  await prisma.challengeAttempt.deleteMany();
  await prisma.wordListItem.deleteMany();
  await prisma.wordList.deleteMany();
  await prisma.user.deleteMany();
  await prisma.class.deleteMany();

  const klass = await prisma.class.create({
    data: { name: "Coral Cove Demo Class" },
  });

  const teacher = await prisma.user.create({
    data: {
      email: "teacher@lexisle.demo",
      name: "Demo Teacher",
      displayName: "Ms. Harbor",
      role: "teacher",
      classId: klass.id,
      avatarColor: "#0f5c6e",
      avatarShape: "lighthouse",
      pearls: 0,
    },
  });

  const student = await prisma.user.create({
    data: {
      email: "student@lexisle.demo",
      name: "Demo Student",
      displayName: "Sam Shell",
      role: "student",
      classId: klass.id,
      avatarColor: "#e07a5f",
      avatarShape: "shell",
      pearls: 5,
    },
  });

  console.log("Seeded LexIsle demo users:");
  console.log(`  teacher: ${teacher.email} (${teacher.id})`);
  console.log(`  student: ${student.email} (${student.id})`);
  console.log("SM-2 selfCheck passed.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
