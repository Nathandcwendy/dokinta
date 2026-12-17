/**
 * Idempotent database seed script.
 * Populates canonical medical specialties, the initial Admin account (ADR-008),
 * and sample verified doctors with consultation services and upcoming availability slots.
 */
import bcrypt from 'bcrypt';
import { eq } from 'drizzle-orm';
import { BCRYPT_SALT_ROUNDS, DEFAULT_CURRENCY } from '../config/constants.js';
import { env } from '../config/env.js';
import { closeDatabasePool, db } from './client.js';
import {
  availabilitySlots,
  providerProfiles,
  providerSpecialties,
  services,
  specialties,
  users,
} from './schema.js';

const DEFAULT_SPECIALTIES = [
  {
    name: 'General Practice',
    slug: 'general-practice',
    description: 'Primary care, routine checkups, and preventive medicine.',
  },
  {
    name: 'Cardiology',
    slug: 'cardiology',
    description: 'Heart, blood pressure, and cardiovascular health.',
  },
  {
    name: 'Pediatrics',
    slug: 'pediatrics',
    description: 'Medical care for infants, children, and adolescents.',
  },
  {
    name: 'Dermatology',
    slug: 'dermatology',
    description: 'Diagnosis and treatment of skin, hair, and nail conditions.',
  },
  {
    name: 'Obstetrics & Gynecology',
    slug: 'obstetrics-gynecology',
    description: 'Women’s reproductive health, prenatal, and maternal care.',
  },
  {
    name: 'Internal Medicine',
    slug: 'internal-medicine',
    description: 'Comprehensive adult diagnosis and chronic disease management.',
  },
  {
    name: 'Psychiatry & Mental Health',
    slug: 'psychiatry-mental-health',
    description: 'Mental health evaluation, therapy coordination, and medication care.',
  },
  {
    name: 'Orthopedics',
    slug: 'orthopedics',
    description: 'Bone, joint, muscle, and sports injury care.',
  },
] as const;

/**
 * Generates UTC slot timestamps starting `daysFromNow` days ahead at the requested UTC hour.
 */
function buildFutureUtcDate(daysFromNow: number, hourUtc: number, minuteUtc = 0): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromNow);
  date.setUTCHours(hourUtc, minuteUtc, 0, 0);
  return date;
}

async function seedSpecialties(): Promise<Map<string, number>> {
  const slugToId = new Map<string, number>();

  for (const spec of DEFAULT_SPECIALTIES) {
    const existing = await db
      .select()
      .from(specialties)
      .where(eq(specialties.slug, spec.slug))
      .limit(1);

    if (existing[0]) {
      slugToId.set(spec.slug, existing[0].id);
      continue;
    }

    const [inserted] = await db.insert(specialties).values(spec);
    slugToId.set(spec.slug, inserted.insertId);
  }

  return slugToId;
}

async function seedAdmin(): Promise<number> {
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.email, env.SEED_ADMIN_EMAIL.toLowerCase()))
    .limit(1);

  if (existing[0]) {
    return existing[0].id;
  }

  const passwordHash = await bcrypt.hash(env.SEED_ADMIN_PASSWORD, BCRYPT_SALT_ROUNDS);
  const [inserted] = await db.insert(users).values({
    fullName: env.SEED_ADMIN_NAME,
    email: env.SEED_ADMIN_EMAIL.toLowerCase(),
    passwordHash,
    phone: '+2348000000001',
    role: 'admin',
    isActive: true,
  });

  return inserted.insertId;
}

