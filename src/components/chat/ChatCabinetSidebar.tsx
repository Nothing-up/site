import { lazy, Suspense, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { TabNav } from '../TabNav';
import { Tip } from '@/components/ui/tooltip';
import {
  ARCHIVE_FOLDER,
  addFolder,
  archiveThread,
  dropFolder,
  renameFolder,
  renameThread,
  type Thread,
} from '@/lib/conversations';
import { ago, lastLine, type Panes } from '@/lib/chatConsoleModel';

const MemoryCabinet = lazy(() => import('../CabinetPanels').then((m) => ({ default: m.MemoryCabinet })));
const LmsCabinet = lazy(() => import('../CabinetPanels').then((m) => ({ default: m.LmsCabinet })));
const ToolsCabinet = lazy(() => import('../CabinetPanels').then((m) => ({ default: m.ToolsCabinet })));

export type CabinetView = 'chats' | 'memory' | 'lms' | 'tools';

export interface CabinetCounts {
  memories: number | null;
  lmsDue: number | null;
  tools: number | null;
}

export interface ChatCabinetSidebarProps {
  shown: Panes;
  panes: Panes;
  setPanes: Dispatch<SetStateAction<Panes>>;
  cabView: CabinetView;
  setCabView: (v: CabinetView) => void;
  cabCounts: CabinetCounts;
  setCabCounts: Dispatch<SetStateAction<CabinetCounts>>;
  threads: Thread[];
  threadId: string;
  listed: Set<string>;
  folders: string[];
  pastQuery: string;
  setPastQuery: (v: string) => void;
  pastQ: string;
  pastGroups: { name: string; rows: Thread[] }[];
  pastMsg: string;
  newFolder: string | null;
  setNewFolder: Dispatch<SetStateAction<string | null>>;
  deletedUndo: Thread | null;
  undoDelete: () => void;
  shut: string[];
  toggleShut: (key: string) => void;
  dropOn: string | null;
  setDropOn: Dispatch<SetStateAction<string | null>>;
  dragId: MutableRefObject<string>;
  renaming: { from: string; to: string } | null;
  setRenaming: Dispatch<SetStateAction<{ from: string; to: string } | null>>;
  renamingThread: { id: string; title: string } | null;
  setRenamingThread: Dispatch<SetStateAction<{ id: string; title: string } | null>>;
  folding: string;
  setFolding: Dispatch<SetStateAction<string>>;
  folderDraft: string;
  setFolderDraft: Dispatch<SetStateAction<string>>;
  busy: boolean;
  startNewChat: () => void;
  closeAll: () => void;
  injectPrompt: (prompt: string) => void;
  openThread: (t: Thread) => void;
  fileInto: (id: string, folder: string) => void;
  deleteWithUndo: (t: Thread) => void;
}

export function ChatCabinetSidebar({
  shown,
  panes,
  setPanes,
  cabView,
  setCabView,
  cabCounts,
  setCabCounts,
  threads,
  threadId,
  listed,
  folders,
  pastQuery,
  setPastQuery,
  pastQ,
  pastGroups,
  pastMsg,
  newFolder,
  setNewFolder,
  deletedUndo,
  undoDelete,
  shut,
  toggleShut,
  dropOn,
  setDropOn,
  dragId,
  renaming,
  setRenaming,
  renamingThread,
  setRenamingThread,
  folding,
  setFolding,
  folderDraft,
  setFolderDraft,
  busy,
  startNewChat,
  closeAll,
  injectPrompt,
  openThread,
  fileInto,
  deleteWithUndo,
}: ChatCabinetSidebarProps) {
  return (
    <section id="consolepast" className={`consolecol consolepast${shown.past ? ' on' : ''}`} aria-label="cabinet" inert={!panes.past}>
      <div className="consolecolhead">
        <b>Cabinet</b>
        {cabView === 'chats' ? (
          <>
            <span className="note">{threads.length}</span>
            <Tip label="make a folder to file chats in"><button type="button" className="consolbtn" onClick={() => setNewFolder((v) => (v === null ? '' : null))} aria-pressed={newFolder !== null}>+ Folder</button></Tip>
          </>
        ) : null}
        <button type="button" className="consolbtn" onClick={() => { startNewChat(); setPanes((p) => ({ ...p, chat: true })); }} disabled={busy} title="start a new conversation with this model">+ New chat</button>
        {!panes.chat ? (
          <Tip label="minimise console (Esc)"><button type="button" className="consolbtn consolemin" onClick={closeAll} aria-label="minimise console">▾</button></Tip>
        ) : null}
      </div>
      <TabNav
        level="sub"
        ariaLabel="cabinet views"
        items={[
          { key: 'chats', label: `chats${threads.length ? ` (${threads.length})` : ''}`, title: 'saved threads, folders, archive, questions and kept pages', active: cabView === 'chats', onClick: () => setCabView('chats') },
          { key: 'memory', label: `memory${cabCounts.memories != null ? ` (${cabCounts.memories})` : ''}`, title: 'always-in-context core memories and recalled history', active: cabView === 'memory', onClick: () => setCabView('memory') },
          { key: 'lms', label: `LMS${cabCounts.lmsDue ? ` (${cabCounts.lmsDue})` : ''}`, title: 'Edith Cowan course objectives, practice and submissions', active: cabView === 'lms', onClick: () => setCabView('lms') },
          { key: 'tools', label: `tools${cabCounts.tools != null ? ` (${cabCounts.tools})` : ''}`, title: 'all 24 active tools across the 5 namespaces, safety tiers and sealed telemetry', active: cabView === 'tools', onClick: () => setCabView('tools') },
        ]}
      />
      {cabView === 'memory' ? (
        <Suspense fallback={<p className="note">opening…</p>}><MemoryCabinet onCount={(n) => setCabCounts((c) => ({ ...c, memories: n }))} /></Suspense>
      ) : cabView === 'lms' ? (
        <Suspense fallback={<p className="note">opening…</p>}><LmsCabinet
          onCount={(due) => setCabCounts((c) => ({ ...c, lmsDue: due }))}
          onPractise={(prompt) => injectPrompt(prompt)}
        /></Suspense>
      ) : cabView === 'tools' ? (
        <Suspense fallback={<p className="note">opening…</p>}><ToolsCabinet
          onCount={(n) => setCabCounts((c) => ({ ...c, tools: n }))}
          onTry={(prompt) => injectPrompt(prompt)}
        /></Suspense>
      ) : (<>
      <div className="consolepastsearch">
        <input
          type="search"
          value={pastQuery}
          onChange={(e) => setPastQuery(e.target.value)}
          placeholder="search titles, models, folders…"
          aria-label="search past chats"
        />
      </div>
      <datalist id="consolefolderlist">
        {folders.map((f) => <option key={f} value={f} />)}
      </datalist>
      <div className="consolepastlist">
        {newFolder !== null ? (
          <form
            className="consolefolderform"
            onSubmit={(e) => { e.preventDefault(); addFolder(newFolder); setNewFolder(null); }}
          >
            <input
              autoFocus
              value={newFolder}
              onChange={(e) => setNewFolder(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setNewFolder(null); } }}
              placeholder="the new folder's name"
              aria-label="the new folder's name"
            />
            <button type="submit" className="consolbtn" disabled={!newFolder.trim()}>make</button>
            <button type="button" className="consolepastdel" onClick={() => setNewFolder(null)} aria-label="cancel">×</button>
          </form>
        ) : null}
        {deletedUndo ? (
          <div className="consoleundo" role="status">
            <span>Deleted “{deletedUndo.title || lastLine(deletedUndo) || 'chat'}”</span>
            <button type="button" className="consolbtn" onClick={undoDelete}>Undo</button>
          </div>
        ) : null}
        {pastMsg ? <p className="consolewarn">{pastMsg}</p> : null}
        {threads.length === 0 ? <p className="note consolepastempty">No conversations yet. Ask a model something and it is kept here, in this browser and in Postgres.</p> : null}
        {pastQ && !pastGroups.length ? <p className="note consolepastempty">Nothing matches “{pastQuery.trim()}”.</p> : null}
        {pastGroups.map((g) => {
          const isShut = !pastQ && shut.includes(g.name || '~unfiled');
          return (
            <div
              key={g.name || '~unfiled'}
              className={`consolefolder${dropOn === g.name ? ' drop' : ''}${g.name ? '' : ' unfiled'}`}
              onDragOver={(e) => {
                if (!dragId.current) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dropOn !== g.name) setDropOn(g.name);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropOn((d) => (d === g.name ? null : d));
              }}
              onDrop={(e) => {
                e.preventDefault();
                const id = dragId.current;
                dragId.current = '';
                setDropOn(null);
                if (id) fileInto(id, g.name);
              }}
            >
              {renaming && renaming.from === g.name && g.name ? (
                <form
                  className="consolefolderform"
                  onSubmit={(e) => { e.preventDefault(); renameFolder(renaming.from, renaming.to); setRenaming(null); }}
                >
                  <input
                    autoFocus
                    value={renaming.to}
                    onChange={(e) => setRenaming({ from: renaming.from, to: e.target.value })}
                    onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setRenaming(null); } }}
                    aria-label={`rename the folder ${g.name}`}
                  />
                  <button type="submit" className="consolbtn" disabled={!renaming.to.trim()}>rename</button>
                  <button type="button" className="consolepastdel" onClick={() => setRenaming(null)} aria-label="cancel">×</button>
                </form>
              ) : (
                <div className="consolefolderhead">
                  <Tip label={isShut ? 'open this folder' : 'fold this folder shut'}><button
                    type="button"
                    className="consolefoldername"
                    onClick={() => toggleShut(g.name || '~unfiled')}
                    aria-expanded={!isShut}
                  >
                    <span className="consolefoldercaret" aria-hidden="true">{isShut ? '▸' : '▾'}</span>
                    <span className="consolefoldertext">{g.name || 'Unfiled'}</span>
                    <span className="consolefoldercount">{g.rows.length}</span>
                  </button></Tip>
                  {g.name ? (
                    <>
                      <Tip label="rename this folder"><button type="button" className="consolefolderact" onClick={() => setRenaming({ from: g.name, to: g.name })} aria-label={`rename the folder ${g.name}`}>✎</button></Tip>
                      <Tip label="remove this folder: its chats are kept, unfiled"><button type="button" className="consolefolderact" onClick={() => dropFolder(g.name)} aria-label={`remove the folder ${g.name}`}>×</button></Tip>
                    </>
                  ) : null}
                </div>
              )}
              {isShut ? null : g.rows.length === 0 ? (
                <p className="consolefolderempty">{g.name ? 'empty: drag a chat here, or use a chat’s folder button' : 'every chat is filed'}</p>
              ) : g.rows.map((t) => {
                const turns = t.messages.filter((m) => m.role === 'you').length;
                const here = listed.has(t.key);
                return (
                  <div key={t.id}>
                    <div
                      className={`consolepastrow${t.id === threadId ? ' active' : ''}`}
                      draggable
                      onDragStart={(e) => {
                        dragId.current = t.id;
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', t.title || t.id);
                      }}
                      onDragEnd={() => { dragId.current = ''; setDropOn(null); }}
                    >
                      <button type="button" className="consolepastopen" onClick={() => openThread(t)} disabled={!here} title={here ? `open ${t.title || 'this chat'} · drag it onto a folder to file it` : `${t.name} is not on the console's list now`}>
                        <span className="consolepasttitle">
                          {t.saved ? <span className="consolepaststar" aria-label="saved">★</span> : null}
                          {t.title || lastLine(t) || 'an untitled chat'}
                        </span>
                        <span className="consolepastmeta">{t.name}{here ? '' : ' (not on the list now)'} · {turns} turn{turns === 1 ? '' : 's'} · {ago(t.updatedAt)}{t.id === threadId ? ' · here' : ''}</span>
                        {lastLine(t) ? <span className="consolepastlast">{lastLine(t)}</span> : null}
                      </button>
                      <Tip label="rename this conversation"><button
                        type="button"
                        className={`consolepastfile${renamingThread?.id === t.id ? ' on' : ''}`}
                        draggable={false}
                        onClick={(e) => {
                          e.stopPropagation();
                          setRenamingThread((v) => (v?.id === t.id ? null : { id: t.id, title: t.title || lastLine(t) || '' }));
                        }}
                        aria-pressed={renamingThread?.id === t.id}
                        aria-label={`rename ${t.title || 'this chat'}`}
                      >✎</button></Tip>
                      <Tip label={t.folder ? `filed in ${t.folder}: move it` : 'file this chat in a folder'}><button
                        type="button"
                        className={`consolepastfile${folding === t.id ? ' on' : ''}`}
                        onClick={() => { setFolding((v) => (v === t.id ? '' : t.id)); setFolderDraft(t.folder || ''); }}
                        aria-pressed={folding === t.id}
                        aria-label={`file ${t.title || 'this chat'} in a folder`}
                      >
                        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M1.5 3.5h4.2l1.4 1.6h7.4v7.9H1.5z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>
                      </button></Tip>
                      <Tip label={(t.folder || '') === ARCHIVE_FOLDER ? 'restore from Archive' : 'archive this conversation'}><button
                        type="button"
                        className={`consolepastfile${(t.folder || '') === ARCHIVE_FOLDER ? ' on' : ''}`}
                        draggable={false}
                        onClick={(e) => { e.stopPropagation(); archiveThread(t.id); }}
                        aria-label={(t.folder || '') === ARCHIVE_FOLDER ? `unarchive ${t.title || 'this chat'}` : `archive ${t.title || 'this chat'}`}
                      >
                        {(t.folder || '') === ARCHIVE_FOLDER ? '⇡' : '⇣'}
                      </button></Tip>
                      <button
                        type="button"
                        className="consolepastdel"
                        draggable={false}
                        onClick={(e) => { e.stopPropagation(); deleteWithUndo(t); }}
                        disabled={busy && t.id === threadId}
                        title="delete this conversation (with undo)"
                        aria-label={`delete ${t.title || 'this chat'}`}
                      >×</button>
                    </div>
                    {renamingThread?.id === t.id ? (
                      <form
                        className="consolefolderform inrow"
                        onSubmit={(e) => {
                          e.preventDefault();
                          renameThread(t.id, renamingThread.title);
                          setRenamingThread(null);
                        }}
                      >
                        <input
                          autoFocus
                          value={renamingThread.title}
                          onChange={(e) => setRenamingThread({ id: t.id, title: e.target.value })}
                          onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setRenamingThread(null); } }}
                          placeholder="conversation title"
                          aria-label="conversation title"
                        />
                        <button type="submit" className="consolbtn">rename</button>
                        <button type="button" className="consolepastdel" onClick={() => setRenamingThread(null)} aria-label="cancel">×</button>
                      </form>
                    ) : null}
                    {folding === t.id ? (
                      <form
                        className="consolefolderform inrow"
                        onSubmit={(e) => { e.preventDefault(); fileInto(t.id, folderDraft); setFolding(''); }}
                      >
                        <input
                          autoFocus
                          list="consolefolderlist"
                          value={folderDraft}
                          onChange={(e) => setFolderDraft(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setFolding(''); } }}
                          placeholder="a folder, new or old; empty unfiles"
                          aria-label="the folder to file this chat in"
                        />
                        <button type="submit" className="consolbtn">{folderDraft.trim() ? 'file' : 'unfile'}</button>
                      </form>
                    ) : null}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      </>)}
    </section>
  );
}
