/**
 * Domain-grouped REST API functions wrapping `apiClient` for TanStack Query hooks.
 */
import {
  type AdminDoctorRow,
  type AdminOverview,
  type ApiResponse,
  type AppointmentConsultationMode,
  type AppointmentDetail,
  type AppointmentStatus,
  type AuthResult,
  type AvailabilitySlot,
  type DoctorCard,
  type DoctorDashboardMetrics,
  type DoctorDetail,
  type OwnDoctorProfile,
  type PaginationMeta,
  type PublicServiceItem,
  type ServiceConsultationMode,
  type ServiceItem,
  type SlotStatus,
  type Specialty,
  type User,
  type UserRole,
  type VerificationStatus,
} from '../types/api';
import { apiClient } from './client';

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMeta;
}

function cleanParams<T extends Record<string, unknown>>(params: T): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== '' && value !== null),
  );
}

export const authApi = {
  async register(payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    role: 'patient' | 'doctor';
  }): Promise<AuthResult> {
    const { data } = await apiClient.post<ApiResponse<AuthResult>>('/auth/register', payload);
    return data.data;
  },

  async login(payload: { email: string; password: string }): Promise<AuthResult> {
    const { data } = await apiClient.post<ApiResponse<AuthResult>>('/auth/login', payload);
    return data.data;
  },

  async getMe(): Promise<User> {
    const { data } = await apiClient.get<ApiResponse<User>>('/auth/me');
    return data.data;
  },

  async updateMe(payload: { fullName?: string; phone?: string | null }): Promise<User> {
    const { data } = await apiClient.patch<ApiResponse<User>>('/auth/me', payload);
    return data.data;
  },
};

export const specialtiesApi = {
  async list(): Promise<Specialty[]> {
    const { data } = await apiClient.get<ApiResponse<Specialty[]>>('/specialties');
    return data.data;
  },

  async create(payload: { name: string; description?: string | null }): Promise<Specialty> {
    const { data } = await apiClient.post<ApiResponse<Specialty>>('/specialties', payload);
    return data.data;
  },

  async update(
    id: number,
    payload: { name?: string; description?: string | null },
  ): Promise<Specialty> {
    const { data } = await apiClient.patch<ApiResponse<Specialty>>(`/specialties/${id}`, payload);
    return data.data;
  },

  async remove(id: number): Promise<void> {
    await apiClient.delete(`/specialties/${id}`);
  },
};

