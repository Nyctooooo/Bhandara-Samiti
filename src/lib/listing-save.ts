export type DraftSaveSession = {
  requestId?: string;
  created?: { id: string; version: number };
};

export function saveTarget(session: DraftSaveSession, existing?: { id: string; version: number }) {
  if (existing) return { id: existing.id, version: existing.version };
  if (session.created) return session.created;
  session.requestId ??= crypto.randomUUID();
  return { request_id: session.requestId };
}

export function saved(session: DraftSaveSession, id: string) {
  if (session.created) session.created.version += 1;
  else session.created = { id, version: 1 };
}
