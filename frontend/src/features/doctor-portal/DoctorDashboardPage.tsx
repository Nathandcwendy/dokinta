/**
 * Doctor portal overview dashboard (`/doctor/dashboard`) displaying SQL-aggregated KPIs
 * and current Admin verification status.
 */
import { useQuery } from '@tanstack/react-query';
import { BriefcaseMedical, CalendarCheck2, CalendarClock, CheckCircle2, Clock, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ApiClientError, getErrorMessage } from '../../api/client';
import { doctorsApi } from '../../api/endpoints';
import { Alert, Button, Card, LoadingSkeleton, StatusBadge } from '../../components/ui/Primitives';
import { formatFee } from '../../utils/format';

export function DoctorDashboardPage() {
  const dashboardQuery = useQuery({
    queryKey: ['doctor-dashboard'],
    queryFn: doctorsApi.getOwnDashboard,
    retry: false,
  });

  if (dashboardQuery.isLoading) {
    return <LoadingSkeleton rows={4} />;
  }

  if (dashboardQuery.isError) {
    const err = dashboardQuery.error;
    if (err instanceof ApiClientError && err.code === 'DOCTOR_PROFILE_REQUIRED') {
      return (
        <Alert
          variant="warning"
          title="Complete your Doctor Profile first"
          message="Submit your medical license, qualifications, clinic details, and specialties so Admin can verify your account and patients can book with you."
          action={
            <Link to="/doctor/profile">
              <Button size="sm">Complete Profile</Button>
            </Link>
          }
        />
      );
    }

    return (
      <Alert
        variant="error"
        title="Could not load dashboard metrics"
        message={getErrorMessage(err)}
        action={
          <Button variant="outline" size="sm" onClick={() => dashboardQuery.refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  const m = dashboardQuery.data!;

  const kpis = [
    { label: 'Upcoming Bookings', value: m.upcomingAppointments, icon: CalendarCheck2 },
    { label: 'Pending Requests', value: m.pendingRequests, icon: Clock },
    { label: 'Completed Visits', value: m.completedAppointments, icon: CheckCircle2 },
    { label: 'Completed Revenue', value: formatFee(m.completedRevenue), icon: Wallet },
    { label: 'Open Future Slots', value: m.openUpcomingSlots, icon: CalendarClock },
    { label: 'Active Services', value: m.activeServicesCount, icon: BriefcaseMedical },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Doctor Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Live consultation metrics, schedule readiness, and verification status.
          </p>
        </div>
        <StatusBadge status={m.verificationStatus} />
      </div>

      {m.verificationStatus === 'pending' && (
        <Alert
          variant="warning"
          title="Verification Pending"
          message="Your profile is awaiting Admin review. While pending, you can prepare your consultation services and availability slots; patients will see you once verified."
        />
      )}
      {m.verificationStatus === 'suspended' && (
        <Alert
          variant="error"
          title="Profile Suspended"
          message="Your doctor profile is currently hidden from public discovery. Please contact a Dokinta administrator."
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">{item.label}</span>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight">{item.value}</p>
            </Card>
          );
        })}
      </div>

      <Card className="p-6">
        <h2 className="text-base font-semibold">Quick Actions</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link to="/doctor/appointments">
            <Button size="sm">Review Incoming Appointments</Button>
          </Link>
          <Link to="/doctor/slots">
            <Button variant="secondary" size="sm">
              Generate Availability Slots
            </Button>
          </Link>
          <Link to="/doctor/services">
            <Button variant="outline" size="sm">
              Manage Consultation Services
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
