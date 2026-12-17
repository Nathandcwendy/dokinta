/**
 * Admin platform overview dashboard (`/admin/dashboard`) showcasing SQL-aggregated KPIs (ADR-008).
 */
import { useQuery } from '@tanstack/react-query';
import { BriefcaseMedical, CalendarCheck2, ShieldAlert, ShieldCheck, Users, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../../api/client';
import { adminApi } from '../../api/endpoints';
import { Alert, Button, Card, LoadingSkeleton } from '../../components/ui/Primitives';
import { formatFee } from '../../utils/format';

export function AdminDashboardPage() {
  const overviewQuery = useQuery({
    queryKey: ['admin-overview'],
    queryFn: adminApi.getOverview,
  });

  if (overviewQuery.isLoading) {
    return <LoadingSkeleton rows={4} />;
  }

  if (overviewQuery.isError) {
    return (
      <Alert
        variant="error"
        title="Could not load platform overview"
        message={getErrorMessage(overviewQuery.error)}
        action={
          <Button variant="outline" size="sm" onClick={() => overviewQuery.refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  const data = overviewQuery.data!;

  const cards = [
    {
      label: 'Total Users',
      value: data.users.total,
      sub: `${data.users.patients} ${data.users.patients === 1 ? 'patient' : 'patients'} · ${data.users.doctors} ${data.users.doctors === 1 ? 'doctor' : 'doctors'}`,
      icon: Users,
    },
    {
      label: 'Pending Doctor Reviews',
      value: data.doctors.pending,
      sub: `${data.doctors.verified} verified · ${data.doctors.suspended} suspended`,
      icon: ShieldAlert,
    },
    {
      label: 'Verified Doctors',
      value: data.doctors.verified,
      sub: `${data.doctors.totalProfiles} total profiles`,
      icon: ShieldCheck,
    },
    {
      label: 'Total Appointments',
      value: data.appointments.total,
      sub: `${data.appointments.pending} pending · ${data.appointments.confirmed} confirmed · ${data.appointments.completed} completed`,
      icon: CalendarCheck2,
    },
    {
      label: 'Completed Fee Volume',
      value: formatFee(data.appointments.completedFeeVolume),
      sub: `Avg booking fee: ${formatFee(data.appointments.averageBookingFee)}`,
      icon: Wallet,
    },
    {
      label: 'Catalog Coverage',
      value: `${data.catalog.specialtiesCount} specialties`,
      sub: `${data.catalog.activeServicesCount} active consultation services`,
      icon: BriefcaseMedical,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin Platform Overview</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Real-time SQL-aggregated platform health, verification queue, and booking activity.
          </p>
        </div>
        <Link to="/admin/doctors">
          <Button size="sm">Review Doctor Queue ({data.doctors.pending})</Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">{item.label}</span>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight">{item.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{item.sub}</p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
