import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import type { Database } from "@/lib/repositories/supabase";

const MIGRATIONS = path.resolve(import.meta.dirname, "../../supabase/migrations");
const TABLE_FUNCTIONS = new Set(["daily_leaderboard", "overall_leaderboard", "score_counts"]);

/** A real Postgres with the parts of Supabase that the migrations rely on. */
export async function createDatabase(): Promise<PGlite> {
  const pg = new PGlite();
  await pg.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    -- Supabase grants client roles broad default privileges; the migration has to take them back.
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  `);
  for (const file of readdirSync(MIGRATIONS).sort())
    await pg.exec(readFileSync(path.join(MIGRATIONS, file), "utf8"));
  return pg;
}

export async function createAuthUser(pg: PGlite, id: string) {
  await pg.query("insert into auth.users (id) values ($1) on conflict do nothing", [id]);
}

type Result = { data: unknown; error: { message: string } | null };

/** Speaks just enough PostgREST for SupabaseRepository, running as the service role. */
export function postgrest(pg: PGlite): Database {
  const run = async (
    sql: string,
    values: unknown[],
  ): Promise<{ rows: { data: unknown }[]; error: Result["error"] }> => {
    try {
      const rows = await pg.transaction(async (tx) => {
        await tx.exec("set local role service_role");
        return (await tx.query<{ data: unknown }>(sql, values)).rows;
      });
      return { rows, error: null };
    } catch (error) {
      return { rows: [], error: { message: (error as Error).message } };
    }
  };
  const encode = (v: unknown) => (v !== null && typeof v === "object" ? JSON.stringify(v) : v);

  const rpc = async (name: string, args: Record<string, unknown>): Promise<Result> => {
    const keys = Object.keys(args);
    const params = keys.map((k, i) => `${k} => $${i + 1}`).join(", ");
    const { rows, error } = await run(
      `select to_jsonb(r) as data from public.${name}(${params}) r`,
      keys.map((k) => encode(args[k])),
    );
    if (error) return { data: null, error };
    return {
      data: TABLE_FUNCTIONS.has(name) ? rows.map((r) => r.data) : (rows[0]?.data ?? null),
      error: null,
    };
  };

  const from = (table: string) => ({
    upsert: async (
      row: Record<string, unknown>,
      options: { onConflict: string; ignoreDuplicates?: boolean },
    ): Promise<Result> => {
      const keys = Object.keys(row);
      const action = options.ignoreDuplicates
        ? "nothing"
        : `update set ${keys.map((k) => `${k} = excluded.${k}`).join(", ")}`;
      const { error } = await run(
        `insert into public.${table} (${keys.join(", ")}) values (${keys.map((_, i) => `$${i + 1}`).join(", ")}) on conflict (${options.onConflict}) do ${action}`,
        Object.values(row),
      );
      return { data: null, error };
    },
    select: (columns: string) => {
      const where: string[] = [];
      const values: unknown[] = [];
      let tail = "";
      const execute = async (): Promise<Result> => {
        const filter = where.length ? `where ${where.join(" and ")}` : "";
        const { rows, error } = await run(
          `select to_jsonb(t) as data from (select ${columns} from public.${table} ${filter} ${tail}) t`,
          values,
        );
        return { data: error ? null : rows.map((r) => r.data), error };
      };
      const query = {
        eq(column: string, value: unknown) {
          values.push(value);
          where.push(`${column} = $${values.length}`);
          return query;
        },
        order(column: string, { ascending }: { ascending: boolean }) {
          tail += ` order by ${column} ${ascending ? "asc" : "desc"}`;
          return query;
        },
        limit(n: number) {
          tail += ` limit ${n}`;
          return query;
        },
        single: async (): Promise<Result> => {
          const result = await execute();
          const rows = result.data as unknown[] | null;
          return result.error || rows?.length === 1
            ? { data: rows?.[0] ?? null, error: result.error }
            : { data: null, error: { message: "expected one row" } };
        },
        then: <T>(resolve: (r: Result) => T, reject?: (e: unknown) => T) =>
          execute().then(resolve, reject),
      };
      return query;
    },
  });

  return { rpc, from } as unknown as Database;
}
