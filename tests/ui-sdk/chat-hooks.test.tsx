import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cabinetReducer,
  FOLDERS_SHUT_KEY,
  initialCabinetState,
  useCabinetArchive,
} from '@/components/chat/hooks/useCabinetArchive';
import {
  nextPanesOnToggle,
  PANES_STORAGE_KEY,
  PINNED_STORAGE_KEY,
  useDrawerPanes,
} from '@/components/chat/hooks/useDrawerPanes';
import { saveThread, type Thread } from '@/lib/conversations';

function makeThread(id: string, title: string, folder?: string): Thread {
  return {
    id,
    key: 'ned-kelly-100m',
    name: 'Ned Kelly 100M',
    kind: 'thorp',
    model: null,
    shipKey: 'ned-kelly-100m',
    href: '/chat',
    title,
    folder,
    saved: false,
    createdAt: 1000,
    updatedAt: 2000,
    messages: [{ role: 'you', text: `hi from ${title}` }],
  };
}

describe('useCabinetArchive reducer & hook', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('handles sync, set_field, set_counts, shut toggles, and undo-delete reducer transitions', () => {
    const t1 = makeThread('t1', 'First chat', 'Work');
    const t2 = makeThread('t2', 'Second chat');

    let state = cabinetReducer(initialCabinetState, {
      type: 'sync',
      threads: [t1, t2],
      folders: ['Work'],
    });
    expect(state.threads).toHaveLength(2);
    expect(state.folders).toEqual(['Work']);

    state = cabinetReducer(state, { type: 'set_field', field: 'pastQuery', value: 'second' });
    expect(state.pastQuery).toBe('second');

    state = cabinetReducer(state, { type: 'set_field', field: 'folding', value: 'Work' });
    state = cabinetReducer(state, { type: 'set_field', field: 'folderDraft', value: 'Notes' });
    state = cabinetReducer(state, { type: 'set_field', field: 'newFolder', value: 'Drafts' });
    state = cabinetReducer(state, { type: 'set_field', field: 'renaming', value: { from: 'Work', to: 'Projects' } });
    state = cabinetReducer(state, { type: 'set_field', field: 'renamingThread', value: { id: 't1', title: 'Renamed' } });
    state = cabinetReducer(state, { type: 'set_field', field: 'editingTitle', value: 'Inline Title' });
    state = cabinetReducer(state, { type: 'set_field', field: 'dropOn', value: 'Work' });
    expect(state.folding).toBe('Work');
    expect(state.folderDraft).toBe('Notes');
    expect(state.newFolder).toBe('Drafts');
    expect(state.renaming).toEqual({ from: 'Work', to: 'Projects' });
    expect(state.renamingThread).toEqual({ id: 't1', title: 'Renamed' });
    expect(state.editingTitle).toBe('Inline Title');
    expect(state.dropOn).toBe('Work');

    state = cabinetReducer(state, {
      type: 'set_counts',
      updater: (prev) => ({ ...prev, memories: 4, tools: 7 }),
    });
    expect(state.cabCounts).toEqual({ memories: 4, tools: 7 });

    state = cabinetReducer(state, { type: 'toggle_shut', name: 'Work' });
    expect(state.shut).toEqual(['Work']);
    state = cabinetReducer(state, { type: 'toggle_shut', name: 'Work' });
    expect(state.shut).toEqual([]);

    state = cabinetReducer(state, { type: 'delete_start', thread: t1 });
    expect(state.deletedUndo).toEqual(t1);
    state = cabinetReducer(state, { type: 'delete_clear' });
    expect(state.deletedUndo).toBeNull();
  });

  it('persists shut folders and supports delete-with-undo timeout & restore', () => {
    const t1 = makeThread('t-del-1', 'Delete me', 'Archive');
    saveThread(t1);

    const onActiveDeleted = vi.fn();
    const { result } = renderHook(() =>
      useCabinetArchive({ activeThreadId: t1.id, onActiveThreadDeleted: onActiveDeleted }),
    );

    act(() => {
      result.current.toggleShut('Archive');
    });
    expect(result.current.shut).toEqual(['Archive']);
    expect(JSON.parse(localStorage.getItem(FOLDERS_SHUT_KEY) || '[]')).toEqual(['Archive']);

    act(() => {
      result.current.deleteWithUndo(t1);
    });
    expect(onActiveDeleted).toHaveBeenCalledTimes(1);
    expect(result.current.deletedUndo?.id).toBe(t1.id);

    // Undo restores before the 6s timer expires.
    act(() => {
      result.current.undoDelete();
    });
    expect(result.current.deletedUndo).toBeNull();
    expect(result.current.threads.some((t) => t.id === t1.id)).toBe(true);

    // Deleting again clears undo banner automatically after 6s.
    act(() => {
      result.current.deleteWithUndo(t1);
    });
    expect(result.current.deletedUndo?.id).toBe(t1.id);
    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(result.current.deletedUndo).toBeNull();
  });
});

