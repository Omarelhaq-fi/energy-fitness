import { SignJWT, importPKCS8, jwtVerify, createRemoteJWKSet } from "jose";

/**
 * طبقة Firebase Admin متوافقة مع بيئة الـ Workers.
 * firebase-admin مكتبة Node فقط ومش شغالة هنا، فبنستخدم Firestore REST API
 * مع توقيع JWT عن طريق Web Crypto.
 */

type ServiceAccount = {
  project_id: string;
  client_email: string;
  private_key: string;
};

function getServiceAccount(): ServiceAccount {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT غير موجود");
  const parsed = JSON.parse(raw) as ServiceAccount;
  if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT غير صالح");
  }
  parsed.private_key = parsed.private_key.replace(/\\n/g, "\n");
  return parsed;
}

export function getProjectId() {
  return getServiceAccount().project_id;
}

let tokenCache: { token: string; expiresAt: number } | null = null;

async function getAccessToken() {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 60_000) return tokenCache.token;

  const sa = getServiceAccount();
  const key = await importPKCS8(sa.private_key, "RS256");
  const now = Math.floor(Date.now() / 1000);

  const assertion = await new SignJWT({
    scope: "https://www.googleapis.com/auth/datastore",
  })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(sa.client_email)
    .setSubject(sa.client_email)
    .setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key);

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  if (!res.ok) throw new Error(`فشل الحصول على صلاحية Google: ${await res.text()}`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  tokenCache = { token: json.access_token, expiresAt: Date.now() + json.expires_in * 1000 };
  return json.access_token;
}

/* ---------------------------------- Auth ---------------------------------- */

const JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

export type AuthUser = { uid: string; email: string | null };

export async function verifyIdToken(idToken: string): Promise<AuthUser> {
  const projectId = getProjectId();
  const { payload } = await jwtVerify(idToken, JWKS, {
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
  });
  if (!payload.sub) throw new Error("جلسة غير صالحة");
  return { uid: payload.sub, email: (payload.email as string) ?? null };
}

/* ------------------------------ Value mapping ----------------------------- */

type FsValue = Record<string, unknown>;

export function toFsValue(value: unknown): FsValue {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (typeof value === "string") return { stringValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toFsValue) } };
  if (typeof value === "object") {
    const fields: Record<string, FsValue> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) fields[k] = toFsValue(v);
    return { mapValue: { fields } };
  }
  return { nullValue: null };
}

export function fromFsValue(value: FsValue): unknown {
  if (value == null) return null;
  if ("nullValue" in value) return null;
  if ("booleanValue" in value) return value.booleanValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return Number(value.doubleValue);
  if ("stringValue" in value) return value.stringValue;
  if ("timestampValue" in value) return value.timestampValue;
  if ("arrayValue" in value) {
    const av = value.arrayValue as { values?: FsValue[] };
    return (av.values ?? []).map(fromFsValue);
  }
  if ("mapValue" in value) {
    const mv = value.mapValue as { fields?: Record<string, FsValue> };
    return fromFsFields(mv.fields ?? {});
  }
  return null;
}

export function fromFsFields(fields: Record<string, FsValue>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) out[k] = fromFsValue(v);
  return out;
}

export function toFsFields(data: Record<string, unknown>): Record<string, FsValue> {
  const out: Record<string, FsValue> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined) continue;
    out[k] = toFsValue(v);
  }
  return out;
}

export type FsDoc = { id: string; [key: string]: unknown };

function docIdFromName(name: string) {
  return name.split("/").pop() as string;
}

/* ------------------------------- REST client ------------------------------ */

function baseUrl() {
  return `https://firestore.googleapis.com/v1/projects/${getProjectId()}/databases/(default)/documents`;
}

