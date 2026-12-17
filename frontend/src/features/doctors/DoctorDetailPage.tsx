/**
 * Public verified doctor detail & live consultation booking page (`/doctors/:id`).
 * Groups upcoming slots by date, enforces service mode compatibility, and automatically
 * refreshes slots if another patient books a slot concurrently (`SLOT_ALREADY_BOOKED`).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Video,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ApiClientError, getErrorMessage } from '../../api/client';
import { appointmentsApi, doctorsApi } from '../../api/endpoints';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  FieldWrapper,
  LoadingSkeleton,
  Textarea,
} from '../../components/ui/Primitives';
import { useAuth } from '../../context/useAuth';
import {
  type AppointmentConsultationMode,
  type AppointmentDetail,
  type AvailabilitySlot,
} from '../../types/api';
import {
  formatConsultationMode,
  formatDateHeading,
  formatDateTime,
  formatFee,
  formatTimeRange,
} from '../../utils/format';

export function DoctorDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const doctorId = Number(id);
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<number | null>(null);
  const [consultationMode, setConsultationMode] = useState<AppointmentConsultationMode>('online');
  const [patientNotes, setPatientNotes] = useState('');
  const [bookedAppointment, setBookedAppointment] = useState<AppointmentDetail | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const doctorQuery = useQuery({
    queryKey: ['doctor', doctorId],
    queryFn: () => doctorsApi.getPublicById(doctorId),
    enabled: Number.isInteger(doctorId) && doctorId > 0,
  });

  const doctor = doctorQuery.data;

  // Pre-select the requested service (from `/services`) or the first active service.
  useEffect(() => {
    if (!doctor || doctor.services.length === 0) return;
    const requestedSvcId = Number(searchParams.get('serviceId'));
    const match = doctor.services.find((s) => s.id === requestedSvcId) ?? doctor.services[0];
    if (match && selectedServiceId === null) {
      setSelectedServiceId(match.id);
      setConsultationMode(match.consultationMode === 'in_person' ? 'in_person' : 'online');
    }
  }, [doctor, searchParams, selectedServiceId]);

  const selectedService = useMemo(
    () => doctor?.services.find((s) => s.id === selectedServiceId) ?? null,
    [doctor, selectedServiceId],
  );

  // Keep consultationMode synchronized with the selected service's supported modes.
  useEffect(() => {
    if (!selectedService) return;
    if (selectedService.consultationMode === 'in_person') {
      setConsultationMode('in_person');
    } else if (selectedService.consultationMode === 'online') {
      setConsultationMode('online');
    }
  }, [selectedService]);

  // Group available upcoming slots by local date heading for clean scanning.
  const groupedSlots = useMemo(() => {
    const groups = new Map<string, AvailabilitySlot[]>();
    for (const slot of doctor?.upcomingSlots ?? []) {
      const label = formatDateHeading(slot.startTime);
      const list = groups.get(label) ?? [];
      list.push(slot);
      groups.set(label, list);
    }
    return Array.from(groups.entries());
  }, [doctor]);

  const bookingMutation = useMutation({
    mutationFn: appointmentsApi.book,
    onSuccess: (created) => {
      setBookedAppointment(created);
      setBookingError(null);
      setSelectedSlotId(null);
      setPatientNotes('');
      void queryClient.invalidateQueries({ queryKey: ['doctor', doctorId] });
      void queryClient.invalidateQueries({ queryKey: ['appointments'] });
    },
    onError: (error) => {
      setBookingError(getErrorMessage(error));
      // If another patient locked this slot first, immediately refetch open slots.
      if (error instanceof ApiClientError && error.code === 'SLOT_ALREADY_BOOKED') {
        setSelectedSlotId(null);
        void queryClient.invalidateQueries({ queryKey: ['doctor', doctorId] });
      }
    },
  });

  function handleBook(event: FormEvent) {
    event.preventDefault();
    setBookingError(null);
    if (!selectedServiceId || !selectedSlotId) {
      setBookingError('Please choose both a consultation service and an available time slot.');
      return;
    }

    bookingMutation.mutate({
      serviceId: selectedServiceId,
      availabilitySlotId: selectedSlotId,
      consultationMode,
      patientNotes: patientNotes.trim() || undefined,
    });
  }

  if (doctorQuery.isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  if (doctorQuery.isError || !doctor) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Alert
          variant="error"
          title="Doctor profile unavailable"
          message={doctorQuery.error ? getErrorMessage(doctorQuery.error) : 'Doctor not found.'}
          action={
            <Link to="/doctors">
              <Button variant="outline" size="sm">
                Back to Directory
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/doctors"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to doctors directory
      </Link>

      {bookedAppointment && (
        <div className="mb-6">
          <Alert
            variant="success"
            title="Consultation request submitted!"
            message={`Your ${bookedAppointment.service.title} with ${bookedAppointment.doctor.fullName} is reserved for ${formatDateTime(bookedAppointment.startTime)} (Status: Pending confirmation).`}
            action={
              <Link to="/patient/appointments">
                <Button size="sm">View My Appointments</Button>
              </Link>
            }
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Doctor Bio, Credentials & Services */}
        <div className="space-y-6 lg:col-span-7">
          <Card className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">{doctor.fullName}</h1>
                <p className="mt-1 text-sm text-muted-foreground">{doctor.qualifications}</p>
              </div>
              <Badge tone="emerald">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified · {doctor.licenseNumber}
              </Badge>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {doctor.specialties.map((s) => (
                <Badge key={s.id} tone="primary">
                  {s.name}
                </Badge>
              ))}
            </div>

            {doctor.bio && (
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{doctor.bio}</p>
            )}

            <div className="mt-5 grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="font-medium">{doctor.clinicName || 'Medical Practice'}</p>
                  <p className="text-xs text-muted-foreground">
                    {[doctor.clinicAddress, doctor.city].filter(Boolean).join(', ') ||
                      'Online & Clinic'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="font-medium">{doctor.yearsOfExperience} Years Experience</p>
                  <p className="text-xs text-muted-foreground">
                    {doctor.upcomingSlots.length} open consultation slots available
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Select Service */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold">1. Select Consultation Service</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Fees are locked at the time of booking so there are no surprises.
            </p>

            {doctor.services.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No active services listed"
                  description="This doctor has not published active consultation services yet."
                />
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {doctor.services.map((svc) => {
                  const active = svc.id === selectedServiceId;
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => setSelectedServiceId(svc.id)}
                      className={`w-full rounded-xl border p-4 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-ring bg-primary/15 ring-2 ring-ring/40'
                          : 'border-border bg-background hover:bg-accent/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-foreground">{svc.title}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {svc.durationMinutes} mins · {formatConsultationMode(svc.consultationMode)}
                          </p>
                        </div>
                        <span className="text-base font-bold text-foreground">
                          {formatFee(svc.feeAmount, svc.currency)}
                        </span>
                      </div>
                      {svc.description && (
                        <p className="mt-2 text-xs text-muted-foreground">{svc.description}</p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column: Live Slot Picker & Booking Form */}
        <div className="lg:col-span-5">
          <Card className="sticky top-24 p-6">
            <h2 className="text-lg font-semibold">2. Choose an Available Slot</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Times are displayed in your local timezone. Slots are reserved atomically upon booking.
            </p>

            {bookingError && (
              <div className="mt-4">
                <Alert variant="error" message={bookingError} />
              </div>
            )}

            <form onSubmit={handleBook} className="mt-5 space-y-5">
              {groupedSlots.length === 0 ? (
                <EmptyState
                  icon={<CalendarClock className="h-5 w-5" />}
                  title="No open slots available"
                  description="Check back soon or browse other verified specialists."
                />
              ) : (
                <div className="max-h-72 space-y-4 overflow-y-auto pr-1">
                  {groupedSlots.map(([dateLabel, slots]) => (
                    <div key={dateLabel}>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {dateLabel}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {slots.map((slot) => {
                          const selected = slot.id === selectedSlotId;
                          return (
                            <button
                              key={slot.id}
                              type="button"
                              onClick={() => setSelectedSlotId(slot.id)}
                              className={`rounded-lg border px-3 py-2 text-xs font-medium transition-all cursor-pointer ${
                                selected
                                  ? 'border-ring bg-primary text-primary-foreground font-semibold shadow-2xs'
                                  : 'border-border bg-background text-foreground hover:border-ring hover:bg-accent'
                              }`}
                            >
                              {formatTimeRange(slot.startTime, slot.endTime)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Consultation Mode Picker */}
              {selectedService && (
                <div>
                  <span className="mb-1.5 block text-sm font-medium">Consultation Mode</span>
                  {selectedService.consultationMode === 'both' ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setConsultationMode('online')}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                          consultationMode === 'online'
                            ? 'border-ring bg-primary/15 font-semibold'
                            : 'border-border hover:bg-accent'
                        }`}
                      >
                        <Video className="h-3.5 w-3.5" />
                        Online Video
                      </button>
                      <button
                        type="button"
                        onClick={() => setConsultationMode('in_person')}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                          consultationMode === 'in_person'
                            ? 'border-ring bg-primary/15 font-semibold'
                            : 'border-border hover:bg-accent'
                        }`}
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        In-Person Clinic
                      </button>
                    </div>
                  ) : (
                    <Badge tone="primary">
                      {formatConsultationMode(selectedService.consultationMode)}
                    </Badge>
                  )}
                </div>
              )}

              <FieldWrapper
                id="booking-notes"
                label="Notes for the doctor"
                hint="Optional brief symptoms or reason for visit."
              >
                <Textarea
                  id="booking-notes"
                  placeholder="Share any context you'd like the doctor to know ahead of time..."
                  value={patientNotes}
                  onChange={(e) => setPatientNotes(e.target.value)}
                />
              </FieldWrapper>

              {!user ? (
                <Link to={`/login?redirect=${encodeURIComponent(`/doctors/${doctor.id}`)}`}>
                  <Button type="button" className="w-full" size="lg">
                    Sign in as Patient to Book
                  </Button>
                </Link>
              ) : user.role !== 'patient' ? (
                <Alert
                  variant="info"
                  message={`Signed in as ${user.role}. Only patient accounts can book consultations.`}
                />
              ) : (
                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={!selectedServiceId || !selectedSlotId}
                  isLoading={bookingMutation.isPending}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm Booking{' '}
                  {selectedService
                    ? `· ${formatFee(selectedService.feeAmount, selectedService.currency)}`
                    : ''}
                </Button>
              )}
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
