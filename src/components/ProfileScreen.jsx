import { useState } from 'react';
import { Award, Check, CheckCircle2, Crown, Edit3, Flame, Trophy, Zap } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/dailyChallenges';
import { getEquippedWeaponStats } from '../engine/economySystem';
import { getRankInfo } from '../engine/saveSystem';
import { CoinCounter, GoldCoin } from './GoldCoin';

function MiniLineChart({ data, color = '#00e5ff', maxValue, label, unit = '' }) {
  const width = 520;
  const height = 160;
  const padX = 32;
  const padY = 20;

  if (!data || data.length < 2) {
    return (
      <div
        style={{
          height: 160,
          display: 'grid',
          placeItems: 'center',
          color: 'var(--text-muted)',
          fontSize: '0.88rem',
          border: '1px dashed var(--border-subtle)',
          borderRadius: 12,
        }}
      >
        Complete at least 2 battles to unlock your {label} chart.
      </div>
    );
  }

  const max = maxValue || Math.max(10, ...data) * 1.15;
  const min = maxValue ? 0 : Math.max(0, Math.min(...data) * 0.8);
  const span = Math.max(1, max - min);

  const pts = data.map((v, i) => {
    const x = padX + (i / (data.length - 1)) * (width - padX * 2);
    const y = height - padY - ((v - min) / span) * (height - padY * 2);
    return { x, y, v };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${height - padY} L ${pts[0].x.toFixed(1)} ${height - padY} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 170 }} role="img" aria-label={`${label} trend chart`}>
      <defs>
        <linearGradient id={`grad-${label}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((t) => {
        const y = padY + t * (height - padY * 2);
        const val = Math.round(max - t * span);
        return (
          <g key={t}>
            <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="rgba(148,163,184,0.14)" strokeDasharray="4 4" />
            <text x={padX - 6} y={y + 4} textAnchor="end" fill="#64748b" fontSize="10" fontFamily="JetBrains Mono, monospace">
              {val}{unit}
            </text>
          </g>
        );
      })}
      <path d={areaPath} fill={`url(#grad-${label})`} />
      <path d={linePath} fill="none" stroke={color} strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="3.6" fill={color} stroke="#050712" strokeWidth="1.5">
          <title>{p.v}{unit}</title>
        </circle>
      ))}
    </svg>
  );
}

