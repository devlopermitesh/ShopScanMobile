import { useEffect, useRef, useState } from 'react';
import { ApiError } from '@/api/client/api-error';
import { showAppToast } from '@/components/feedback/AppToast';
import {
  analyticsFiltersSchema,
  type AnalyticsFilters,
} from '@/features/analytics/schemas/analytics-filters.schema';
import { useVerifiedWorkspace } from '@/features/workspace/components/VerifiedWorkspaceContext';
import type { VerifiedWorkspace } from '@/features/workspace/types/access.types';
import { nativeFileRequestId, qrFiles } from '@/lib/native/qr-files';
import { getReport } from '../api/reports.api';
import { ReportFormatError, reportMediaType } from '../utils/report-csv';

type ExportJob = { id: string; controller: AbortController };

export function canExportReport(workspace?: VerifiedWorkspace) {
  return (
    !!workspace?.userId &&
    !!workspace.companyId &&
    workspace.details?.entitlements.hasAccess === true &&
    workspace.permissions.includes('reports:export')
  );
}

export function useReportExport(online: boolean) {
  const access = useVerifiedWorkspace();
  const files = qrFiles();
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState<string>();
  const active = useRef<ExportJob | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      const job = active.current;
      if (!job) return;
      job.controller.abort();
      files?.cancelSave(job.id);
    };
  }, [access, files]);

  const cancel = () => {
    const job = active.current;
    if (!job) return;
    job.controller.abort();
    files?.cancelSave(job.id);
  };

  const save = async (filters: AnalyticsFilters) => {
    if (
      active.current ||
      !online ||
      !access ||
      !canExportReport(access.workspace) ||
      !files?.canSaveFiles
    )
      return false;
    const validated = analyticsFiltersSchema.safeParse(filters);
    if (!validated.success) {
      setMessage('Choose a valid report date range.');
      return false;
    }
    const job = {
      id: nativeFileRequestId(),
      controller: new AbortController(),
    };
    active.current = job;
    setMessage(undefined);
    setRunning(true);
    try {
      const { body, filename } = await getReport(
        validated.data,
        access.getToken,
        job.controller.signal,
      );
      if (!mounted.current || job.controller.signal.aborted) return false;
      await files.saveFile(job.id, filename, reportMediaType, body);
      if (!mounted.current || job.controller.signal.aborted) return false;
      showAppToast({
        title: 'Report saved.',
        message: 'Downloads · StoreScan',
        tone: 'success',
      });
      return true;
    } catch (error) {
      if (!mounted.current || job.controller.signal.aborted) return false;
      const status = error instanceof ApiError ? error.status : undefined;
      if (status === 401 || status === 402) {
        access.reportDenial(status);
        return false;
      }
      setMessage(
        status === 403
          ? 'Report export is unavailable for your workspace role.'
          : error instanceof ReportFormatError
          ? error.message
          : 'Could not download or save the report. Try again.',
      );
      return false;
    } finally {
      active.current = null;
      if (mounted.current) setRunning(false);
    }
  };

  return { save, cancel, running, message };
}
