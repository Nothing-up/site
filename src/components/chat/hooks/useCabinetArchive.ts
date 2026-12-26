import { useCallback, useEffect, useMemo, useReducer, useRef, type Dispatch, type SetStateAction } from 'react';
import {
  fileThreads, listFolders, listThreads, removeThread, restoreThread, subscribe, type Thread,
} from '@/lib/conversations';
import { lastLine } from '@/lib/chatConsoleModel';
import { notify } from '@/lib/toast';
import type { CabinetCounts, CabinetView } from '../ChatCabinetSidebar';

export const FOLDERS_SHUT_KEY = 'thorp.chat.foldershut';

export interface CabinetState {
  threads: Thread[];
  folders: string[];
  pastMsg: string;
  cabView: CabinetView;
  cabCounts: CabinetCounts;
  pastQuery: string;
  folding: string;
  folderDraft: string;
  newFolder: string | null;
  renaming: { from: string; to: string } | null;
  renamingThread: { id: string; title: string } | null;
  editingTitle: string | null;
  deletedUndo: Thread | null;
  dropOn: string | null;
  shut: string[];
}

export type CabinetAction =
  | { type: 'sync'; threads: Thread[]; folders: string[] }
  | { type: 'set_field'; field: 'pastMsg' | 'cabView' | 'pastQuery' | 'folding' | 'folderDraft' | 'newFolder' | 'renaming' | 'renamingThread' | 'editingTitle' | 'dropOn'; value: unknown }
  | { type: 'set_counts'; updater: SetStateAction<CabinetCounts> }
  | { type: 'set_shut'; names: string[] }
  | { type: 'toggle_shut'; name: string }
  | { type: 'delete_start'; thread: Thread }
  | { type: 'delete_clear' };

export const initialCabinetState: CabinetState = {
  threads: [],
  folders: [],
  pastMsg: '',
  cabView: 'chats',
  cabCounts: { memories: null, tools: null },
  pastQuery: '',
  folding: '',
  folderDraft: '',
  newFolder: null,
  renaming: null,
  renamingThread: null,
  editingTitle: null,
  deletedUndo: null,
  dropOn: null,
  shut: [],
};

export function cabinetReducer(state: CabinetState, action: CabinetAction): CabinetState {
  switch (action.type) {
    case 'sync':
      return { ...state, threads: action.threads, folders: action.folders };
    case 'set_field':
      return { ...state, [action.field]: action.value };
    case 'set_counts': {
      const next = typeof action.updater === 'function' ? action.updater(state.cabCounts) : action.updater;
      return { ...state, cabCounts: next };
    }
    case 'set_shut':
      return { ...state, shut: action.names };
    case 'toggle_shut': {
      const next = state.shut.includes(action.name)
        ? state.shut.filter((x) => x !== action.name)
        : [...state.shut, action.name];
      return { ...state, shut: next };
    }
    case 'delete_start':
      return { ...state, deletedUndo: action.thread };
    case 'delete_clear':
      return state.deletedUndo ? { ...state, deletedUndo: null } : state;
    default:
      return state;
  }
}

function makeFieldSetter<K extends keyof CabinetState>(
  dispatch: Dispatch<CabinetAction>,
  field: Extract<CabinetAction, { type: 'set_field' }>['field'],
): Dispatch<SetStateAction<CabinetState[K]>> {
  // Cabinet setters are always invoked with concrete values; support value directly.
  return ((value: SetStateAction<CabinetState[K]>) => {
    dispatch({ type: 'set_field', field, value });
  }) as Dispatch<SetStateAction<CabinetState[K]>>;
}

export interface UseCabinetArchiveOptions {
  activeThreadId: string;
  onActiveThreadDeleted: () => void;
}

