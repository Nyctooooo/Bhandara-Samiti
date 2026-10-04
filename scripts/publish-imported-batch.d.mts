export type PublicationRow = {
  id: string;
  contributor_id: string;
  title: string;
  status: string;
  version: number;
  recurring: boolean;
  ends_at: string | null;
  replaces_id: string | null;
};
export type PublicationActor = { user_id: string; active: boolean; role: string };
export type PublicationHistory = { bhandara_id: string; actor_id: string; decision: string; created_at: string };
export type PublicationPriorAction = { bhandara_id: string; decision: string; private_note: string };
export type PublicationResult = {
  report_ids_count: number;
  matched_db_rows: number;
  actor: { id: string; role: string; active: boolean } | null;
  pending_count: number;
  accidental_archived_count: number;
  already_approved_count: number;
  already_approved: number;
  already_approved_rows: Array<{ id: string; title: string }>;
  would_approve_pending: number;
  would_restore_and_approve: number;
  would_change: number;
  expected_final_approved: number;
  changes: Array<{ id: string; title: string; from: string; to: string }>;
  unexpected_states: string[];
  would_publish: number;
  already_completed: boolean;
  execution?: string;
};
export function importedIds(report: unknown): string[];
export function inspectBatch(
  ids: string[], rows: PublicationRow[], contributor: { id: string; code: string; status: string } | null,
  history: PublicationHistory[], priorActions: PublicationPriorAction[], actor: PublicationActor | null,
): PublicationResult;
export function publishImportedBatch(
  client: { query(sql: string, params?: unknown[]): Promise<{ rows: object[] }> },
  ids: string[], options?: { apply?: boolean; actorId?: string },
): Promise<PublicationResult>;
