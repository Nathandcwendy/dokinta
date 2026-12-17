/**
 * Public Dokinta landing page featuring quick doctor search, specialty chips,
 * live verified doctor highlights, and clear onboarding steps.
 */
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  Video,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { doctorsApi, specialtiesApi } from '../../api/endpoints';
import { Badge, Button, Card, Input, LoadingSkeleton, Select } from '../../components/ui/Primitives';
import { formatFee } from '../../utils/format';

export function LandingPage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [specialtyId, setSpecialtyId] = useState('');
  const [mode, setMode] = useState('');

  const specialtiesQuery = useQuery({
    queryKey: ['specialties'],
    queryFn: specialtiesApi.list,
  });

  const featuredDoctorsQuery = useQuery({
    queryKey: ['doctors', 'featured'],
    queryFn: () => doctorsApi.searchPublic({ limit: 3, sort: 'experience_desc' }),
  });

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('q', keyword.trim());
    if (specialtyId) params.set('specialtyId', specialtyId);
    if (mode) params.set('mode', mode);
    navigate(`/doctors${params.toString() ? `?${params.toString()}` : ''}`);
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-primary/15 via-background to-background">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Badge tone="primary" className="mb-4">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified Doctors · Zero Double-Booking
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              Book trusted doctor consultations in minutes.
            </h1>
            <p className="mt-4 text-base text-muted-foreground sm:text-lg">
              Discover admin-verified specialists, compare transparent consultation fees, and lock
              in real-time in-person or online appointment slots without scheduling conflicts.
            </p>
          </div>

          <Card className="mx-auto mt-10 max-w-4xl p-4 shadow-md sm:p-5">
            <form onSubmit={handleSearch} className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label htmlFor="hero-q" className="sr-only">
                  Search doctor, clinic, or consultation service
                </label>
                <Input
                  id="hero-q"
                  placeholder="Doctor name, clinic, or service..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="hero-spec" className="sr-only">
                  Specialty
                </label>
                <Select
                  id="hero-spec"
                  value={specialtyId}
                  onChange={(e) => setSpecialtyId(e.target.value)}
                >
                  <option value="">All Specialties</option>
                  {specialtiesQuery.data?.map((spec) => (
                    <option key={spec.id} value={spec.id}>
                      {spec.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="hero-mode" className="sr-only">
                  Consultation Mode
                </label>
                <Select id="hero-mode" value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="">Any Mode</option>
                  <option value="in_person">In-Person</option>
                  <option value="online">Online</option>
                </Select>
              </div>

              <div className="sm:col-span-2">
                <Button type="submit" className="w-full">
                  <Search className="h-4 w-4" />
                  Search
                </Button>
              </div>
            </form>
          </Card>

          {/* Popular Specialties */}
          {specialtiesQuery.data && specialtiesQuery.data.length > 0 && (
            <div className="mx-auto mt-6 flex max-w-4xl flex-wrap items-center justify-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">Popular specialties:</span>
              {specialtiesQuery.data.slice(0, 6).map((spec) => (
                <Link
                  key={spec.id}
                  to={`/doctors?specialtyId=${spec.id}`}
                  className="rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-ring hover:bg-primary/15"
                >
                  {spec.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Value Props */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20 text-foreground">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold">Admin-Verified Credentials</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Every doctor profile is reviewed and verified against their medical license before
              appearing in patient search results.
            </p>
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20 text-foreground">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold">Conflict-Free Live Slots</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Transactional slot locking guarantees your chosen consultation window cannot be
              double-booked by another patient.
            </p>
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20 text-foreground">
              <Video className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold">In-Person or Online Care</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Filter by clinic location or telehealth services, see exact consultation fees upfront,
              and manage bookings from one dashboard.
            </p>
          </Card>
        </div>
      </section>

      {/* Featured Verified Doctors */}
      <section className="border-t border-border bg-card/40 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Featured Verified Doctors</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Experienced specialists currently accepting consultation requests.
              </p>
            </div>
            <Link to="/doctors">
              <Button variant="outline" size="sm">
                View all doctors
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          {featuredDoctorsQuery.isLoading ? (
            <LoadingSkeleton rows={2} />
          ) : featuredDoctorsQuery.data && featuredDoctorsQuery.data.items.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-3">
              {featuredDoctorsQuery.data.items.map((doc) => (
                <Card key={doc.id} className="flex flex-col justify-between p-6">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-semibold">{doc.fullName}</h3>
                        <p className="text-xs text-muted-foreground">{doc.qualifications}</p>
                      </div>
                      <Badge tone="emerald">Verified</Badge>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {doc.specialties.map((s) => (
                        <Badge key={s.id} tone="primary">
                          {s.name}
                        </Badge>
                      ))}
                    </div>

                    <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
                      {doc.city && (
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5" />
                          <span>
                            {doc.clinicName ? `${doc.clinicName}, ` : ''}
                            {doc.city}
                          </span>
                        </p>
                      )}
                      <p className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        <span>
                          {doc.yearsOfExperience} yrs experience · {doc.upcomingSlotCount} open{' '}
                          {doc.upcomingSlotCount === 1 ? 'slot' : 'slots'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Starting from</p>
                      <p className="text-sm font-bold text-foreground">
                        {formatFee(doc.minFee, doc.currency ?? 'NGN')}
                      </p>
                    </div>
                    <Link to={`/doctors/${doc.id}`}>
                      <Button size="sm">Book Now</Button>
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-8 text-center text-sm text-muted-foreground">
              Connect your MySQL backend and run the seed script to showcase verified doctors here.
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}
