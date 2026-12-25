import { useMemo, useState } from 'react';
import { Crown, Lock, Play, RotateCcw, Sparkles, Star } from 'lucide-react';
import { ARENA_THEMES, getLevelsRange } from '../data/levels';
import { EnemyAvatar } from './EnemyAvatar';
import { GoldCoin } from './GoldCoin';

export function LevelSelectScreen({ save, onStartLevel }) {
  const [extraCount, setExtraCount] = useState(0);
  const totalShown = Math.max(25, save.unlockedLevel + 10) + extraCount;
  const levels = useMemo(() => getLevelsRange(1, totalShown), [totalShown]);
  const completedCount = Object.keys(save.completedLevels).length;

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">ENDLESS ARENA</h1>
          <p className="page-subtitle">
            Unlimited levels — Elites every 5, Bosses every 10, Legendaries every 25.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ fontFamily: 'var(--font-hud)', fontSize: '0.96rem', color: 'var(--cyan)', fontWeight: 700 }}>
            Cleared: {completedCount} · Highest Unlocked: LVL {save.unlockedLevel}
          </div>
          <button
            type="button"
            className="btn btn-primary"
            style={{ padding: '10px 18px', fontSize: '0.9rem' }}
            onClick={() => onStartLevel(save.unlockedLevel)}
          >
            <Play size={14} fill="currentColor" /> Play LVL {save.unlockedLevel}
          </button>
        </div>
      </div>

      <section className="levels-grid" aria-label="Endless level selection grid">
        {levels.map((lvl) => {
          const unlocked = lvl.level <= save.unlockedLevel;
          const record = save.completedLevels[lvl.level];
          const isCompleted = !!record;
          const rewardClaimed = (save.claimedLevelRewards || []).includes(lvl.level);
          const theme = ARENA_THEMES[lvl.arena] || ARENA_THEMES.forest;

          return (
            <article
              key={lvl.level}
              className={`level-card ${unlocked ? 'unlocked' : 'locked'} ${
                lvl.isBoss ? 'boss' : ''
              }`}
              style={{ '--card-accent': lvl.colors.primary }}
            >
              <div className="level-card-top">
                <span className="level-num">
                  LVL {String(lvl.level).padStart(2, '0')} · {lvl.tierLabel}
                </span>
                {lvl.isLegendary ? (
                  <span className="level-badge" style={{ background: 'rgba(250,204,21,0.2)', color: '#fde047' }}>
                    <Sparkles size={11} /> LEGEND
                  </span>
                ) : lvl.isBoss ? (
                  <span className="level-badge boss">
                    <Crown size={11} /> BOSS
                  </span>
                ) : isCompleted ? (
                  <span className="level-badge completed">CLEARED</span>
                ) : !unlocked ? (
                  <span className="level-badge">
                    <Lock size={11} /> LOCKED
                  </span>
                ) : (
                  <span className="level-badge">{lvl.difficulty}</span>
                )}
              </div>

              <div className="level-avatar-row">
                <EnemyAvatar level={lvl} size={56} />
                <div style={{ minWidth: 0 }}>
                  <h2 className="level-name">{lvl.name}</h2>
                  <div className="level-rank">{theme.name}</div>
                  <div className="level-stars" style={{ marginTop: 4 }}>
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        size={13}
                        color={record && record.stars >= s ? '#facc15' : '#334155'}
                        fill={record && record.stars >= s ? '#facc15' : 'none'}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* NO enemy HP or damage leaked! Show skill target challenge metadata only */}
              <div className="level-stats-mini">
                <div>
                  <span>Target</span>
                  <strong style={{ color: 'var(--cyan)' }}>{lvl.targetWpm} WPM</strong>
                </div>
                <div>
                  <span>Acc Goal</span>
                  <strong>{lvl.targetAccuracy}%</strong>
                </div>
                <div>
                  <span>1st Reward</span>
                  <strong style={{ color: rewardClaimed ? '#64748b' : '#facc15', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    {rewardClaimed ? 'Claimed' : (
                      <>
                        <GoldCoin size={13} /> {lvl.coinReward}
                      </>
                    )}
                  </strong>
                </div>
              </div>

              {record && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontFamily: 'var(--font-mono)', color: 'var(--emerald)' }}>
                  <span>Best: {record.bestWpm} WPM</span>
                  <span>{record.bestAccuracy}%</span>
                </div>
              )}

              <button
                type="button"
                className={`btn ${lvl.isBoss && unlocked ? 'btn-danger' : unlocked ? 'btn-primary' : 'btn-ghost'}`}
                style={{ width: '100%', padding: '10px 14px', fontSize: '0.9rem' }}
                disabled={!unlocked}
                onClick={() => onStartLevel(lvl.level)}
              >
                {!unlocked ? (
                  <>
                    <Lock size={14} /> Locked
                  </>
                ) : isCompleted ? (
                  <>
                    <RotateCcw size={14} /> Replay
                  </>
                ) : (
                  <>
                    <Play size={14} fill="currentColor" /> Fight
                  </>
                )}
              </button>
            </article>
          );
        })}
      </section>

      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}>
        <button type="button" className="btn btn-ghost" onClick={() => setExtraCount((c) => c + 15)}>
          Preview More Levels ({totalShown + 1}–{totalShown + 15})
        </button>
      </div>
    </main>
  );
}
