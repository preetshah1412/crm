import type { Call } from '@/types/call';
import { downloadCsv } from './csv';

export const exportCallsToCsv = (calls: Call[], filename?: string) => {
  const rows = calls.map((call) => {
    const leadName = call.lead?.contact?.name ?? call.lead?.contact?.company ?? '';
    const opportunityTitle = call.opportunity?.title ?? '';
    const userName = call.user?.name ?? call.user?.email ?? 'Unknown';
    const durationMinutes = Math.floor(call.duration_seconds / 60);
    const durationSeconds = call.duration_seconds % 60;
    const durationFormatted = `${durationMinutes}:${durationSeconds.toString().padStart(2, '0')}`;

    return {
      'Date & Time': new Date(call.datetime).toLocaleString('en-IN'),
      Title: call.title ?? '',
      Type: call.type,
      Direction: call.direction,
      Duration: durationFormatted,
      Lead: leadName,
      Opportunity: opportunityTitle,
      User: userName,
      Notes: call.notes ?? '',
      'Recording': call.recording_path ? 'Yes' : 'No',
    };
  });

  const headers = [
    'Date & Time',
    'Title',
    'Type',
    'Direction',
    'Duration',
    'Lead',
    'Opportunity',
    'User',
    'Notes',
    'Recording',
  ];

  const csvFilename = filename ?? `calls-${new Date().toISOString().slice(0, 10)}.csv`;
  downloadCsv(csvFilename, rows, headers);
};

