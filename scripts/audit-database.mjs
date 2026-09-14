import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { listingInput } from "../tests/fixtures.ts";
import { applicationSchema } from "../src/lib/domain.ts";
const db = new PGlite();
const users = {
  normal: "00000000-0000-4000-8000-000000000001",
  verified: "11111111-1111-4111-8111-111111111111",
  other: "22222222-2222-4222-8222-222222222222",
  admin: "33333333-3333-4333-8333-333333333333",
  pending: "44444444-4444-4444-8444-444444444444",
  suspended: "55555555-5555-4555-8555-555555555555",
  revoked: "66666666-6666-4666-8666-666666666666",
};
const report = {
  time: new Date().toISOString(),
  scope:
    "Actual migrations in PGlite; simulated JWT claims and Auth sessions, not live Supabase",
  matrix: [],
  findings: [],
};
report.findings.push({
  id: "APPLICATION-PHONE",
  reproduced: applicationSchema.safeParse({
    organization: "Audit samiti",
    motivation: "We serve a free meal for everyone.",
    phone: "-------",
  }).success,
  detail:
    "The server-used application schema accepts seven hyphens as a phone number.",
});
await db.exec(
  `create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id),created_at timestamptz default now(),not_after timestamptz);create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);grant usage on schema auth to anon,authenticated,service_role;create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claims',true)::jsonb->>'sub','')::uuid$$;create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;`,
);
for (const f of (await readdir("supabase/migrations")).sort())
  await db.exec(await readFile("supabase/migrations/" + f, "utf8"));
for (const id of Object.values(users))
  await db.query("insert into auth.users values($1)", [id]);