async function seedSampleDoctors(adminId: number, specialtyMap: Map<string, number>): Promise<void> {
  const sampleDoctors = [
    {
      fullName: 'Dr. Amara Okafor',
      email: 'amara.okafor@dokinta.health',
      phone: '+2348011112222',
      licenseNumber: 'MDCN-NG-48219',
      qualifications: 'MBBS, FWACP (Internal Medicine)',
      yearsOfExperience: 11,
      bio: 'Consultant physician focused on preventive cardiology, hypertension, and holistic adult care.',
      clinicName: 'Victoria Island Heart & Wellness Clinic',
      clinicAddress: '14 Adeola Odeku Street, Victoria Island',
      city: 'Lagos',
      specialtySlugs: ['cardiology', 'internal-medicine'],
      services: [
        {
          title: 'Cardiology Initial Consultation',
          description: 'Comprehensive cardiovascular assessment, ECG review, and treatment plan.',
          durationMinutes: 45,
          feeAmount: '25000.00',
          consultationMode: 'both' as const,
        },
        {
          title: 'Blood Pressure Follow-up',
          description: 'Focused 30-minute review of medication and home blood pressure logs.',
          durationMinutes: 30,
          feeAmount: '15000.00',
          consultationMode: 'online' as const,
        },
      ],
    },
    {
      fullName: 'Dr. Ibrahim Musa',
      email: 'ibrahim.musa@dokinta.health',
      phone: '+2348022223333',
      licenseNumber: 'MDCN-NG-53904',
      qualifications: 'MBBS, FMC Paed',
      yearsOfExperience: 8,
      bio: 'Pediatrician passionate about child nutrition, immunizations, and family-centered care.',
      clinicName: 'Maitama Children’s Care Centre',
      clinicAddress: '28 Gana Street, Maitama',
      city: 'Abuja',
      specialtySlugs: ['pediatrics', 'general-practice'],
      services: [
        {
          title: 'Pediatric Wellness Checkup',
          description: 'Growth milestones, nutrition counseling, and routine pediatric evaluation.',
          durationMinutes: 30,
          feeAmount: '18000.00',
          consultationMode: 'both' as const,
        },
        {
          title: 'In-Clinic Immunization Consultation',
          description: 'Pre-vaccination screening and immunization schedule planning.',
          durationMinutes: 30,
          feeAmount: '12000.00',
          consultationMode: 'in_person' as const,
        },
      ],
    },
  ];

  const defaultDoctorPasswordHash = await bcrypt.hash('DoctorDemo123!', BCRYPT_SALT_ROUNDS);

  for (const doc of sampleDoctors) {
    const existingUser = await db
      .select()
      .from(users)
      .where(eq(users.email, doc.email))
      .limit(1);

    if (existingUser[0]) {
      continue;
    }

    const [userRes] = await db.insert(users).values({
      fullName: doc.fullName,
      email: doc.email,
      passwordHash: defaultDoctorPasswordHash,
      phone: doc.phone,
      role: 'doctor',
      isActive: true,
    });

    const [profileRes] = await db.insert(providerProfiles).values({
      userId: userRes.insertId,
      licenseNumber: doc.licenseNumber,
      qualifications: doc.qualifications,
      yearsOfExperience: doc.yearsOfExperience,
      bio: doc.bio,
      clinicName: doc.clinicName,
      clinicAddress: doc.clinicAddress,
      city: doc.city,
      verificationStatus: 'verified',
      verifiedBy: adminId,
      verifiedAt: new Date(),
    });

    const profileId = profileRes.insertId;

    for (const slug of doc.specialtySlugs) {
      const specialtyId = specialtyMap.get(slug);
      if (specialtyId) {
        await db.insert(providerSpecialties).values({
          providerProfileId: profileId,
          specialtyId,
        });
      }
    }

    for (const svc of doc.services) {
      await db.insert(services).values({
        providerProfileId: profileId,
        title: svc.title,
        description: svc.description,
        durationMinutes: svc.durationMinutes,
        feeAmount: svc.feeAmount,
        currency: DEFAULT_CURRENCY,
        consultationMode: svc.consultationMode,
        isActive: true,
      });
    }

    // Seed 3 days of 30-minute upcoming morning slots so patients can test booking immediately.
    const slotRows: Array<typeof availabilitySlots.$inferInsert> = [];
    for (let dayOffset = 1; dayOffset <= 3; dayOffset += 1) {
      for (const hour of [9, 10, 11]) {
        slotRows.push({
          providerProfileId: profileId,
          startTime: buildFutureUtcDate(dayOffset, hour, 0),
          endTime: buildFutureUtcDate(dayOffset, hour, 30),
          status: 'available',
        });
      }
    }
    await db.insert(availabilitySlots).values(slotRows);
  }
}

async function seedSamplePatient(): Promise<void> {
  const email = 'patient.demo@dokinta.health';
  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing[0]) {
    return;
  }

  const passwordHash = await bcrypt.hash('PatientDemo123!', BCRYPT_SALT_ROUNDS);
  await db.insert(users).values({
    fullName: 'Chidi Nwosu',
    email,
    passwordHash,
    phone: '+2348033334444',
    role: 'patient',
    isActive: true,
  });
}

async function runSeed(): Promise<void> {
  console.info('Seeding Dokinta MySQL database...');
  const specialtyMap = await seedSpecialties();
  const adminId = await seedAdmin();
  await seedSampleDoctors(adminId, specialtyMap);
  await seedSamplePatient();
  console.info('Seed completed successfully.');
}

runSeed()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabasePool();
  });
