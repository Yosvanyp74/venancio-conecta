'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, MapPin, Clock, Briefcase, DollarSign, Building2, Globe,
  Share2, CheckCircle,
} from 'lucide-react';
import { jobsApi } from '@/lib/api/jobs';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { formatRelativeDate, formatPrice } from '@/lib/utils/format';
import { useAuthStore } from '@/lib/store/authStore';
import type { Job } from '@/types';

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [applied, setApplied] = useState(false);
  const [applyLoading, setApplyLoading] = useState(false);

  useEffect(() => {
    async function fetchJob() {
      try {
        const data = await jobsApi.getById(params.id as string);
        setJob(data);
      } catch {
        router.push('/jobs');
      } finally {
        setLoading(false);
      }
    }
    fetchJob();
  }, [params.id, router]);

  const handleApply = async () => {
    if (!user) return router.push('/login');
    setApplyLoading(true);
    try {
      await jobsApi.apply(job!.id, {});
      setApplied(true);
    } catch {}
    setApplyLoading(false);
  };

  if (loading) {
    return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  }

  if (!job) return null;

  const jobTypeLabels: Record<string, string> = {
    FULL_TIME: 'Tiempo completo',
    PART_TIME: 'Medio tiempo',
    CONTRACT: 'Contrato',
    FREELANCE: 'Freelance',
    INTERNSHIP: 'Pasantía',
    TEMPORARY: 'Temporal',
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        onClick={() => router.back()}
        className="mb-4 flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" /> Volver
      </button>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Header */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <div className="flex items-start gap-4">
              {job.business && (
                <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl bg-primary-100 text-xl font-bold text-primary-600">
                  {job.business.name.charAt(0)}
                </div>
              )}
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-900">{job.title}</h1>
                {job.business && (
                  <Link href={`/businesses/${job.business.id}`} className="text-sm text-primary-600 hover:underline">
                    {job.business.name}
                  </Link>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {job.type && (
                    <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
                      {jobTypeLabels[job.type] || job.type}
                    </span>
                  )}
                  {job.isRemote && (
                    <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                      Remoto
                    </span>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-500">
                  {job.city && (
                    <span className="flex items-center gap-1">
                      <MapPin className="h-4 w-4" /> {job.city}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4" /> {formatRelativeDate(job.createdAt)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">Descripción del puesto</h2>
            <div className="mt-3 whitespace-pre-line text-gray-600">{job.description}</div>
          </div>

          {/* Additional Info */}
          {job.salary && (
            <div className="rounded-xl bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900">Información salarial</h2>
              <div className="mt-3 whitespace-pre-line text-gray-600">{job.salary}</div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Salary */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-gray-900">Salario</h3>
            <div className="mt-2 flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-gray-400" />
              <span className="text-xl font-bold text-primary-600">
                {job.salaryMin && job.salaryMax
                  ? `${formatPrice(job.salaryMin)} - ${formatPrice(job.salaryMax)}`
                  : job.salaryMin
                  ? `Desde ${formatPrice(job.salaryMin)}`
                  : 'A convenir'}
              </span>
            </div>
          </div>

          {/* Apply */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            {applied ? (
              <div className="flex items-center justify-center gap-2 rounded-lg bg-green-50 py-3 text-sm font-medium text-green-700">
                <CheckCircle className="h-4 w-4" /> Aplicación enviada
              </div>
            ) : (
              <button
                onClick={handleApply}
                disabled={applyLoading}
                className="btn-primary w-full py-2.5"
              >
                {applyLoading ? 'Enviando...' : 'Aplicar ahora'}
              </button>
            )}
            <button className="btn-secondary mt-3 w-full flex items-center justify-center gap-2">
              <Share2 className="h-4 w-4" /> Compartir
            </button>
          </div>

          {/* Company */}
          {job.business && (
            <div className="rounded-xl bg-white p-6 shadow-sm">
              <h3 className="text-sm font-medium text-gray-500">Empresa</h3>
              <div className="mt-3">
                <Link
                  href={`/businesses/${job.business.id}`}
                  className="flex items-center gap-3 hover:bg-gray-50 -m-2 p-2 rounded-lg transition"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 text-sm font-bold text-primary-600">
                    {job.business.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{job.business.name}</p>
                  </div>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
