// Download Windows Desktop App modal (native accessible <dialog>).
import { useEffect, useRef } from 'react';
import { CheckCircle2, Download, HardDrive, Monitor, WifiOff, X } from 'lucide-react';

export function DownloadModal({ open, onClose, installerInfo = null }) {
  const ref = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);

  const version = installerInfo?.version || '2.2.0';
  const sizeLabel = installerInfo?.sizeLabel || '115.8 MB';
  const isLocalHost =
    typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
  const downloadUrl =
    installerInfo?.url ||
    (isLocalHost
      ? './downloads/TypingWarrior-Setup.exe'
      : `https://github.com/Suryanaidu123/StickyMan/releases/download/v${version}/TypingWarrior-Setup.exe`);
  const ready = installerInfo?.ready ?? true;

  return (
    <dialog
      ref={ref}
      className="cyber-dialog"
      style={{ maxWidth: 'min(580px, calc(100vw - 28px))' }}
      aria-labelledby="dl-title"
      closedby="any"
      onClose={onClose}
    >
      <div className="dialog-inner">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 id="dl-title" className="dialog-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Monitor size={22} color="#00e5ff" /> TYPING WARRIOR for Windows
          </h1>
          <button type="button" className="btn btn-icon btn-ghost" onClick={onClose} aria-label="Close download dialog">
            <X size={16} />
          </button>
        </div>

        <p style={{ margin: 0, color: 'var(--text-soft)', lineHeight: 1.55, fontSize: '0.92rem' }}>
          Install the native Windows desktop application for full offline gameplay, encrypted local sessions, and permanent offline MP3/WAV/OGG personal playlists.
        </p>

        <div className="results-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
          <div className="stat-tile">
            <span className="k">Version</span>
            <span className="v" style={{ fontSize: '1.1rem', color: 'var(--cyan)' }}>v{version}</span>
          </div>
          <div className="stat-tile">
            <span className="k">Installer Size</span>
            <span className="v" style={{ fontSize: '1rem' }}>{sizeLabel}</span>
          </div>
          <div className="stat-tile">
            <span className="k">Platform</span>
            <span className="v" style={{ fontSize: '1rem' }}>Win 10/11</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.86rem', color: 'var(--text-soft)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <WifiOff size={15} color="#facc15" /> Works 100% offline after your first online sign-in
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <HardDrive size={15} color="#4ade80" /> Imported songs saved permanently in Windows AppData
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={15} color="#38bdf8" /> Syncs account progress, coins &amp; weapons automatically when online
          </div>
        </div>

        <div style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(0,0,0,0.32)', border: '1px solid var(--border-subtle)', fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
          <strong style={{ color: 'var(--text-main)' }}>Installation:</strong> Download <code>TypingWarrior-Setup.exe</code>, run the installer, launch <strong>TYPING WARRIOR</strong>, and sign in once online to unlock full offline mode.
        </div>

        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          <strong>System Requirements:</strong> Windows 10 or Windows 11 (64-bit) · 4 GB RAM · 300 MB free disk space.
        </div>

        <div className="dialog-actions" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a
              href={`./downloads/TypingWarrior-v${version}-release-signed.apk`}
              download={`TypingWarrior-v${version}-release-signed.apk`}
              className="btn btn-ghost"
              style={{ textDecoration: 'none', borderColor: 'rgba(74,222,128,0.45)', color: '#4ade80' }}
            >
              <Download size={15} /> Android APK (10.1 MB)
            </a>
            <a
              href={downloadUrl}
              download="TypingWarrior-Setup.exe"
              className={`btn btn-primary ${ready ? '' : 'btn-disabled'}`}
              style={{ textDecoration: 'none' }}
            >
              <Download size={16} /> Windows .EXE
            </a>
          </div>
        </div>
      </div>
    </dialog>
  );
}