export function ProfileScreen({ save, onUpdateName, session, onOpenAuth, onLogout }) {
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(save.playerName);
  const rank = getRankInfo(save.xp);
  const eqStats = getEquippedWeaponStats(save);
  const unlockedAch = new Set(save.claimedAchievementIds || []);
  const practiceMin = Math.round((save.totalPracticeSec || 0) / 60);

  const histChrono = [...save.history].reverse().slice(-15);
  const wpmSeries = histChrono.map((h) => h.wpm);
  const accSeries = histChrono.map((h) => h.accuracy);

  const avgWpm =
    save.history.length > 0
      ? Math.round(save.history.reduce((sum, h) => sum + (h.wpm || 0), 0) / save.history.length)
      : 0;
  const avgAcc =
    save.history.length > 0
      ? (save.history.reduce((sum, h) => sum + (h.accuracy || 0), 0) / save.history.length).toFixed(1)
      : '0.0';

  const commitName = () => {
    const clean = nameInput.trim().slice(0, 20) || 'CyberWarrior';
    onUpdateName(clean);
    setNameInput(clean);
    setEditing(false);
  };

  return (
    <main className="page-container">
      {/* Account status bar */}
      <section className="glass-panel" style={{ padding: '14px 22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ fontSize: '0.9rem', color: 'var(--text-soft)' }}>
          {session ? (
            <>Signed in as <strong style={{ color: 'var(--cyan)' }}>{session.username}</strong> ({session.email}) · {session.provider === 'supabase' ? 'Cloud Synced' : 'Secured Local Account'}</>
          ) : (
            <>Playing as guest — register or login to save your progress across sessions.</>
          )}
        </div>
        {session ? (
          <button type="button" className="btn btn-ghost" style={{ padding: '7px 14px', fontSize: '0.84rem' }} onClick={onLogout}>
            Logout
          </button>
        ) : (
          <button type="button" className="btn btn-primary" style={{ padding: '7px 14px', fontSize: '0.84rem' }} onClick={onOpenAuth}>
            Login / Register
          </button>
        )}
      </section>

      {/* Player Header Card */}
      <section className="glass-panel" style={{ padding: 28, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 18,
              background: `linear-gradient(135deg, ${rank.color}33, rgba(0,229,255,0.18))`,
              border: `1.5px solid ${rank.color}`,
              display: 'grid',
              placeItems: 'center',
              color: rank.color,
            }}
          >
            <Crown size={34} />
          </div>
          <div>
            {editing ? (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  type="text"
                  value={nameInput}
                  maxLength={20}
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && commitName()}
                  autoFocus
                  style={{
                    background: 'rgba(0,0,0,0.45)',
                    border: '1px solid var(--border-cyan)',
                    borderRadius: 8,
                    padding: '6px 10px',
                    color: '#fff',
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.1rem',
                  }}
                />
                <button type="button" className="btn btn-primary btn-icon" onClick={commitName} aria-label="Save player name">
                  <Check size={16} />
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h1 className="page-title" style={{ fontSize: '1.8rem' }}>{save.playerName}</h1>
                <button type="button" className="btn btn-ghost btn-icon" style={{ width: 30, height: 30 }} onClick={() => setEditing(true)} aria-label="Edit player name">
                  <Edit3 size={14} />
                </button>
              </div>
            )}
            <div style={{ fontFamily: 'var(--font-hud)', fontSize: '1rem', marginTop: 4, color: rank.color, fontWeight: 700 }}>
              {rank.rank} · Tier {rank.rankIndex} · {save.xp.toLocaleString()} XP
            </div>
          </div>
        </div>

        <div style={{ minWidth: 260, flex: '0 1 340px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-hud)', fontSize: '0.86rem', marginBottom: 6 }}>
            <span style={{ color: 'var(--text-muted)' }}>NEXT RANK: {rank.nextRank}</span>
            <strong style={{ color: 'var(--cyan)' }}>{Math.round(rank.progress * 100)}%</strong>
          </div>
          <div className="xp-bar-track">
            <div className="xp-bar-fill" style={{ width: `${Math.round(rank.progress * 100)}%` }} />
          </div>
        </div>
      </section>

      {/* Career Stats */}
      <section className="results-grid">
        <div className="stat-tile">
          <span className="k">Best WPM</span>
          <span className="v" style={{ color: 'var(--cyan)' }}>{save.bestWpm}</span>
        </div>
        <div className="stat-tile">
          <span className="k">Average WPM</span>
          <span className="v">{avgWpm}</span>
        </div>
        <div className="stat-tile">
          <span className="k">Best Accuracy</span>
          <span className="v" style={{ color: 'var(--emerald)' }}>{save.bestAccuracy}%</span>
        </div>
        <div className="stat-tile">
          <span className="k">Avg Accuracy</span>
          <span className="v">{avgAcc}%</span>
        </div>
        <div className="stat-tile">
          <span className="k">Highest Combo</span>
          <span className="v" style={{ color: 'var(--gold)' }}>{save.highestCombo}x</span>
        </div>
        <div className="stat-tile">
          <span className="k">Enemies Defeated</span>
          <span className="v" style={{ color: '#c084fc' }}>{save.totalEnemiesDefeated}</span>
        </div>
        <div className="stat-tile">
          <span className="k">Total Battles</span>
          <span className="v">{save.totalBattles}</span>
        </div>
        <div className="stat-tile">
          <span className="k">Highest Level</span>
          <span className="v" style={{ color: 'var(--cyan)' }}>LVL {save.unlockedLevel}</span>
        </div>
        <div className="stat-tile">
          <span className="k">Coins</span>
          <span className="v" style={{ color: '#facc15' }}>{(save.coins || 0).toLocaleString()}</span>
        </div>
        <div className="stat-tile">
          <span className="k">Strength</span>
          <span className="v" style={{ color: '#f97316' }}>{eqStats.playerStrength}</span>
        </div>
        <div className="stat-tile">
          <span className="k">Equipped</span>
          <span className="v" style={{ fontSize: '0.96rem', color: eqStats.weapon.glow }}>{eqStats.weapon.name}</span>
        </div>
        <div className="stat-tile">
          <span className="k">Boss Wins</span>
          <span className="v" style={{ color: '#ff4d79' }}>{save.bossWins || 0}</span>
        </div>
        <div className="stat-tile">
          <span className="k">Daily Streak</span>
          <span className="v" style={{ color: '#f59e0b' }}>{save.dailyStreak || 0}d</span>
        </div>
        <div className="stat-tile">
          <span className="k">Practice Time</span>
          <span className="v">{practiceMin}m</span>
        </div>
        <div className="stat-tile">
          <span className="k">Weapons Owned</span>
          <span className="v" style={{ color: '#a855f7' }}>{save.ownedWeapons?.length || 1}</span>
        </div>
      </section>

      {/* Achievements */}
      <section className="glass-panel" style={{ padding: 22 }}>
        <h2 className="font-hud" style={{ margin: '0 0 12px', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Award size={17} color="#facc15" /> Achievements ({unlockedAch.size}/{ACHIEVEMENTS.length})
        </h2>
        <div className="achievement-grid">
          {ACHIEVEMENTS.map((a) => {
            const done = unlockedAch.has(a.id);
            return (
              <div key={a.id} className={`achievement-card ${done ? 'unlocked' : ''}`}>
                <div className="font-hud" style={{ fontWeight: 700, fontSize: '0.98rem', color: done ? '#4ade80' : '#f8fafc', display: 'flex', alignItems: 'center', gap: 6 }}>
                  {done && <CheckCircle2 size={14} />}
                  {a.title}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 3 }}>{a.desc}</div>
                <div style={{ fontSize: '0.76rem', color: '#facc15', fontFamily: 'var(--font-mono)', marginTop: 5 }}>
                  +{a.coins} coins
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Charts */}
      <section className="settings-grid">
        <div className="glass-panel" style={{ padding: 22 }}>
          <h2 className="font-hud" style={{ margin: '0 0 10px', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Zap size={17} color="#00e5ff" /> WPM Progression
          </h2>
          <MiniLineChart data={wpmSeries} color="#00e5ff" label="WPM" />
        </div>
        <div className="glass-panel" style={{ padding: 22 }}>
          <h2 className="font-hud" style={{ margin: '0 0 10px', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Award size={17} color="#34d399" /> Accuracy Trend
          </h2>
          <MiniLineChart data={accSeries} color="#34d399" maxValue={100} label="Accuracy" unit="%" />
        </div>
      </section>

      {/* Time Attack Leaderboard & Endless Record */}
      <section className="settings-grid">
        <div className="glass-panel" style={{ padding: 22 }}>
          <h2 className="font-hud" style={{ margin: '0 0 12px', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Trophy size={17} color="#facc15" /> Time Attack Leaderboard (Local)
          </h2>
          {save.timeAttackLeaderboard.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              No Time Attack records yet. Play Time Attack to claim #1!
            </p>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Warrior</th>
                    <th>Score</th>
                    <th>WPM</th>
                    <th>Acc</th>
                  </tr>
                </thead>
                <tbody>
                  {save.timeAttackLeaderboard.slice(0, 8).map((row, idx) => (
                    <tr key={`${row.date}-${idx}`}>
                      <td style={{ color: idx === 0 ? '#facc15' : undefined, fontWeight: 700 }}>{idx + 1}</td>
                      <td>{row.playerName}</td>
                      <td style={{ color: 'var(--gold)', fontFamily: 'var(--font-mono)' }}>{row.score.toLocaleString()}</td>
                      <td style={{ color: 'var(--cyan)', fontFamily: 'var(--font-mono)' }}>{row.wpm}</td>
                      <td>{row.accuracy}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="glass-panel" style={{ padding: 22 }}>
          <h2 className="font-hud" style={{ margin: '0 0 12px', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Flame size={17} color="#ff3366" /> Endless Survival Records
          </h2>
          <div className="results-grid">
            <div className="stat-tile">
              <span className="k">Best Wave</span>
              <span className="v" style={{ color: 'var(--red)' }}>{save.endlessBestWave}</span>
            </div>
            <div className="stat-tile">
              <span className="k">Best Score</span>
              <span className="v" style={{ color: 'var(--gold)' }}>{save.endlessBestScore.toLocaleString()}</span>
            </div>
          </div>
          <div style={{ marginTop: 18 }}>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 4 }}>
              Lifetime Score
            </div>
            <div className="font-display" style={{ fontSize: '1.65rem', color: 'var(--cyan)' }}>
              {save.totalScore.toLocaleString()} PTS
            </div>
          </div>
        </div>
      </section>

      {/* Dedicated Coin Reward & Spending History Ledger */}
      <section className="glass-panel" style={{ padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
          <h2 className="font-hud" style={{ margin: 0, fontSize: '1.18rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <GoldCoin size={20} /> Coin Reward History
          </h2>
          <CoinCounter value={save.coins || 0} size={18} showLabel />
        </div>
        {(!save.coinHistory || save.coinHistory.length === 0) ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            No coin transactions yet. Complete Level 1 for your first-time reward!
          </p>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Details</th>
                  <th>Level</th>
                  <th>Amount</th>
                  <th>Date &amp; Time</th>
                </tr>
              </thead>
              <tbody>
                {save.coinHistory.slice(0, 25).map((tx) => (
                  <tr key={tx.id}>
                    <td style={{ color: tx.type === 'earn' ? '#4ade80' : '#fb7185', fontWeight: 700 }}>
                      {tx.type === 'earn' ? 'EARNED' : 'SPENT'}
                    </td>
                    <td>
                      {tx.label}
                      {tx.firstTime && (
                        <span className="level-badge completed" style={{ marginLeft: 8, fontSize: '0.66rem' }}>
                          1ST TIME
                        </span>
                      )}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>{tx.level ? `LVL ${tx.level}` : '—'}</td>
                    <td style={{ color: tx.type === 'earn' ? '#facc15' : '#fda4af', fontFamily: 'var(--font-display)', fontWeight: 800 }}>
                      {tx.type === 'earn' ? '+' : '-'}{tx.amount.toLocaleString()}
                    </td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {new Date(tx.date).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent Battle History */}
      <section className="glass-panel" style={{ padding: 22 }}>
        <h2 className="font-hud" style={{ margin: '0 0 12px', fontSize: '1.15rem' }}>
          Recent Battle History
        </h2>
        {save.history.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Enter the arena to start building your combat history.
          </p>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Result</th>
                  <th>Mode / Enemy</th>
                  <th>WPM</th>
                  <th>Accuracy</th>
                  <th>Combo</th>
                  <th>Score</th>
                  <th>XP</th>
                </tr>
              </thead>
              <tbody>
                {save.history.slice(0, 12).map((h) => (
                  <tr key={h.id}>
                    <td style={{ color: h.won ? '#4ade80' : '#ff6b8b', fontWeight: 700 }}>
                      {h.won ? 'WIN' : 'LOSS'}
                    </td>
                    <td>
                      {h.mode === 'timeAttack'
                        ? 'Time Attack'
                        : h.mode === 'endless'
                        ? `Endless · ${h.enemyName}`
                        : `LVL ${h.level} · ${h.enemyName}`}
                    </td>
                    <td style={{ color: 'var(--cyan)', fontFamily: 'var(--font-mono)' }}>{h.wpm}</td>
                    <td>{h.accuracy}%</td>
                    <td style={{ color: 'var(--gold)' }}>{h.highestCombo}x</td>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>{(h.score || 0).toLocaleString()}</td>
                    <td style={{ color: '#c084fc' }}>+{h.xpEarned}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

