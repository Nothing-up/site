// Compact Run Locally modal triggered from the right-aligned action button in FactoryModes.astro.
// Replaces the dedicated "Run locally" tab with an OS-aware installer/CLI sheet reachable from any
// Factory page while keeping /factory/local available as a full guide.

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Modal, ModalClose, ModalTitle } from '@/components/ui/modal';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import '@/styles/run-locally-modal.css';

const RELEASE_VERSION = 'v0.4.0';
const RELEASES_BASE = 'https://github.com/Nothing-up/factory/releases/latest';
const RELEASE_DL = `https://github.com/Nothing-up/factory/releases/download/${RELEASE_VERSION}`;
const MAC_DMG_URL = `${RELEASE_DL}/Nothing.Up.Factory_0.4.0_aarch64.dmg`;
const WIN_EXE_URL = `${RELEASE_DL}/Nothing.Up.Factory_0.4.0_x64-setup.exe`;
const DESKTOP_SOURCE_URL = 'https://github.com/Nothing-up/factory/tree/main/apps/desktop';
const TUI_SOURCE_URL = 'https://github.com/Nothing-up/factory/tree/main/apps/tui';
const INSTALL_SH_URL = 'https://nothingup.org/install.sh';
const INSTALL_PS1_URL = 'https://nothingup.org/install.ps1';

type PlatformId = 'mac' | 'win' | 'tui';
type TuiMethod = 'curl' | 'wget' | 'ps' | 'uv';

const PLATFORMS: { id: PlatformId; label: string; badge: string }[] = [
  { id: 'mac', label: 'macOS', badge: 'Apple Silicon' },
  { id: 'win', label: 'Windows', badge: 'NVIDIA GPU' },
  { id: 'tui', label: 'Terminal / SSH', badge: 'Linux / Remote' },
];

const TUI_COMMANDS: Record<TuiMethod, { label: string; cmd: string }> = {
  curl: { label: 'curl', cmd: `curl -fsSL ${INSTALL_SH_URL} | sh && nothingup-tui` },
  wget: { label: 'wget', cmd: `wget -qO- ${INSTALL_SH_URL} | sh && nothingup-tui` },
  ps: { label: 'PowerShell', cmd: `irm ${INSTALL_PS1_URL} | iex; nothingup-tui` },
  uv: {
    label: 'uv',
    cmd: 'uv tool install --python 3.12 --with mlx --with mlx-lm "nothingup-tui @ git+https://github.com/Nothing-up/factory.git#subdirectory=apps/tui" && nothingup-tui',
  },
};

