/**
 * Automated Supertest & unit tests covering authentication, Zod validation,
 * JWT enforcement, active-account checks, RBAC isolation, and uniform error envelopes.
 */
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { signAccessToken } from '../src/utils/jwt.js';

import type * as UserRepoModule from '../src/repositories/user.repository.js';

vi.mock('../src/repositories/user.repository.js', async (importOriginal) => {
  const actual = await importOriginal<typeof UserRepoModule>();
  return {
    ...actual,
    userRepository: {
      findById: vi.fn(),
      findByEmail: vi.fn(),
      create: vi.fn(),
      updateById: vi.fn(),
      listPaginated: vi.fn(),
    },
  };
});

vi.mock('../src/repositories/providerProfile.repository.js', () => ({
  providerProfileRepository: {
    findByUserId: vi.fn(),
    findById: vi.fn(),
    findByLicenseNumber: vi.fn(),
    getSpecialtiesMapForProviders: vi.fn(),
    replaceSpecialties: vi.fn(),
    create: vi.fn(),
    updateById: vi.fn(),
    searchVerifiedDoctors: vi.fn(),
    findWithUserById: vi.fn(),
    listForAdmin: vi.fn(),
    getDoctorDashboardMetrics: vi.fn(),
  },
}));

import { app } from '../src/app.js';
import { userRepository } from '../src/repositories/user.repository.js';
import { hashPassword } from '../src/utils/password.js';

describe('Auth, Validation & RBAC API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects public registration attempting to self-assign the admin role (400)', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Sneaky Admin',
      email: 'sneaky@dokinta.health',
      password: 'StrongPassword123!',
      role: 'admin',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.error.details)).toBe(true);
    expect(userRepository.create).not.toHaveBeenCalled();
  });

  it('registers a patient with bcrypt-hashed password and returns a Bearer JWT (201)', async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(null);
    vi.mocked(userRepository.create).mockImplementation(async (data) => ({
      id: 10481,
      fullName: data.fullName,
      email: data.email,
      passwordHash: data.passwordHash,
      phone: data.phone ?? null,
      role: data.role ?? 'patient',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    const res = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Ada Lovelace',
      email: 'ADA@DOKINTA.HEALTH',
      password: 'SecurePassword123!',
      role: 'patient',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeTypeOf('string');
    expect(res.body.data.user.email).toBe('ada@dokinta.health');
    expect(res.body.data.user.passwordHash).toBeUndefined();

    const createdPayload = vi.mocked(userRepository.create).mock.calls[0]?.[0];
    expect(createdPayload?.passwordHash).not.toBe('SecurePassword123!');
    expect(createdPayload?.passwordHash.startsWith('$2')).toBe(true);
  });

  it('returns 409 EMAIL_ALREADY_EXISTS on duplicate registration', async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue({
      id: 10481,
      fullName: 'Existing User',
      email: 'ada@dokinta.health',
      passwordHash: 'hashed',
      phone: null,
      role: 'patient',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Ada Lovelace',
      email: 'ada@dokinta.health',
      password: 'SecurePassword123!',
      role: 'patient',
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('authenticates an active user on login and rejects deactivated accounts with 403', async () => {
    const hash = await hashPassword('CorrectPass123!');
    vi.mocked(userRepository.findByEmail).mockResolvedValue({
      id: 10482,
      fullName: 'Suspended Patient',
      email: 'suspended@dokinta.health',
      passwordHash: hash,
      phone: null,
      role: 'patient',
      isActive: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'suspended@dokinta.health',
      password: 'CorrectPass123!',
    });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_INACTIVE');
  });

  it('blocks unauthenticated requests to protected routes with 401 UNAUTHORIZED', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('enforces RBAC: patient cannot access doctor or admin endpoints (403 INSUFFICIENT_ROLE)', async () => {
    const patientToken = signAccessToken({
      sub: 10485,
      role: 'patient',
      email: 'patient@dokinta.health',
    });

    vi.mocked(userRepository.findById).mockResolvedValue({
      id: 10485,
      fullName: 'Patient User',
      email: 'patient@dokinta.health',
      passwordHash: 'hash',
      phone: null,
      role: 'patient',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const adminRes = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(adminRes.status).toBe(403);
    expect(adminRes.body.error.code).toBe('INSUFFICIENT_ROLE');

    const doctorRes = await request(app)
      .get('/api/v1/doctors/me/dashboard')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(doctorRes.status).toBe(403);
    expect(doctorRes.body.error.code).toBe('INSUFFICIENT_ROLE');
  });

  it('enforces RBAC: doctor cannot book an appointment via POST /api/v1/appointments (403)', async () => {
    const doctorToken = signAccessToken({
      sub: 10490,
      role: 'doctor',
      email: 'doc@dokinta.health',
    });

    vi.mocked(userRepository.findById).mockResolvedValue({
      id: 10490,
      fullName: 'Dr. Test',
      email: 'doc@dokinta.health',
      passwordHash: 'hash',
      phone: null,
      role: 'doctor',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await request(app)
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        serviceId: 30641,
        availabilitySlotId: 40911,
        consultationMode: 'online',
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('INSUFFICIENT_ROLE');
  });

  it('returns uniform 404 ROUTE_NOT_FOUND envelope for unknown API paths', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: 'Cannot GET /api/v1/does-not-exist',
      },
    });
  });
});
