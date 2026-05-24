import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { lookup } from "dns/promises";
import bcrypt from "bcryptjs";

async function createPrisma() {
  // WSL2 fails when Node.js tries IPv6 — resolve to IPv4 explicitly and pass SNI
  const rawUrl = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL!;
  const parsed = new URL(rawUrl.replace(/^postgresql/, "http"));
  const { address: ipv4 } = await lookup(parsed.hostname, { family: 4 });
  const pool = new Pool({
    host: ipv4,
    port: Number(parsed.port) || 5432,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.slice(1),
    ssl: { rejectUnauthorized: false, servername: parsed.hostname },
    connectionTimeoutMillis: 15000,
  });
  const adapter = new PrismaPg(pool);
  return { prisma: new PrismaClient({ adapter } as never), pool };
}

async function main() {
  const { prisma, pool } = await createPrisma();
  console.log("Seeding database...");

  // Admin user
  const adminPassword = await bcrypt.hash("admin123", 12);
  await prisma.user.upsert({
    where: { email: "admin@schoolrun.com" },
    update: {},
    create: { name: "Admin", email: "admin@schoolrun.com", password: adminPassword, role: "ADMIN" },
  });

  await prisma.user.upsert({
    where: { email: "accounts@schoolrun.com" },
    update: {},
    create: { name: "Jane Accounts", email: "accounts@schoolrun.com", password: await bcrypt.hash("pass123", 12), role: "ACCOUNTANT" },
  });

  // Schools
  const school1 = await prisma.school.upsert({
    where: { id: "school1" },
    update: {},
    create: { id: "school1", name: "Lusaka International School", contactPerson: "Mr. Banda", phone: "0966123456", commissionPct: 5 },
  });
  const school2 = await prisma.school.upsert({
    where: { id: "school2" },
    update: {},
    create: { id: "school2", name: "Kabulonga Boys School", contactPerson: "Mrs. Mwale", phone: "0977234567", commissionPct: 3 },
  });

  // Vehicles
  const vehicle1 = await prisma.vehicle.upsert({
    where: { plateNumber: "BAA 1234" },
    update: {},
    create: {
      plateNumber: "BAA 1234", model: "Toyota Hiace", capacity: 14,
      insuranceExpiry: new Date("2025-12-31"), roadTaxExpiry: new Date("2025-09-30"),
      lastService: new Date("2024-11-01"), nextService: new Date("2025-02-01"),
    },
  });
  const vehicle2 = await prisma.vehicle.upsert({
    where: { plateNumber: "BAB 5678" },
    update: {},
    create: {
      plateNumber: "BAB 5678", model: "Toyota Coaster", capacity: 28,
      insuranceExpiry: new Date("2025-08-15"), roadTaxExpiry: new Date("2025-11-30"),
    },
  });

  // Drivers
  const driver1 = await prisma.driver.upsert({
    where: { id: "driver1" },
    update: {},
    create: {
      id: "driver1", fullName: "John Mwansa", phone: "0955111222",
      licenseNumber: "ZM/DL/2019/001", licenseExpiry: new Date("2026-03-15"),
      vehicleId: vehicle1.id,
    },
  });
  const driver2 = await prisma.driver.upsert({
    where: { id: "driver2" },
    update: {},
    create: {
      id: "driver2", fullName: "Peter Zulu", phone: "0966333444",
      licenseNumber: "ZM/DL/2020/055", licenseExpiry: new Date("2025-07-20"),
      vehicleId: vehicle2.id,
    },
  });

  // Routes
  const route1 = await prisma.route.upsert({
    where: { id: "route1" },
    update: {},
    create: {
      id: "route1", name: "Route A — Kabulonga",
      description: "Kabulonga, Woodlands, Roma",
      driverId: driver1.id, vehicleId: vehicle1.id,
      schools: { connect: [{ id: school1.id }, { id: school2.id }] },
    },
  });
  const route2 = await prisma.route.upsert({
    where: { id: "route2" },
    update: {},
    create: {
      id: "route2", name: "Route B — Chelston",
      description: "Chelston, Kalingalinga, Mtendere",
      driverId: driver2.id, vehicleId: vehicle2.id,
      schools: { connect: [{ id: school1.id }] },
    },
  });

  // Customers & Students
  const customers = [
    { id: "cust1", parentName: "Mrs. Chileshe", phone: "0966444555", email: "chileshe@email.com", pickupAddress: "15 Kabulonga Road", dropoffAddress: "Lusaka Int School", monthlyFee: 800, routeId: route1.id, studentName: "Lesa Chileshe", grade: "Grade 7", schoolId: school1.id },
    { id: "cust2", parentName: "Mr. Lungu", phone: "0977555666", email: "lungu@email.com", pickupAddress: "23 Woodlands Drive", dropoffAddress: "Kabulonga Boys", monthlyFee: 750, routeId: route1.id, studentName: "Mwila Lungu", grade: "Form 2", schoolId: school2.id },
    { id: "cust3", parentName: "Mrs. Banda", phone: "0955666777", email: "banda@email.com", pickupAddress: "7 Roma Road", dropoffAddress: "Lusaka Int School", monthlyFee: 800, routeId: route1.id, studentName: "Chanda Banda", grade: "Grade 5", schoolId: school1.id },
    { id: "cust4", parentName: "Mr. Mulenga", phone: "0966777888", email: "mulenga@email.com", pickupAddress: "45 Chelston Ave", dropoffAddress: "Kabulonga Boys", monthlyFee: 650, routeId: route2.id, studentName: "Bwalya Mulenga", grade: "Form 3", schoolId: school2.id },
    { id: "cust5", parentName: "Mrs. Tembo", phone: "0977888999", email: "tembo@email.com", pickupAddress: "12 Kalingalinga", dropoffAddress: "Lusaka Int School", monthlyFee: 700, routeId: route2.id, studentName: "Mutale Tembo", grade: "Grade 9", schoolId: school1.id },
  ];

  for (const c of customers) {
    const { studentName, grade, schoolId, ...cData } = c;
    const customer = await prisma.customer.upsert({
      where: { id: c.id },
      update: {},
      create: { ...cData, students: { create: [{ name: studentName, grade, schoolId }] } },
    });

    // Create invoices for last 3 months
    for (let i = 0; i < 3; i++) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const month = d.getMonth() + 1;
      const year = d.getFullYear();
      const existing = await prisma.invoice.findFirst({ where: { customerId: customer.id, month, year } });
      if (!existing) {
        const invoiceNo = `INV-${year}-${month.toString().padStart(2,"0")}-${Math.random().toString(36).substr(2,4).toUpperCase()}`;
        const inv = await prisma.invoice.create({
          data: {
            customerId: customer.id,
            invoiceNo,
            amount: cData.monthlyFee,
            dueDate: new Date(year, month - 1, 5),
            month,
            year,
            status: i === 0 ? "PENDING" : "PAID",
            paidDate: i === 0 ? null : new Date(year, month - 1, 3),
          },
        });

        if (i > 0) {
          await prisma.payment.create({
            data: {
              customerId: customer.id,
              invoiceId: inv.id,
              amount: cData.monthlyFee,
              method: ["CASH", "MOBILE_MONEY", "BANK_TRANSFER"][i % 3],
              paidAt: new Date(year, month - 1, 3),
            },
          });
        }
      }
    }
  }

  // Expenses
  const expenseData = [
    { category: "FUEL", description: "Diesel for Route A", amount: 450, daysAgo: 2 },
    { category: "FUEL", description: "Diesel for Route B", amount: 380, daysAgo: 3 },
    { category: "SALARY", description: "Driver Mwansa salary", amount: 3500, daysAgo: 5 },
    { category: "SALARY", description: "Driver Zulu salary", amount: 3200, daysAgo: 5 },
    { category: "REPAIRS", description: "Tyre replacement BAA 1234", amount: 1200, daysAgo: 8 },
    { category: "INSURANCE", description: "Vehicle insurance renewal", amount: 4500, daysAgo: 15 },
    { category: "AIRTIME", description: "Driver communication", amount: 150, daysAgo: 1 },
    { category: "MARKETING", description: "Facebook ads", amount: 200, daysAgo: 10 },
  ];

  for (const e of expenseData) {
    const expDate = new Date();
    expDate.setDate(expDate.getDate() - e.daysAgo);
    await prisma.expense.create({
      data: { category: e.category, description: e.description, amount: e.amount, expenseDate: expDate },
    });
  }

  // Subscriptions
  const allCustomers = await prisma.customer.findMany();
  for (const c of allCustomers) {
    const existing = await prisma.subscription.findFirst({ where: { customerId: c.id, status: "ACTIVE" } });
    if (!existing) {
      const start = new Date();
      start.setDate(1);
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);
      end.setDate(0);
      await prisma.subscription.create({
        data: { customerId: c.id, startDate: start, endDate: end, plan: "MONTHLY", status: "ACTIVE" },
      });
    }
  }

  // Notifications
  await prisma.notification.createMany({
    data: [
      { type: "PAYMENT_REMINDER", title: "3 Overdue Invoices", message: "3 customers have unpaid invoices from last month" },
      { type: "LICENSE_EXPIRY", title: "License Expiring Soon", message: "Driver Peter Zulu's license expires in 45 days" },
      { type: "SERVICE_REMINDER", title: "Vehicle Service Due", message: "Toyota Hiace BAA 1234 service due Feb 1, 2025" },
    ],
  });

  // Schedule today's pickups
  const today = new Date();
  const students = await prisma.student.findMany({ include: { customer: { select: { routeId: true } } } });
  for (const student of students.filter(s => s.customer.routeId)) {
    await prisma.pickup.create({
      data: {
        studentId: student.id,
        routeId: student.customer.routeId!,
        date: today,
        status: "SCHEDULED",
      },
    });
  }

  console.log("✓ Seed complete!");
}

main().catch(console.error);
