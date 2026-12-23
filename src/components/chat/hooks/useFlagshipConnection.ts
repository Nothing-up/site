import { useEffect, useMemo, useState } from 'react';
import {
  FLAGSHIP_SERVER, PUBLIC_EDITION, SERVER_CONNECTION, localConnection, pageIsLocal,
  probeLocal, stillThere,
  type Connection, type ModelInfo, type Probe,
} from '@/lib/providers';
import { modelOfConnection, type Model } from '@/lib/chatConsoleModel';

export const FLAGSHIP_MODEL_NAME = 'Ned Kelly 100M';
export const FLAGSHIP_BUNDLE_URL = '/models/100m/';

export type FlagshipConnectionPhase = 'loading' | 'local' | 'browser' | 'error' | 'offline';

export function useFlagshipConnection(open: boolean) {
  const [models, setModels] = useState<Model[] | null>(null);
  const [modelsErr, setModelsErr] = useState('');
  const [conn, setConn] = useState<Connection>(SERVER_CONNECTION);
  const [health, setHealth] = useState<{ ok: boolean; why?: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [localFlagship, setLocalFlagship] = useState<{ probe: Probe; model: ModelInfo } | null>(null);

  // Seamless local detection for serve_flagship.py (port 8790) only when running on localhost or private edition.
  useEffect(() => {
    const shouldProbe = !PUBLIC_EDITION || pageIsLocal();
    if (!shouldProbe) return;
    let alive = true;
    void probeLocal(FLAGSHIP_SERVER)
      .then((probe) => {
        if (!alive || probe.state !== 'found' || !probe.models.length) return;
        const hit = { probe, model: probe.models[0]! };
        setLocalFlagship(hit);
        setConn(localConnection(hit.probe, hit.model));
      })
      .catch(() => { /* no local flagship server */ });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (conn.wire === 'thorp') { setHealth(null); return; }
    let alive = true;
    void stillThere(conn).then((h) => {
      if (!alive) return;
      setHealth(h);
      // If local serve_flagship.py went down, transparently fall back to in-browser Q4 bundle.
      if (!h.ok && conn.provider === FLAGSHIP_SERVER.id) {
        setLocalFlagship(null);
        setConn(SERVER_CONNECTION);
      }
    });
    return () => { alive = false; };
  }, [conn, open]);

  // Load Ned Kelly 100M model card (public edition reads /models/100m/entry.json; private reads /api/chat/models).
  useEffect(() => {
    if (!open || models) return;
    let alive = true;
    if (PUBLIC_EDITION) {
      void fetch(`${FLAGSHIP_BUNDLE_URL}entry.json`)
        .then((r) => {
          if (!r.ok) throw new Error(`${FLAGSHIP_BUNDLE_URL}entry.json answered ${r.status}`);
          return r.json();
        })
        .then((m) => {
          if (!alive) return;
          setModels([{ ...m, inPage: true, bundle: FLAGSHIP_BUNDLE_URL, bundleMb: m.bundleMb ?? 68 } as Model]);
        })
        .catch((e) => {
          if (alive) {
            setModels([]);
            setModelsErr(String((e as Error)?.message ?? e));
          }
        });
    } else {
      void (async () => {
        try {
          const r = await fetch('/api/chat/models');
          const d = await r.json();
          if (!alive) return;
          const all = ((d.models || []) as Model[]).filter((m) => m.available && (m.run || m.model));
          setModels(all);
        } catch (e) {
          if (alive) { setModels([]); setModelsErr(String((e as Error)?.message ?? e)); }
        }
      })();
    }
    return () => { alive = false; };
  }, [open, models]);

  const localModel = useMemo(
    () => (conn.wire !== 'thorp' ? modelOfConnection(conn) : null),
    [conn],
  );
  const serverModel = useMemo(() => {
    if (!models?.length) return null;
    return (
      models.find((m) => /100m|ned\s*kelly/i.test(`${m.name} ${m.ship_key || ''} ${m.run?.run || ''}`)) ||
      models.find((m) => (m.facts as { gdn?: string } | null | undefined)?.gdn) ||
      models[0] ||
      null
    );
  }, [models]);
  const chosen = localModel || serverModel;
  const usingLocalServer = !!localFlagship && conn.provider === FLAGSHIP_SERVER.id;

  const phase: FlagshipConnectionPhase = !chosen
    ? (modelsErr ? 'error' : 'loading')
    : (failed || health?.ok === false)
      ? 'offline'
      : usingLocalServer
        ? 'local'
        : 'browser';

  return {
    models,
    modelsErr,
    conn,
    health,
    setHealth,
    failed,
    setFailed,
    localFlagship,
    chosen,
    usingLocalServer,
    phase,
  };
}