export const doctorsApi = {
  async searchPublic(params: {
    q?: string;
    specialtyId?: number;
    city?: string;
    mode?: ServiceConsultationMode;
    minFee?: number;
    maxFee?: number;
    availableOnly?: boolean;
    sort?: 'fee_asc' | 'fee_desc' | 'experience_desc' | 'newest';
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<DoctorCard>> {
    const { data } = await apiClient.get<ApiResponse<DoctorCard[]>>('/doctors', {
      params: cleanParams(params),
    });
    return { items: data.data, meta: data.meta! };
  },

  async getPublicById(id: number): Promise<DoctorDetail> {
    const { data } = await apiClient.get<ApiResponse<DoctorDetail>>(`/doctors/${id}`);
    return data.data;
  },

  async getOwnProfile(): Promise<OwnDoctorProfile | null> {
    const { data } = await apiClient.get<ApiResponse<OwnDoctorProfile | null>>(
      '/doctors/me/profile',
    );
    return data.data;
  },

  async upsertOwnProfile(payload: {
    licenseNumber: string;
    qualifications: string;
    yearsOfExperience: number;
    bio?: string | null;
    clinicName?: string | null;
    clinicAddress?: string | null;
    city?: string | null;
    specialtyIds: number[];
  }): Promise<OwnDoctorProfile> {
    const { data } = await apiClient.put<ApiResponse<OwnDoctorProfile>>(
      '/doctors/me/profile',
      payload,
    );
    return data.data;
  },

  async getOwnDashboard(): Promise<DoctorDashboardMetrics> {
    const { data } = await apiClient.get<ApiResponse<DoctorDashboardMetrics>>(
      '/doctors/me/dashboard',
    );
    return data.data;
  },

  async listOwnServices(): Promise<ServiceItem[]> {
    const { data } = await apiClient.get<ApiResponse<ServiceItem[]>>('/doctors/me/services');
    return data.data;
  },

  async createOwnService(payload: {
    title: string;
    description?: string | null;
    durationMinutes: number;
    feeAmount: number;
    currency?: string;
    consultationMode: ServiceConsultationMode;
    isActive?: boolean;
  }): Promise<ServiceItem> {
    const { data } = await apiClient.post<ApiResponse<ServiceItem>>('/doctors/me/services', payload);
    return data.data;
  },

  async updateOwnService(
    id: number,
    payload: Partial<{
      title: string;
      description: string | null;
      durationMinutes: number;
      feeAmount: number;
      currency: string;
      consultationMode: ServiceConsultationMode;
      isActive: boolean;
    }>,
  ): Promise<ServiceItem> {
    const { data } = await apiClient.patch<ApiResponse<ServiceItem>>(
      `/doctors/me/services/${id}`,
      payload,
    );
    return data.data;
  },

  async deleteOwnService(
    id: number,
  ): Promise<{ id: number; deleted: boolean; deactivated: boolean; message?: string }> {
    const { data } = await apiClient.delete<
      ApiResponse<{ id: number; deleted: boolean; deactivated: boolean; message?: string }>
    >(`/doctors/me/services/${id}`);
    return data.data;
  },

  async listOwnSlots(params: { status?: SlotStatus } = {}): Promise<AvailabilitySlot[]> {
    const { data } = await apiClient.get<ApiResponse<AvailabilitySlot[]>>('/doctors/me/slots', {
      params: cleanParams(params),
    });
    return data.data;
  },

  async createOwnSlot(payload: { startTime: string; endTime: string }): Promise<AvailabilitySlot> {
    const { data } = await apiClient.post<ApiResponse<AvailabilitySlot>>(
      '/doctors/me/slots',
      payload,
    );
    return data.data;
  },

  async bulkCreateOwnSlots(payload: {
    windowStart: string;
    windowEnd: string;
    slotDurationMinutes: number;
    skipOverlaps: boolean;
  }): Promise<{ created: AvailabilitySlot[]; createdCount: number; skippedCount: number }> {
    const { data } = await apiClient.post<
      ApiResponse<{ created: AvailabilitySlot[]; createdCount: number; skippedCount: number }>
    >('/doctors/me/slots/bulk', payload);
    return data.data;
  },

  async updateOwnSlot(
    id: number,
    payload: { status?: 'available' | 'blocked'; startTime?: string; endTime?: string },
  ): Promise<AvailabilitySlot> {
    const { data } = await apiClient.patch<ApiResponse<AvailabilitySlot>>(
      `/doctors/me/slots/${id}`,
      payload,
    );
    return data.data;
  },

  async deleteOwnSlot(id: number): Promise<{ id: number; deleted: boolean; blocked: boolean }> {
    const { data } = await apiClient.delete<
      ApiResponse<{ id: number; deleted: boolean; blocked: boolean }>
    >(`/doctors/me/slots/${id}`);
    return data.data;
  },
};

export const servicesApi = {
  async searchPublic(params: {
    q?: string;
    specialtyId?: number;
    mode?: ServiceConsultationMode;
    minFee?: number;
    maxFee?: number;
    sort?: 'fee_asc' | 'fee_desc' | 'newest';
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<PublicServiceItem>> {
    const { data } = await apiClient.get<ApiResponse<PublicServiceItem[]>>('/services', {
      params: cleanParams(params),
    });
    return { items: data.data, meta: data.meta! };
  },
};

export const appointmentsApi = {
  async book(payload: {
    serviceId: number;
    availabilitySlotId: number;
    consultationMode: AppointmentConsultationMode;
    patientNotes?: string | null;
  }): Promise<AppointmentDetail> {
    const { data } = await apiClient.post<ApiResponse<AppointmentDetail>>('/appointments', payload);
    return data.data;
  },

  async list(params: {
    status?: AppointmentStatus;
    timeframe?: 'upcoming' | 'past';
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<AppointmentDetail>> {
    const { data } = await apiClient.get<ApiResponse<AppointmentDetail[]>>('/appointments', {
      params: cleanParams(params),
    });
    return { items: data.data, meta: data.meta! };
  },

  async updateStatus(
    id: number,
    payload: { status: 'confirmed' | 'completed'; meetingLink?: string | null },
  ): Promise<AppointmentDetail> {
    const { data } = await apiClient.patch<ApiResponse<AppointmentDetail>>(
      `/appointments/${id}/status`,
      payload,
    );
    return data.data;
  },

  async cancel(id: number, payload: { cancellationReason?: string }): Promise<AppointmentDetail> {
    const { data } = await apiClient.patch<ApiResponse<AppointmentDetail>>(
      `/appointments/${id}/cancel`,
      payload,
    );
    return data.data;
  },
};

export const adminApi = {
  async getOverview(): Promise<AdminOverview> {
    const { data } = await apiClient.get<ApiResponse<AdminOverview>>('/admin/overview');
    return data.data;
  },

  async listDoctors(params: {
    verificationStatus?: VerificationStatus;
    q?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<AdminDoctorRow>> {
    const { data } = await apiClient.get<ApiResponse<AdminDoctorRow[]>>('/admin/doctors', {
      params: cleanParams(params),
    });
    return { items: data.data, meta: data.meta! };
  },

  async updateDoctorVerification(
    id: number,
    verificationStatus: VerificationStatus,
  ): Promise<OwnDoctorProfile> {
    const { data } = await apiClient.patch<ApiResponse<OwnDoctorProfile>>(
      `/admin/doctors/${id}/verification`,
      { verificationStatus },
    );
    return data.data;
  },

  async listUsers(params: {
    role?: UserRole;
    isActive?: boolean;
    q?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<User>> {
    const { data } = await apiClient.get<ApiResponse<User[]>>('/admin/users', {
      params: cleanParams(params),
    });
    return { items: data.data, meta: data.meta! };
  },

  async updateUserStatus(id: number, isActive: boolean): Promise<User> {
    const { data } = await apiClient.patch<ApiResponse<User>>(`/admin/users/${id}/status`, {
      isActive,
    });
    return data.data;
  },
};
