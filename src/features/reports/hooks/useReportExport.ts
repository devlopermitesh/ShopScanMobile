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

type ExportJob = { cancel: () => void };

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
      active.current?.cancel();
    };
  }, [access]);

  const cancel = () => active.current?.cancel();

  const save = async (filters: AnalyticsFilters) => {
    if (
      active.current ||
      !online ||
      !access ||
      access.signal.aborted ||
      !canExportReport(access.workspace) ||
      !files?.canSaveFiles
    )
      return false;
    const validated = analyticsFiltersSchema.safeParse(filters);
    if (!validated.success) {
      setMessage('Choose a valid report date range.');
      return false;
    }
    const id = nativeFileRequestId();
    const controller = new AbortController();
    const abort = () => {
      if (controller.signal.aborted) return;
      controller.abort();
      files.cancelSave(id);
    };
    access.signal.addEventListener('abort', abort, { once: true });
    active.current = { cancel: abort };
    setMessage(undefined);
    setRunning(true);
    try {
      const { body, filename } = await getReport(
        validated.data,
        access.getToken,
        controller.signal,
      );
      if (!mounted.current || controller.signal.aborted) return false;
      await files.saveFile(id, filename, reportMediaType, body);
      if (!mounted.current || controller.signal.aborted) return false;
      showAppToast({
        title: 'Report saved.',
        message: 'Downloads · StoreScan',
        tone: 'success',
      });
      return true;
    } catch (error) {
      if (!mounted.current || controller.signal.aborted) return false;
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
      access.signal.removeEventListener('abort', abort);
      active.current = null;
      if (mounted.current) setRunning(false);
    }
  };

  return { save, cancel, running, message };
}
