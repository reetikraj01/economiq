"use client";
// Connects to the artifact's database (news_days collection) when the page runs inside the
// Claude viewer. Elsewhere (Vercel, GitHub Pages, local) env becomes "none" and nothing loads.
import { useEffect, useRef, useState } from "react";
import type { DeskDay } from "@/lib/newsdesk-core";

/* Minimal shapes of the Claude runtime APIs this page uses. */
type Snap = { exists: boolean; data(): Record<string, unknown> | undefined; metadata: { fromCache: boolean } };
type QSnap = { docs: Snap[]; metadata: { fromCache: boolean } };
type DocRef = { get(): Promise<Snap>; set(d: Record<string, unknown>): Promise<void> };
type Coll = { doc(id: string): DocRef; orderBy(f: string, dir?: "asc" | "desc"): Coll; limit(n: number): Coll; onSnapshot(next: (s: QSnap) => void, err?: (e: { code: string }) => void): () => void };
export type Db = { collection(path: string): Coll };
export type SampleFn = ((input: string, opts?: Record<string, unknown>) => Promise<{ text: string; truncated: boolean; sources?: { url: string; title?: string }[] }>) & {
  limits(): Promise<{ webSearch?: boolean } & Record<string, unknown>>;
};
type ClaudeRuntime = { use(name: string): Promise<unknown> };

export type DeskEnv = "checking" | "none" | "unavailable" | "ready";

export function useDesk(limitDays = 90) {
  const [env, setEnv] = useState<DeskEnv>("checking");
  const [days, setDays] = useState<DeskDay[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [canSearch, setCanSearch] = useState(false);
  const dbRef = useRef<Db | null>(null);
  const sampleRef = useRef<SampleFn | null>(null);

  useEffect(() => {
    const c = (window as unknown as { claude?: ClaudeRuntime }).claude;
    if (!c?.use) {
      setEnv("none");
      return;
    }
    let alive = true;
    let unsub: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    (async () => {
      const [db, sample] = (await Promise.all([c.use("db"), c.use("sample")])) as [Db | null, SampleFn | null];
      if (!alive) return;
      if (!db) {
        setEnv("unavailable");
        return;
      }
      dbRef.current = db;
      sampleRef.current = sample;
      if (sample) {
        const lim = await sample.limits().catch(() => null);
        if (alive) setCanSearch(!!lim?.webSearch);
      }
      setEnv("ready");
      timer = setTimeout(() => alive && setSlow(true), 10000);
      unsub = db
        .collection("news_days")
        .orderBy("date", "desc")
        .limit(limitDays)
        .onSnapshot(
          (snap) => {
            if (!alive) return;
            setDays(snap.docs.map((d) => d.data() as unknown as DeskDay).filter((d) => d && Array.isArray(d.items)));
            if (!snap.metadata.fromCache) {
              clearTimeout(timer);
              setSlow(false);
              setLoaded(true);
            }
          },
          (e) => {
            clearTimeout(timer);
            if (!alive) return;
            setDbError(e.code);
            setLoaded(true);
          },
        );
    })();
    return () => {
      alive = false;
      clearTimeout(timer);
      unsub?.();
    };
  }, [limitDays]);

  return { env, days, loaded, slow, dbError, canSearch, dbRef, sampleRef };
}