export function useCabinetArchive({ activeThreadId, onActiveThreadDeleted }: UseCabinetArchiveOptions) {
  const [state, dispatch] = useReducer(cabinetReducer, initialCabinetState);
  const undoTimerRef = useRef<number | 0>(0);
  const dragId = useRef('');

  useEffect(() => {
    const sync = (): void => {
      dispatch({ type: 'sync', threads: listThreads(), folders: listFolders() });
    };
    sync();
    return subscribe(sync);
  }, []);

  useEffect(() => () => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(FOLDERS_SHUT_KEY);
      if (raw !== null) {
        const v = JSON.parse(raw);
        if (Array.isArray(v)) dispatch({ type: 'set_shut', names: v.filter((x) => typeof x === 'string') });
      }
    } catch { /* blocked */ }
  }, []);

  const shutRef = useRef(state.shut);
  shutRef.current = state.shut;

  const toggleShut = useCallback((name: string): void => {
    const cur = shutRef.current;
    const next = cur.includes(name) ? cur.filter((x) => x !== name) : [...cur, name];
    dispatch({ type: 'set_shut', names: next });
    try { localStorage.setItem(FOLDERS_SHUT_KEY, JSON.stringify(next)); } catch { /* blocked */ }
  }, []);

  const setPastMsg = useCallback(makeFieldSetter<'pastMsg'>(dispatch, 'pastMsg'), []);
  const setCabView = useCallback(makeFieldSetter<'cabView'>(dispatch, 'cabView'), []);
  const setPastQuery = useCallback(makeFieldSetter<'pastQuery'>(dispatch, 'pastQuery'), []);
  const setFolding = useCallback(makeFieldSetter<'folding'>(dispatch, 'folding'), []);
  const setFolderDraft = useCallback(makeFieldSetter<'folderDraft'>(dispatch, 'folderDraft'), []);
  const setNewFolder = useCallback(makeFieldSetter<'newFolder'>(dispatch, 'newFolder'), []);
  const setRenaming = useCallback(makeFieldSetter<'renaming'>(dispatch, 'renaming'), []);
  const setRenamingThread = useCallback(makeFieldSetter<'renamingThread'>(dispatch, 'renamingThread'), []);
  const setEditingTitle = useCallback(makeFieldSetter<'editingTitle'>(dispatch, 'editingTitle'), []);
  const setDropOn = useCallback(makeFieldSetter<'dropOn'>(dispatch, 'dropOn'), []);
  const setCabCounts = useCallback<Dispatch<SetStateAction<CabinetCounts>>>((updater) => {
    dispatch({ type: 'set_counts', updater });
  }, []);

  const undoDeleteRef = useRef<() => void>(() => {});

  const deleteWithUndo = useCallback((t: Thread): void => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    dispatch({ type: 'delete_start', thread: t });
    if (t.id === activeThreadId) onActiveThreadDeleted();
    removeThread(t.id);
    const label = t.title || lastLine(t) || 'chat';
    notify(`Deleted “${label}”`, {
      id: `undo-${t.id}`,
      duration: 6000,
      action: { label: 'Undo', onAction: () => undoDeleteRef.current() },
    });
    undoTimerRef.current = window.setTimeout(() => {
      dispatch({ type: 'delete_clear' });
      undoTimerRef.current = 0;
    }, 6000);
  }, [activeThreadId, onActiveThreadDeleted]);

  const deletedUndoRef = useRef(state.deletedUndo);
  deletedUndoRef.current = state.deletedUndo;

  const undoDelete = useCallback((): void => {
    const restored = deletedUndoRef.current;
    if (!restored) return;
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = 0;
    }
    notify.dismiss(`undo-${restored.id}`);
    dispatch({ type: 'delete_clear' });
    restoreThread(restored);
  }, []);
  undoDeleteRef.current = undoDelete;

  const fileInto = useCallback((id: string, folder: string): void => {
    fileThreads([id], folder);
    const name = folder.trim() || '~unfiled';
    if (shutRef.current.includes(name)) toggleShut(name);
  }, [toggleShut]);

  const pastQ = state.pastQuery.trim().toLowerCase();
  const shownThreads = useMemo(
    () => (pastQ
      ? state.threads.filter((t) => `${t.title} ${t.name} ${t.folder || ''} ${lastLine(t)}`.toLowerCase().includes(pastQ))
      : state.threads),
    [state.threads, pastQ],
  );
  const pastGroups = useMemo(
    () => state.folders
      .map((f) => ({ name: f, rows: shownThreads.filter((t) => (t.folder || '').trim() === f) }))
      .concat([{ name: '', rows: shownThreads.filter((t) => !(t.folder || '').trim()) }])
      .filter((g) => (pastQ ? g.rows.length > 0 : g.name !== '' || g.rows.length > 0 || state.folders.length > 0)),
    [state.folders, shownThreads, pastQ],
  );
  // All existing threads remain openable since Ned Kelly 100M is the single model.
  const listed = useMemo(() => new Set(state.threads.map((t) => t.key)), [state.threads]);

  return {
    threads: state.threads,
    folders: state.folders,
    pastMsg: state.pastMsg,
    setPastMsg,
    cabView: state.cabView,
    setCabView,
    cabCounts: state.cabCounts,
    setCabCounts,
    pastQuery: state.pastQuery,
    setPastQuery,
    pastQ,
    shownThreads,
    pastGroups,
    listed,
    folding: state.folding,
    setFolding,
    folderDraft: state.folderDraft,
    setFolderDraft,
    newFolder: state.newFolder,
    setNewFolder,
    renaming: state.renaming,
    setRenaming,
    renamingThread: state.renamingThread,
    setRenamingThread,
    editingTitle: state.editingTitle,
    setEditingTitle,
    deletedUndo: state.deletedUndo,
    deleteWithUndo,
    undoDelete,
    dropOn: state.dropOn,
    setDropOn,
    dragId,
    shut: state.shut,
    toggleShut,
    fileInto,
  };
}
