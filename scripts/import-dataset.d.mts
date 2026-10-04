export type ImportRow = {
  category: string;
  description: string;
  serving_start_time: string | null;
  serving_end_time: string | null;
  serving_start_time_2: string | null;
  serving_end_time_2: string | null;
  [field: string]: unknown;
};

export type ImportReport = {
  dry_run: boolean;
  actual_imported: number;
  geocoding_timeout_failures: number;
  geocoding_diagnostics: Array<{ record_id: string; query: string; accepted: boolean; rejection_reason: string | null; attempt_count: number; [field: string]: unknown }>;
  imported_ids: Record<string, string>;
  ready_to_import: number;
  ready_to_import_rows: ImportRow[];
  manual_review_reason_breakdown: Record<string, number>;
  missing_postal_code: number;
  workbook_duplicates: number;
  existing_database_duplicates: number;
  skipped_existing: number;
  rejected: Array<{ source_values: Record<string, string>; [field: string]: unknown }>;
  [field: string]: unknown;
};

export function applyCandidates(client: unknown, candidates: unknown[]): Promise<{ imported: Record<string, string>; skipped: unknown[] }>;
export function inferCategory(input?: { title?: string; organizer?: string }): string;
export function main(
  argv?: string[],
  options?: {
    cwd?: string;
    geocode?: (address: string) => Promise<unknown>;
    existingRecords?: { checked: boolean; rows: unknown[] };
  },
): Promise<ImportReport>;
export function parseWeekdays(raw: unknown): number[];
export function requireApplyDatabaseUrl(cwd: string): string;
export function searchGeocodeWithRetry(
  provider: { search(address: string, signal?: AbortSignal): Promise<unknown[]> },
  address: string,
  options?: { maxAttempts?: number; timeoutMs?: number; delay?: (ms: number) => Promise<void> },
): Promise<{ matches: unknown[]; attempts: number }>;