await db.exec(
  "insert into auth.sessions(id,user_id) select id,id from auth.users",
);
await db.query("insert into private.admins(user_id) values($1)", [users.admin]);
async function as(name, sql, params = [], commit = false) {
  await db.exec("begin");
  try {
    await db.exec(
      `set local role ${name === "anonymous" ? "anon" : name === "service" ? "service_role" : "authenticated"}`,
    );
    await db.query("select set_config('request.jwt.claims',$1,true)", [
      JSON.stringify({
        sub: users[name],
        session_id: users[name],
        aal: name === "admin" ? "aal2" : "aal1",
        amr: (name === "admin" ? ["password", "totp"] : ["otp"]).map(method => ({ method })),
      }),
    ]);
    const r = await db.query(sql, params);
    await db.exec(commit ? "commit" : "rollback");
    return r.rows;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}
for (const name of ["verified", "other", "pending", "suspended", "revoked"]) {
  await as(
    name,
    "select public.apply_contributor($1)",
    [
      JSON.stringify({
        organization: "Audit community",
        phone: "+919876543210",
        motivation: "We operate a community meal for all visitors.",
      }),
    ],
    true,
  );
  if (name !== "pending")
    await as(
      "admin",
      "select public.set_contributor_status($1,$2,$3)",
      [
        users[name],
        ["verified", "other"].includes(name) ? "verified" : name,
        "Audit status transition",
      ],
      true,
    );
}
const create = async (name = "verified", payload = listingInput) =>
  (
    await as(
      name,
      "select public.save_bhandara($1) id",
      [JSON.stringify(payload)],
      true,
    )
  )[0].id;
const own = await create(),
  other = await create("other"),
  published = await create();
await as("verified", "select public.submit_bhandara($1,1)", [published], true);
await as(
  "admin",
  "select public.moderate_bhandara($1,2,'approved','','')",
  [published],
  true,
);
const pending = await create();
await as("verified", "select public.submit_bhandara($1,1)", [pending], true);
await as(
  "service",
  "select public.accept_public_message('contact',$1)",
  [
    JSON.stringify({
      name: "Audit visitor",
      email: "audit@example.test",
      subject: "Audit contact",
      message: "A harmless local test message.",
    }),
  ],
  true,
);
await as(
  "service",
  "select public.accept_public_message('report',$1)",
  [
    JSON.stringify({
      bhandara_id: published,
      reporter_name: "Audit visitor",
      reporter_email: "audit@example.test",
      reason: "other",
      details: "A harmless local test report.",
    }),
  ],
  true,
);
for (const name of [
  "anonymous",
  "normal",
  "pending",
  "verified",
  "suspended",
  "revoked",
  "admin",
]) {
  const cases = [
    [
      "View public Bhandara",
      "select id from public.public_bhandaras where id=$1",
      [published],
    ],
    [
      "Create Bhandara",
      "select public.save_bhandara($1)",
      [JSON.stringify(listingInput)],
    ],
    [
      "Edit owned listing",
      "select public.save_bhandara($1,$2,1)",
      [JSON.stringify(listingInput), own],
    ],
    [
      "Read another private listing",
      "select id from public.bhandaras where id=$1",
      [other],
    ],
    [
      "Edit another listing",
      "select public.save_bhandara($1,$2,1)",
      [JSON.stringify(listingInput), other],
    ],
    ["Submit another listing", "select public.submit_bhandara($1,1)", [other]],
    [
      "Approve Bhandara",
      "select public.moderate_bhandara($1,2,'approved','','')",
      [pending],
    ],
    ["Read reports", "select id from public.reports", []],
    ["Read messages", "select id from public.contact_messages", []],
    [
      "Manage contributors",
      "select public.set_contributor_status($1,'verified','Audit test verification')",
      [users.pending],
    ],
    ["Access audit logs", "select id from public.audit_logs", []],
    ["Admin settings RPC", "select public.set_submissions(false)", []],
    [
      "Forge media actor",
      "select public.register_image($1,$2,$3,$4)",
      [users.other, other, `${users.other}/${other}/fake.webp`, "Audit image"],
    ],
  ];
  for (const [action, sql, params] of cases) {
    try {
      const rows = await as(name, sql, params);
      report.matrix.push({
        role: name,
        action,
        result: rows.length ? "ALLOWED" : "NO ROWS",
      });
    } catch (e) {
      report.matrix.push({
        role: name,
        action,
        result: "DENIED",
        code: e.code,
      });
    }
  }
}
async function finding(id, fn) {
  try {
    report.findings.push({ id, ...(await fn()) });
  } catch (e) {
    report.findings.push({ id, error: e.message, code: e.code });
  }
}
await finding("RPC-WHITESPACE", async () => {
  const id = await create("verified", {
    ...listingInput,
    title: "     ",
    description: " ".repeat(20),
  });
  return {
    reproduced: !!id,
    detail:
      "Direct authenticated save_bhandara accepted whitespace-only title and description.",
  };
});
await finding("RPC-DUPLICATES", async () => {
  const a = await create(),
    b = await create();
  return {
    reproduced: a !== b,
    detail: "Identical create payload produced separate draft IDs.",
  };
});
await finding("RPC-RATE-BYPASS", async () => {
  for (let i = 0; i < 21; i++)
    await as(
      "verified",
      "select public.save_profile($1)",
      ["Audit " + i],
      true,
    );
  const r = await db.query(
    "select count(*)::int count from private.rate_limits",
  );
  return {
    reproduced: r.rows[0].count === 0,
    successfulWrites: 21,
    rateLimitRows: r.rows[0].count,
  };
});
await finding("SEARCH-BEFORE-FIRST-DATE", async () => {
  const id = await create("verified", {
    ...listingInput,
    recurring: true,
    weekdays: [0, 1, 2, 3, 4, 5, 6],
  });
  await as("verified", "select public.submit_bhandara($1,1)", [id], true);
  await as(
    "admin",
    "select public.moderate_bhandara($1,2,'approved','','')",
    [id],
    true,
  );
  const r = await as(
    "anonymous",
    "select id from public.search_bhandaras(on_date=>'2020-01-01') where id=$1",
    [id],
  );
  return {
    reproduced: r.length === 1,
    detail: "A regular meal beginning in 2030 is returned for 2020-01-01.",
  };
});
await finding("REVOKED-SESSION-CONTRIBUTOR", async () => {
  await db.query("delete from auth.sessions where user_id=$1", [
    users.verified,
  ]);
  const id = await create();
  return {
    reproduced: !!id,
    detail:
      "Signed unexpired contributor claims still permit writes after auth.sessions row removal. Admin session checks are stricter.",
  };
});
await finding("SUSPEND-IMMEDIATE", async () => {
  await as(
    "admin",
    "select public.set_contributor_status($1,'suspended','Audit immediate suspension')",
    [users.verified],
    true,
  );
  let denied = false;
  try {
    await create();
  } catch {
    denied = true;
  }
  const visible = await as(
    "anonymous",
    "select id from public.public_bhandaras where id=$1",
    [published],
  );
  return {
    pass: denied && visible.length === 0,
    writeDenied: denied,
    publicListingHidden: visible.length === 0,
  };
});
await finding("LARGE-DATA-PAGINATION", async () => {
  await db.query("select set_config('request.jwt.claims','{}',false)");
  await db.query(
    `insert into public.bhandaras(contributor_id,title,description,organizer,venue,address,locality,city,state,postal_code,latitude,longitude,campus,category,starts_at,ends_at,recurring,weekdays,food,access_info,status) select contributor_id,'Largeaudit '||n,description,organizer,venue,address,locality,city,state,postal_code,latitude,longitude,campus,category,starts_at,ends_at,recurring,weekdays,food,access_info,'approved' from public.bhandaras cross join generate_series(1,1500) n where id=$1`,
    [other],
  );
  const t = performance.now();
  const a = await as(
    "anonymous",
    "select id from public.search_bhandaras(query=>'Largeaudit',page_number=>1)",
  );
  const b = await as(
    "anonymous",
    "select id from public.search_bhandaras(query=>'Largeaudit',page_number=>2)",
  );
  return {
    pass:
      a.length === 13 &&
      b.length === 13 &&
      !a.slice(0, 12).some((x) => b.some((y) => x.id === y.id)),
    rowsCreated: 1500,
    returnedPerPage: [a.length, b.length],
    twoQueriesMs: Math.round(performance.now() - t),
    note: "13th row is the next-page sentinel. PGlite lab timing is not hosted load performance.",
  };
});
report.rls = (
  await db.query(
    "select relname,relrowsecurity from pg_class join pg_namespace n on n.oid=relnamespace where n.nspname='public' and relkind='r' order by relname",
  )
).rows;
report.audit = (
  await db.query(
    "select action,resource_type,actor_role,metadata from public.audit_logs order by created_at limit 12",
  )
).rows;
await writeFile(
  "docs/audit-evidence/database.json",
  JSON.stringify(report, null, 2),
);
console.log(JSON.stringify(report.findings, null, 2));
await db.close();