async function fsFetch(path: string, init?: RequestInit) {
  const token = await getAccessToken();
  const res = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Firestore ${res.status}: ${body}`);
  }
  return res.status === 204 ? null : ((await res.json()) as Record<string, unknown>);
}

export async function fsGet(collection: string, id: string): Promise<FsDoc | null> {
  try {
    const doc = await fsFetch(`/${collection}/${encodeURIComponent(id)}`);
    if (!doc) return null;
    return {
      id,
      ...fromFsFields((doc.fields as Record<string, FsValue>) ?? {}),
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes("Firestore 404")) return null;
    throw error;
  }
}

export async function fsList(collection: string): Promise<FsDoc[]> {
  const out: FsDoc[] = [];
  let pageToken: string | undefined;
  do {
    const qs = new URLSearchParams({ pageSize: "300" });
    if (pageToken) qs.set("pageToken", pageToken);
    const res = await fsFetch(`/${collection}?${qs.toString()}`);
    const docs = (res?.documents as { name: string; fields?: Record<string, FsValue> }[]) ?? [];
    for (const d of docs) out.push({ id: docIdFromName(d.name), ...fromFsFields(d.fields ?? {}) });
    pageToken = res?.nextPageToken as string | undefined;
  } while (pageToken);
  return out;
}

export type Filter = { field: string; op: "EQUAL" | "GREATER_THAN_OR_EQUAL"; value: unknown };

export async function fsQuery(
  collection: string,
  filters: Filter[] = [],
  orderBy?: { field: string; dir?: "ASCENDING" | "DESCENDING" },
  limit = 200,
): Promise<FsDoc[]> {
  const structuredQuery: Record<string, unknown> = {
    from: [{ collectionId: collection }],
    limit,
  };
  if (filters.length) {
    structuredQuery.where = {
      compositeFilter: {
        op: "AND",
        filters: filters.map((f) => ({
          fieldFilter: { field: { fieldPath: f.field }, op: f.op, value: toFsValue(f.value) },
        })),
      },
    };
  }
  if (orderBy) {
    structuredQuery.orderBy = [
      { field: { fieldPath: orderBy.field }, direction: orderBy.dir ?? "ASCENDING" },
    ];
  }

  const token = await getAccessToken();
  const res = await fetch(`${baseUrl()}:runQuery`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ structuredQuery }),
  });
  if (!res.ok) throw new Error(`Firestore query ${res.status}: ${await res.text()}`);
  const rows = (await res.json()) as {
    document?: { name: string; fields?: Record<string, FsValue> };
  }[];
  return rows
    .filter((r) => r.document)
    .map((r) => ({
      id: docIdFromName(r.document!.name),
      ...fromFsFields(r.document!.fields ?? {}),
    }));
}

export async function fsSet(collection: string, id: string, data: Record<string, unknown>) {
  const mask = Object.keys(data)
    .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
    .join("&");
  await fsFetch(`/${collection}/${encodeURIComponent(id)}?${mask}`, {
    method: "PATCH",
    body: JSON.stringify({ fields: toFsFields(data) }),
  });
  return { id, ...data };
}

export async function fsCreate(collection: string, data: Record<string, unknown>, id?: string) {
  const qs = id ? `?documentId=${encodeURIComponent(id)}` : "";
  const res = await fsFetch(`/${collection}${qs}`, {
    method: "POST",
    body: JSON.stringify({ fields: toFsFields(data) }),
  });
  return { id: docIdFromName((res?.name as string) ?? ""), ...data };
}

export async function fsDelete(collection: string, id: string) {
  await fsFetch(`/${collection}/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/* ------------------------------ Transactions ------------------------------ */

export async function fsBeginTransaction(): Promise<string> {
  const token = await getAccessToken();
  const res = await fetch(`${baseUrl()}:beginTransaction`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ options: { readWrite: {} } }),
  });
  if (!res.ok) throw new Error(`beginTransaction ${res.status}: ${await res.text()}`);
  return ((await res.json()) as { transaction: string }).transaction;
}

export async function fsGetInTransaction(
  transaction: string,
  refs: { collection: string; id: string }[],
): Promise<Record<string, FsDoc | null>> {
  const token = await getAccessToken();
  const prefix = `projects/${getProjectId()}/databases/(default)/documents`;
  const res = await fetch(`${baseUrl()}:batchGet`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      documents: refs.map((r) => `${prefix}/${r.collection}/${r.id}`),
      transaction,
    }),
  });
  if (!res.ok) throw new Error(`batchGet ${res.status}: ${await res.text()}`);
  const rows = (await res.json()) as {
    found?: { name: string; fields?: Record<string, FsValue> };
    missing?: string;
  }[];
  const out: Record<string, FsDoc | null> = {};
  for (const row of rows) {
    if (row.found) {
      const id = docIdFromName(row.found.name);
      out[id] = { id, ...fromFsFields(row.found.fields ?? {}) };
    } else if (row.missing) {
      out[docIdFromName(row.missing)] = null;
    }
  }
  return out;
}

export type TxWrite =
  | {
      type: "update";
      collection: string;
      id: string;
      data: Record<string, unknown>;
      mustNotExist?: boolean;
    }
  | { type: "delete"; collection: string; id: string };

export async function fsCommit(transaction: string, writes: TxWrite[]) {
  const token = await getAccessToken();
  const prefix = `projects/${getProjectId()}/databases/(default)/documents`;
  const body = {
    transaction,
    writes: writes.map((w) => {
      if (w.type === "delete") return { delete: `${prefix}/${w.collection}/${w.id}` };
      return {
        update: { name: `${prefix}/${w.collection}/${w.id}`, fields: toFsFields(w.data) },
        updateMask: { fieldPaths: Object.keys(w.data) },
        ...(w.mustNotExist ? { currentDocument: { exists: false } } : {}),
      };
    }),
  };
  const res = await fetch(`${baseUrl()}:commit`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`commit ${res.status}: ${await res.text()}`);
}

export async function fsRollback(transaction: string) {
  const token = await getAccessToken();
  await fetch(`${baseUrl()}:rollback`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ transaction }),
  }).catch(() => undefined);
}
