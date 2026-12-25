// Real Incremental Shared-Bundle Update & History Modal for TYPING WARRIOR (Web + Windows).
import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, DownloadCloud, History, RefreshCw, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { APP_VERSION, getUpdateManifestUrl, UPDATE_HISTORY } from '../config/gameConfig';
import { isDesktopApp } from '../engine/syncEngine';

export function UpdateModal({ open, onClose, initialCheck = null, onUpdateStateChanged }) {
  const ref = useRef(null);
  const desktop = isDesktopApp();
  const [checking, setChecking] = useState(false);
  const [applying, setApplying] = useState(false);
  const [readyToRestart, setReadyToRestart] = useState(false);
  const [localCheck, setLocalCheck] = useState(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');
  const [deskState, setDeskState] = useState(null);

  const checkResult = localCheck ?? initialCheck;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (!open || !desktop) return;
    window.suryacoreDesktop?.updateState?.().then((st) => setDeskState(st)).catch(() => {});
    const unsub = window.suryacoreDesktop?.onUpdateProgress?.((p) => setProgress(p));
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [open, desktop]);

  const manifestUrl = getUpdateManifestUrl();

  const handleCheck = async () => {
    setChecking(true);
    setError('');
    try {
      if (desktop && window.suryacoreDesktop?.updateCheck) {
        const res = await window.suryacoreDesktop.updateCheck(manifestUrl);
        if (!res.ok) setError(res.error || 'Could not reach update server.');
        else {
          setLocalCheck(res);
          onUpdateStateChanged?.(res);
        }
      } else {
        const res = await fetch(manifestUrl, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const manifest = await res.json();
        const webResult = {
          ok: true,
          updateAvailable: manifest.version !== APP_VERSION,
          currentVersion: APP_VERSION,
          latestVersion: manifest.version,
          releaseNotes: manifest.releaseNotes || '',
          updateHistory: manifest.updateHistory || UPDATE_HISTORY,
          changedFiles: manifest.fileCount || 0,
          changedBytes: manifest.totalBytes || 0,
        };
        setLocalCheck(webResult);
        onUpdateStateChanged?.(webResult);
      }
    } catch (err) {
      setError(err.message || 'Unable to check for updates right now.');
    } finally {
      setChecking(false);
    }
  };

  const handleApply = async () => {
    if (!desktop || !window.suryacoreDesktop?.updateApply) return;
    setApplying(true);
    setError('');
    setProgress({ percent: 0, file: 'Checking manifest...' });
    try {
      const res = await window.suryacoreDesktop.updateApply(manifestUrl);
      if (!res.ok) {
        setError(res.error || 'Update failed safely.');
      } else {
        setDeskState({ ...res.state, canRollback: true });
        setReadyToRestart(true);
        onUpdateStateChanged?.({ updateAvailable: false, latestVersion: res.state?.activeVersion });
      }
    } catch (err) {
      setError(err.message || 'Update failed.');
    } finally {
      setApplying(false);
    }
  };

  const handleRestart = () => {
    if (desktop && window.suryacoreDesktop?.updateRestart) {
      window.suryacoreDesktop.updateRestart();
    } else {
      window.location.reload();
    }
  };

  const handleRollback = async () => {
    if (!desktop || !window.suryacoreDesktop?.updateRollback) return;
    setError('');
    await window.suryacoreDesktop.updateRollback();
  };

  const activeVer = deskState?.activeVersion || APP_VERSION;
  const historyList = checkResult?.updateHistory?.length
    ? checkResult.updateHistory
    : UPDATE_HISTORY;

  return (
    <dialog
      ref={ref}
      className="cyber-dialog"
      style={{ maxWidth: 'min(580px, calc(100vw - 28px))' }}
      aria-labelledby="upd-title"
      closedby="any"
      onClose={onClose}
    >
      <div className="dialog-inner">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 id="upd-title" className="dialog-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <DownloadCloud size={22} color="#00e5ff" /> Shared Game Updates
          </h1>
          <button type="button" className="btn btn-icon btn-ghost" onClick={onClose} aria-label="Close updates dialog">
            <X size={16} />
          </button>
        </div>

        <div className="results-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
          <div className="stat-tile">
            <span className="k">Active Version</span>
            <span className="v" style={{ fontSize: '1.08rem', color: 'var(--cyan)' }}>v{activeVer}</span>
          </div>
          <div className="stat-tile">
            <span className="k">Latest Shared</span>
            <span className="v" style={{ fontSize: '1.08rem' }}>v{checkResult?.latestVersion || APP_VERSION}</span>
          </div>
          <div className="stat-tile">
            <span className="k">Platform</span>
            <span className="v" style={{ fontSize: '0.95rem' }}>{desktop ? 'Windows OTA' : 'Website'}</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', color: 'var(--text-soft)' }}>
          <ShieldCheck size={15} color="#4ade80" />
          Every incremental update is SHA-256 verified before install. Your music, vault, coins &amp; progress are never overwritten.
        </div>

        {checkResult?.updateAvailable && !readyToRestart && (
          <div style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(250,204,21,0.12)', border: '1px solid rgba(250,204,21,0.45)', fontSize: '0.88rem' }}>
            <strong style={{ color: '#facc15' }}>Update v{checkResult.latestVersion} available!</strong>
            <div style={{ color: 'var(--text-soft)', marginTop: 4 }}>
              {checkResult.releaseNotes || 'New shared gameplay update ready.'}
              {desktop && checkResult.changedFiles > 0 && (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  Incremental download: {checkResult.changedFiles} changed file(s) ({((checkResult.changedBytes || 0) / 1024).toFixed(0)} KB)
                </div>
              )}
            </div>
          </div>
        )}

        {checkResult && !checkResult.updateAvailable && !readyToRestart && (
          <div style={{ padding: '10px 14px', borderRadius: 12, background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.38)', color: '#4ade80', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} /> You are running the latest shared game version (v{activeVer}).
          </div>
        )}

        {applying && progress && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-soft)' }}>
              <span>Verifying &amp; installing: {progress.file}</span>
              <span>{progress.percent}%</span>
            </div>
            <div style={{ height: 8, borderRadius: 999, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${progress.percent}%`, background: 'linear-gradient(90deg, #00e5ff, #4ade80)', transition: 'width 0.15s ease' }} />
            </div>
          </div>
        )}

        {readyToRestart && (
          <div style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(34,197,94,0.16)', border: '1px solid rgba(34,197,94,0.45)', color: '#4ade80', fontSize: '0.9rem' }}>
            Update verified and installed safely! Restart now to switch to the new shared version.
          </div>
        )}

        {error && (
          <div style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(255,51,102,0.14)', border: '1px solid rgba(255,51,102,0.4)', color: '#ff809f', fontSize: '0.84rem' }}>
            {error}
          </div>
        )}

        <div style={{ maxHeight: 160, overflowY: 'auto', paddingRight: 4, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <History size={13} /> UPDATE HISTORY
          </div>
          {historyList.map((h) => (
            <div key={h.version} style={{ padding: '8px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', fontSize: '0.82rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                <span style={{ color: 'var(--cyan)' }}>v{h.version}</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>{h.date || h.installedAt?.slice(0, 10) || ''}</span>
              </div>
              <div style={{ color: 'var(--text-soft)', marginTop: 2 }}>{h.summary || h.notes}</div>
            </div>
          ))}
        </div>

        <div className="dialog-actions" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-ghost" onClick={handleCheck} disabled={checking || applying}>
              <RefreshCw size={14} className={checking ? 'spin' : ''} /> {checking ? 'Checking...' : 'Check Updates'}
            </button>
            {desktop && deskState?.canRollback && (
              <button type="button" className="btn btn-ghost" onClick={handleRollback} disabled={applying}>
                <RotateCcw size={14} /> Rollback
              </button>
            )}
          </div>

          {readyToRestart ? (
            <button type="button" className="btn btn-primary" onClick={handleRestart}>
              <RefreshCw size={15} /> Restart Now
            </button>
          ) : checkResult?.updateAvailable && desktop ? (
            <button type="button" className="btn btn-primary" onClick={handleApply} disabled={applying}>
              <DownloadCloud size={15} /> {applying ? 'Installing...' : 'Install Update'}
            </button>
          ) : checkResult?.updateAvailable ? (
            <button type="button" className="btn btn-primary" onClick={handleRestart}>
              <RefreshCw size={15} /> Refresh Website
            </button>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
          )}
        </div>
      </div>
    </dialog>
  );
}