describe('useDrawerPanes focus & persistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('enforces responsive pane exclusivity at <= 760px, returns to chat when toggling off, and opens chat companion on desktop', () => {
    expect(nextPanesOnToggle({ past: false, chat: true, set: false }, 'past', 600)).toEqual({
      past: true,
      chat: false,
      set: false,
    });
    // Toggling off an open mobile sub-pane returns cleanly to Chat instead of closing the drawer.
    expect(nextPanesOnToggle({ past: true, chat: false, set: false }, 'past', 390)).toEqual({
      past: false,
      chat: true,
      set: false,
    });
    expect(nextPanesOnToggle({ past: false, chat: false, set: true }, 'set', 390)).toEqual({
      past: false,
      chat: true,
      set: false,
    });
    // Switching directly from History to Settings on mobile stays strictly single-pane.
    expect(nextPanesOnToggle({ past: true, chat: false, set: false }, 'set', 390)).toEqual({
      past: false,
      chat: false,
      set: true,
    });
    // Toggling chat off on mobile closes the drawer.
    expect(nextPanesOnToggle({ past: false, chat: true, set: false }, 'chat', 390)).toEqual({
      past: false,
      chat: false,
      set: false,
    });
    // Desktop companion behavior remains intact.
    expect(nextPanesOnToggle({ past: false, chat: false, set: false }, 'set', 1200)).toEqual({
      past: false,
      chat: true,
      set: true,
    });
    expect(nextPanesOnToggle({ past: false, chat: true, set: false }, 'set', 1200)).toEqual({
      past: false,
      chat: true,
      set: true,
    });
  });

  it('backToChat / showChatOnly resets mobile sub-panes cleanly to chat-only', () => {
    const { result } = renderHook(() => useDrawerPanes({ initialOpen: true }));
    act(() => {
      result.current.setPanes({ past: true, chat: false, set: false });
    });
    expect(result.current.panes).toEqual({ past: true, chat: false, set: false });

    act(() => {
      result.current.backToChat();
    });
    expect(result.current.panes).toEqual({ past: false, chat: true, set: false });

    act(() => {
      result.current.setPanes({ past: false, chat: false, set: true });
    });
    act(() => {
      result.current.showChatOnly();
    });
    expect(result.current.panes).toEqual({ past: false, chat: true, set: false });
  });

  it('persists open panes & pinned state and restores last focused element in closeAll()', () => {
    const rafQueue: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      rafQueue.push(cb);
      return rafQueue.length;
    });

    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();

    const { result } = renderHook(() => useDrawerPanes({ initialOpen: false }));
    expect(result.current.open).toBe(false);

    act(() => {
      result.current.togglePane('chat');
    });
    expect(result.current.open).toBe(true);
    expect(result.current.lastFocusedRef.current).toBe(trigger);
    expect(JSON.parse(localStorage.getItem(PANES_STORAGE_KEY) || 'null')).toEqual({
      past: false,
      chat: true,
      set: false,
    });

    act(() => {
      result.current.togglePinned();
    });
    expect(result.current.pinned).toBe(true);
    expect(localStorage.getItem(PINNED_STORAGE_KEY)).toBe('1');

    // Move focus away while open and ensure closeAll restores trigger.
    const inner = document.createElement('button');
    document.body.appendChild(inner);
    inner.focus();

    act(() => {
      result.current.closeAll();
    });
    expect(result.current.open).toBe(false);
    while (rafQueue.length) rafQueue.shift()!(0);
    expect(document.activeElement).toBe(trigger);
    expect(result.current.lastFocusedRef.current).toBeNull();

    trigger.remove();
    inner.remove();
  });
});