function RunLocallyButton({ isLocalPage = false }: { isLocalPage?: boolean }) {
  const [open, setOpen] = useState(false);
  const [detectedPlatform, setDetectedPlatform] = useState<PlatformId | null>(null);
  const [platform, setPlatform] = useState<PlatformId>('mac');
  const [tuiMethod, setTuiMethod] = useState<TuiMethod>('curl');
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes('win')) {
      setDetectedPlatform('win');
      setPlatform('win');
      setTuiMethod('ps');
    } else if (ua.includes('mac')) {
      setDetectedPlatform('mac');
      setPlatform('mac');
      setTuiMethod('curl');
    } else {
      setDetectedPlatform('tui');
      setPlatform('tui');
      setTuiMethod('curl');
    }
  }, []);

  const copyCommand = (cmd: string) => {
    void navigator.clipboard?.writeText(cmd);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const nextIndex = (index + (e.key === 'ArrowRight' ? 1 : PLATFORMS.length - 1)) % PLATFORMS.length;
    setPlatform(PLATFORMS[nextIndex].id);
  };

  const activeTuiCmd = TUI_COMMANDS[tuiMethod].cmd;
  const activeSourceUrl = platform === 'tui' ? TUI_SOURCE_URL : DESKTOP_SOURCE_URL;

  return (
    <>
      <button
        type="button"
        className={`ff-mode-local${isLocalPage ? ' current' : ''}`}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Run the open-source Factory locally on Mac, Windows, or Linux for $0."
      >
        <svg className="ff-mode-local-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3v12" />
          <path d="m7 10 5 5 5-5" />
          <path d="M5 21h14" />
        </svg>
        <span>Run locally</span>
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        veil="rlm-backdrop"
        className="rlm"
        initialFocus={() => closeRef.current}
      >
        <div className="rlm-head">
          <div>
            <div className="rlm-kicker">$0 local compute · {RELEASE_VERSION}</div>
            <ModalTitle>Run the Factory locally</ModalTitle>
          </div>
          <ModalClose ref={closeRef} className="rlm-close" aria-label="Close">
            ×
          </ModalClose>
        </div>

        <p className="rlm-lede">
          Download the exact open-source factory that built Ned Kelly — run it on your own hardware for <b>$0</b>, Apache-2.0, offline after setup.
        </p>

        <div className="rlm-tabs" role="tablist" aria-label="Choose platform">
          {PLATFORMS.map((item, idx) => {
            const isSelected = platform === item.id;
            const isDetected = detectedPlatform === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                className="rlm-tab"
                onClick={() => setPlatform(item.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                <span>{item.label}</span>
                <span className={`rlm-tab-tag${isDetected ? ' detected' : ''}`}>
                  {isDetected ? 'Detected' : item.badge}
                </span>
              </button>
            );
          })}
        </div>

        <div className="rlm-panel" role="tabpanel">
          {platform === 'mac' && (
            <>
              <div className="rlm-panel-head">
                <div>
                  <h3 className="rlm-panel-title">macOS · Apple Silicon</h3>
                  <p className="rlm-panel-desc">
                    Desktop app for M1–M4 Macs. Sets up Apple’s local training engine automatically on first launch.
                  </p>
                </div>
                <span className="rlm-badge">macOS</span>
              </div>
              <div className="rlm-cta-row">
                <a href={MAC_DMG_URL} target="_blank" rel="noopener noreferrer" className="rlm-cta">
                  Download macOS (.dmg) ↗
                </a>
                <span className="rlm-hint">~3 MB installer · {RELEASE_VERSION}</span>
              </div>
            </>
          )}

          {platform === 'win' && (
            <>
              <div className="rlm-panel-head">
                <div>
                  <h3 className="rlm-panel-title">Windows · NVIDIA GPU</h3>
                  <p className="rlm-panel-desc">
                    Desktop app for Windows PCs with an NVIDIA graphics card. Sets up the local GPU engine automatically on first launch.
                  </p>
                </div>
                <span className="rlm-badge">Windows</span>
              </div>
              <div className="rlm-cta-row">
                <a href={WIN_EXE_URL} target="_blank" rel="noopener noreferrer" className="rlm-cta">
                  Download Windows (.exe) ↗
                </a>
                <span className="rlm-hint">PC installer · {RELEASE_VERSION}</span>
              </div>
            </>
          )}

          {platform === 'tui' && (
            <>
              <div className="rlm-panel-head">
                <div>
                  <h3 className="rlm-panel-title">Terminal app · nothingup-tui</h3>
                  <p className="rlm-panel-desc">
                    Lightweight terminal interface for local machines or remote GPU servers over SSH (<code>--remote</code>).
                  </p>
                </div>
                <span className="rlm-badge">Terminal</span>
              </div>
              <div className="rlm-method-bar">
                <span className="rlm-method-label">Install &amp; run</span>
                <div className="rlm-methods" role="group" aria-label="Install method">
                  {(Object.keys(TUI_COMMANDS) as TuiMethod[]).map((method) => (
                    <button
                      key={method}
                      type="button"
                      className="rlm-method"
                      aria-pressed={tuiMethod === method}
                      onClick={() => {
                        setTuiMethod(method);
                        setCopied(false);
                      }}
                    >
                      {TUI_COMMANDS[method].label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rlm-cmd-box">
                <code className="rlm-cmd">{activeTuiCmd}</code>
                <button type="button" className="rlm-copy" onClick={() => copyCommand(activeTuiCmd)}>
                  {copied ? 'Copied ✓' : 'Copy'}
                </button>
              </div>
            </>
          )}
        </div>

        <div className="rlm-foot">
          <span>{RELEASE_VERSION} · Apache-2.0</span>
          <div className="rlm-foot-links">
            <a href={RELEASES_BASE} target="_blank" rel="noopener noreferrer">
              Releases ↗
            </a>
            <a href={activeSourceUrl} target="_blank" rel="noopener noreferrer">
              Source ↗
            </a>
            <a href="/factory/local" onClick={() => setOpen(false)}>
              Full guide →
            </a>
          </div>
        </div>
      </Modal>
    </>
  );
}

export default withErrorBoundary(RunLocallyButton, 'RunLocallyButton');
