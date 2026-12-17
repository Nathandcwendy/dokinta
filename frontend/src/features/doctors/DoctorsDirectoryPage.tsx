/**
 * Public searchable & filterable directory of verified doctors (`/doctors`).
 * Syncs query parameters with URL search params for shareable filtered views.
 */
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, Filter, MapPin, RotateCcw, Search, Stethoscope } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { getErrorMessage } from '../../api/client';
import { doctorsApi, specialtiesApi } from '../../api/endpoints';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSkeleton,
  Pagination,
  Select,
} from '../../components/ui/Primitives';
import { type ServiceConsultationMode } from '../../types/api';
import { formatFee } from '../../utils/format';

export function DoctorsDirectoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get('q') ?? '';
  const specialtyId = searchParams.get('specialtyId') ? Number(searchParams.get('specialtyId')) : undefined;
  const city = searchParams.get('city') ?? '';
  const mode = (searchParams.get('mode') || undefined) as ServiceConsultationMode | undefined;
  const minFee = searchParams.get('minFee') ? Number(searchParams.get('minFee')) : undefined;
  const maxFee = searchParams.get('maxFee') ? Number(searchParams.get('maxFee')) : undefined;
  const availableOnly = searchParams.get('availableOnly') === 'true';
  const sort = (searchParams.get('sort') || 'experience_desc') as
    | 'fee_asc'
    | 'fee_desc'
    | 'experience_desc'
    | 'newest';
  const page = Number(searchParams.get('page') || 1);

  const specialtiesQuery = useQuery({
    queryKey: ['specialties'],
    queryFn: specialtiesApi.list,
  });

  const doctorsQuery = useQuery({
    queryKey: ['doctors', { q, specialtyId, city, mode, minFee, maxFee, availableOnly, sort, page }],
    queryFn: () =>
      doctorsApi.searchPublic({
        q: q || undefined,
        specialtyId,
        city: city || undefined,
        mode,
        minFee,
        maxFee,
        availableOnly: availableOnly || undefined,
        sort,
        page,
        limit: 9,
      }),
  });

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== 'page') {
      next.set('page', '1');
    }
    setSearchParams(next);
  }

  function clearFilters() {
    setSearchParams(new URLSearchParams());
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Find a Verified Doctor</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Filter by specialty, city, consultation mode, fee range, and live slot availability.
          </p>
        </div>
        <Link to="/services" className="text-sm font-medium text-foreground underline underline-offset-4">
          Or browse by consultation service →
        </Link>
      </div>

      {/* Filter Bar */}
      <Card className="mb-6 p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Filter className="h-3.5 w-3.5" />
            Search & Filters
          </span>
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-q" className="mb-1 block text-xs font-medium text-muted-foreground">
              Keyword
            </label>
            <Input
              id="filter-q"
              placeholder="Doctor, clinic, or service"
              value={q}
              onChange={(e) => updateParam('q', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="filter-spec" className="mb-1 block text-xs font-medium text-muted-foreground">
              Specialty
            </label>
            <Select
              id="filter-spec"
              value={specialtyId ?? ''}
              onChange={(e) => updateParam('specialtyId', e.target.value)}
            >
              <option value="">All Specialties</option>
              {specialtiesQuery.data?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label htmlFor="filter-city" className="mb-1 block text-xs font-medium text-muted-foreground">
              City
            </label>
            <Input
              id="filter-city"
              placeholder="e.g. Lagos, Abuja"
              value={city}
              onChange={(e) => updateParam('city', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="filter-mode" className="mb-1 block text-xs font-medium text-muted-foreground">
              Consultation Mode
            </label>
            <Select
              id="filter-mode"
              value={mode ?? ''}
              onChange={(e) => updateParam('mode', e.target.value)}
            >
              <option value="">Any Mode</option>
              <option value="in_person">In-Person</option>
              <option value="online">Online</option>
              <option value="both">Offers Both</option>
            </Select>
          </div>

          <div>
            <label htmlFor="filter-min-fee" className="mb-1 block text-xs font-medium text-muted-foreground">
              Min Fee (NGN)
            </label>
            <Input
              id="filter-min-fee"
              type="number"
              min={0}
              placeholder="0"
              value={minFee ?? ''}
              onChange={(e) => updateParam('minFee', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="filter-max-fee" className="mb-1 block text-xs font-medium text-muted-foreground">
              Max Fee (NGN)
            </label>
            <Input
              id="filter-max-fee"
              type="number"
              min={0}
              placeholder="50000"
              value={maxFee ?? ''}
              onChange={(e) => updateParam('maxFee', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="filter-sort" className="mb-1 block text-xs font-medium text-muted-foreground">
              Sort By
            </label>
            <Select
              id="filter-sort"
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
            >
              <option value="experience_desc">Most Experienced</option>
              <option value="fee_asc">Lowest Fee First</option>
              <option value="fee_desc">Highest Fee First</option>
              <option value="newest">Newest Doctors</option>
            </Select>
          </div>

          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => updateParam('availableOnly', e.target.checked ? 'true' : '')}
                className="h-4 w-4 rounded border-border accent-primary"
              />
              <span>With open slots only</span>
            </label>
          </div>
        </div>
      </Card>

      {/* Results */}
      {doctorsQuery.isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : doctorsQuery.isError ? (
        <Alert
          variant="error"
          title="Could not load doctors"
          message={getErrorMessage(doctorsQuery.error)}
          action={
            <Button variant="outline" size="sm" onClick={() => doctorsQuery.refetch()}>
              Retry
            </Button>
          }
        />
      ) : doctorsQuery.data && doctorsQuery.data.items.length > 0 ? (
        <>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {doctorsQuery.data.items.map((doc) => (
              <Card key={doc.id} className="flex flex-col justify-between p-5 transition-shadow hover:shadow-sm">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-semibold leading-snug">{doc.fullName}</h2>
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

                  {doc.bio && (
                    <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">{doc.bio}</p>
                  )}

                  <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
                    {(doc.clinicName || doc.city) && (
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {[doc.clinicName, doc.city].filter(Boolean).join(', ')}
                        </span>
                      </p>
                    )}
                    <p className="flex items-center gap-1.5">
                      <CalendarCheck className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {doc.upcomingSlotCount > 0
                          ? `${doc.upcomingSlotCount} upcoming available ${doc.upcomingSlotCount === 1 ? 'slot' : 'slots'}`
                          : 'No open slots right now'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Consultation fee</p>
                    <p className="text-sm font-bold">
                      {doc.minFee
                        ? doc.maxFee && doc.maxFee !== doc.minFee
                          ? `${formatFee(doc.minFee, doc.currency ?? 'NGN')} – ${formatFee(doc.maxFee, doc.currency ?? 'NGN')}`
                          : formatFee(doc.minFee, doc.currency ?? 'NGN')
                        : 'Contact clinic'}
                    </p>
                  </div>
                  <Link to={`/doctors/${doc.id}`}>
                    <Button size="sm">View & Book</Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>

          <Pagination
            meta={doctorsQuery.data.meta}
            onPageChange={(nextPage) => updateParam('page', String(nextPage))}
          />
        </>
      ) : (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No matching doctors found"
          description="Try widening your specialty, city, or fee filters—or uncheck 'With open slots only'."
          action={
            <Button variant="secondary" onClick={clearFilters}>
              <Stethoscope className="h-4 w-4" />
              Show All Verified Doctors
            </Button>
          }
        />
      )}
    </div>
  );
}
