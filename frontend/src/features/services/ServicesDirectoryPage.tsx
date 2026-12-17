/**
 * Public consultation services catalog (`/services`) allowing patients to compare services & fees directly.
 */
import { useQuery } from '@tanstack/react-query';
import { BriefcaseMedical, Clock, MapPin, RotateCcw } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { getErrorMessage } from '../../api/client';
import { servicesApi, specialtiesApi } from '../../api/endpoints';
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
import { formatConsultationMode, formatFee } from '../../utils/format';

export function ServicesDirectoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get('q') ?? '';
  const specialtyId = searchParams.get('specialtyId')
    ? Number(searchParams.get('specialtyId'))
    : undefined;
  const mode = (searchParams.get('mode') || undefined) as ServiceConsultationMode | undefined;
  const maxFee = searchParams.get('maxFee') ? Number(searchParams.get('maxFee')) : undefined;
  const sort = (searchParams.get('sort') || 'fee_asc') as 'fee_asc' | 'fee_desc' | 'newest';
  const page = Number(searchParams.get('page') || 1);

  const specialtiesQuery = useQuery({
    queryKey: ['specialties'],
    queryFn: specialtiesApi.list,
  });

  const servicesQuery = useQuery({
    queryKey: ['public-services', { q, specialtyId, mode, maxFee, sort, page }],
    queryFn: () =>
      servicesApi.searchPublic({
        q: q || undefined,
        specialtyId,
        mode,
        maxFee,
        sort,
        page,
        limit: 9,
      }),
  });

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Consultation Services</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Compare transparent medical consultation packages offered by verified doctors.
          </p>
        </div>
        <Link to="/doctors" className="text-sm font-medium text-foreground underline underline-offset-4">
          Browse by doctor profile →
        </Link>
      </div>

      <Card className="mb-6 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input
            placeholder="Search service or doctor..."
            aria-label="Search service or doctor"
            value={q}
            onChange={(e) => updateParam('q', e.target.value)}
          />
          <Select
            aria-label="Filter by specialty"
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
          <Select
            aria-label="Filter by consultation mode"
            value={mode ?? ''}
            onChange={(e) => updateParam('mode', e.target.value)}
          >
            <option value="">Any Mode</option>
            <option value="in_person">In-Person</option>
            <option value="online">Online</option>
            <option value="both">Both Modes</option>
          </Select>
          <Input
            type="number"
            min={0}
            aria-label="Maximum consultation fee"
            placeholder="Max fee (NGN)"
            value={maxFee ?? ''}
            onChange={(e) => updateParam('maxFee', e.target.value)}
          />
          <div className="flex gap-2">
            <Select
              aria-label="Sort services"
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
            >
              <option value="fee_asc">Fee: Low to High</option>
              <option value="fee_desc">Fee: High to Low</option>
              <option value="newest">Newest</option>
            </Select>
            <Button
              variant="outline"
              size="md"
              aria-label="Reset filters"
              onClick={() => setSearchParams(new URLSearchParams())}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      {servicesQuery.isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : servicesQuery.isError ? (
        <Alert
          variant="error"
          title="Unable to load services"
          message={getErrorMessage(servicesQuery.error)}
          action={
            <Button variant="outline" size="sm" onClick={() => servicesQuery.refetch()}>
              Retry
            </Button>
          }
        />
      ) : servicesQuery.data && servicesQuery.data.items.length > 0 ? (
        <>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {servicesQuery.data.items.map((svc) => (
              <Card key={svc.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-semibold">{svc.title}</h2>
                    <Badge tone="primary">{formatConsultationMode(svc.consultationMode)}</Badge>
                  </div>
                  <p className="mt-1 text-xs font-medium text-muted-foreground">{svc.doctorName}</p>
                  {svc.description && (
                    <p className="mt-2.5 line-clamp-2 text-xs text-muted-foreground">
                      {svc.description}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {svc.durationMinutes} mins
                    </span>
                    {svc.city && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {svc.city}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                  <span className="text-base font-bold">{formatFee(svc.feeAmount, svc.currency)}</span>
                  <Link to={`/doctors/${svc.providerProfileId}?serviceId=${svc.id}`}>
                    <Button size="sm">Select Slot</Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>

          <Pagination
            meta={servicesQuery.data.meta}
            onPageChange={(nextPage) => updateParam('page', String(nextPage))}
          />
        </>
      ) : (
        <EmptyState
          icon={<BriefcaseMedical className="h-6 w-6" />}
          title="No consultation services found"
          description="Adjust your search or fee filters to view available services."
        />
      )}
    </div>
  );
}
