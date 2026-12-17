/**
 * Shared TypeScript DTOs mirroring Dokinta's `/api/v1` REST API contract (ADR-014, ADR-015).
 */

export type UserRole = 'patient' | 'doctor' | 'admin';
export type VerificationStatus = 'pending' | 'verified' | 'suspended';
export type ServiceConsultationMode = 'in_person' | 'online' | 'both';
export type AppointmentConsultationMode = 'in_person' | 'online';
export type SlotStatus = 'available' | 'booked' | 'blocked';
export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}

export interface Specialty {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  createdAt?: string;
}

export interface ProviderProfileSummary {
  id: number;
  licenseNumber: string;
  verificationStatus: VerificationStatus;
  clinicName: string | null;
  city: string | null;
}

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  providerProfile?: ProviderProfileSummary | null;
}

export interface AuthResult {
  user: User;
  token: string;
}

export interface DoctorCard {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  phone: string | null;
  licenseNumber: string;
  qualifications: string;
  yearsOfExperience: number;
  bio: string | null;
  clinicName: string | null;
  clinicAddress: string | null;
  city: string | null;
  verificationStatus: VerificationStatus;
  specialties: Array<{ id: number; name: string; slug: string }>;
  minFee: string | null;
  maxFee: string | null;
  currency: string | null;
  upcomingSlotCount: number;
  createdAt: string;
}

export interface ServiceItem {
  id: number;
  providerProfileId: number;
  title: string;
  description: string | null;
  durationMinutes: number;
  feeAmount: string;
  currency: string;
  consultationMode: ServiceConsultationMode;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface PublicServiceItem extends ServiceItem {
  doctorName: string;
  clinicName: string | null;
  city: string | null;
}

export interface AvailabilitySlot {
  id: number;
  providerProfileId: number;
  startTime: string;
  endTime: string;
  status: SlotStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface DoctorDetail {
  id: number;
  userId: number;
  fullName: string;
  phone: string | null;
  licenseNumber: string;
  qualifications: string;
  yearsOfExperience: number;
  bio: string | null;
  clinicName: string | null;
  clinicAddress: string | null;
  city: string | null;
  verificationStatus: VerificationStatus;
  specialties: Array<{ id: number; name: string; slug: string }>;
  services: ServiceItem[];
  upcomingSlots: AvailabilitySlot[];
}

export interface OwnDoctorProfile {
  id: number;
  userId: number;
  licenseNumber: string;
  qualifications: string;
  yearsOfExperience: number;
  bio: string | null;
  clinicName: string | null;
  clinicAddress: string | null;
  city: string | null;
  verificationStatus: VerificationStatus;
  verifiedAt: string | null;
  specialties: Array<{ id: number; name: string; slug: string }>;
}

export interface DoctorDashboardMetrics {
  verificationStatus: VerificationStatus;
  totalAppointments: number;
  upcomingAppointments: number;
  pendingRequests: number;
  confirmedAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  completedRevenue: string;
  averageConsultationFee: string;
  openUpcomingSlots: number;
  activeServicesCount: number;
}

export interface AppointmentDetail {
  id: number;
  patientId: number;
  providerProfileId: number;
  serviceId: number;
  availabilitySlotId: number;
  consultationMode: AppointmentConsultationMode;
  startTime: string;
  endTime: string;
  feeAmount: string;
  currency: string;
  status: AppointmentStatus;
  patientNotes: string | null;
  meetingLink: string | null;
  cancellationReason: string | null;
  cancelledBy: number | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  patient: {
    id: number;
    fullName: string;
    email: string;
    phone: string | null;
  };
  doctor: {
    profileId: number;
    userId: number;
    fullName: string;
    clinicName: string | null;
    clinicAddress: string | null;
    city: string | null;
  };
  service: {
    id: number;
    title: string;
    durationMinutes: number;
  };
}

export interface AdminOverview {
  users: {
    total: number;
    patients: number;
    doctors: number;
    admins: number;
    inactive: number;
  };
  doctors: {
    totalProfiles: number;
    pending: number;
    verified: number;
    suspended: number;
  };
  appointments: {
    total: number;
    pending: number;
    confirmed: number;
    completed: number;
    cancelled: number;
    completedFeeVolume: string;
    averageBookingFee: string;
  };
  catalog: {
    specialtiesCount: number;
    activeServicesCount: number;
  };
}

export interface AdminDoctorRow {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  phone: string | null;
  userIsActive: boolean;
  licenseNumber: string;
  qualifications: string;
  yearsOfExperience: number;
  clinicName: string | null;
  city: string | null;
  verificationStatus: VerificationStatus;
  verifiedAt: string | null;
  createdAt: string;
  specialties: Array<{ id: number; name: string; slug: string }>;
}
