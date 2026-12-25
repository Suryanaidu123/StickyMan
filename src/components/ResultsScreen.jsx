import { ArrowRight, Award, Crown, Home, RotateCcw, Star, Swords, Trophy } from 'lucide-react';
import { calculateStars, getRankInfo } from '../engine/saveSystem';
import { GoldCoin } from './GoldCoin';

export function ResultsScreen({
  outcome,
  save,
  onRetry,
  onNextLevel,
  onSelectLevels,
  onHome,
}) {
  if (!outcome) return null;
  const { result, unlockedNewLevel, rankedUp, battleCoins = 0, rewardAlreadyClaimed = false, challengeBonusCoins = 0, challengesCompleted = [], achievementBonusCoins = 0, achievementsUnlocked = [] } = outcome;
  const won = result.won;
  const isTimeAttack = result.mode === 'timeAttack';
  const isEndless = result.mode === 'endless';
  const rank = getRankInfo(save.xp);
  const stars = result.mode === 'normal' ? calculateStars(result.accuracy, result.wpm, won) : 0;
  const hasNextLevel = result.mode === 'normal' && won; // Unlimited levels!

  return (
    <main className="page-container" style={{ maxWidth: 920, justifyContent: 'center', minHeight: 'calc(100vh - 64px)' }}>
      <section
        className="glass-panel"
        style={{
          padding: '38px 34px',
          textAlign: 'center',
          borderColor: won ? 'rgba(74, 222, 128, 0.45)' : 'rgba(255, 51, 102, 0.45)',
          background: won
            ? 'linear-gradient(155deg, rgba(10, 32, 26, 0.9), rgba(12, 18, 34, 0.94))'
            : 'linear-gradient(155deg, rgba(42, 8, 22, 0.9), rgba(12, 10, 28, 0.94))',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 14px',
            borderRadius: 999,
            background: won ? 'rgba(74, 222, 128, 0.14)' : 'rgba(255, 51, 102, 0.14)',
            color: won ? '#4ade80' : 'var(--red)',
            fontFamily: 'var(--font-hud)',
            fontWeight: 700,
            fontSize: '0.84rem',
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            marginBottom: 14,
          }}
        >
          {isTimeAttack ? (
            <>
              <Trophy size={15} /> Time Attack Complete
            </>
          ) : isEndless ? (
            <>
              <Swords size={15} /> Endless Run · Wave {result.waveReached}
            </>
          ) : won ? (
            <>
              <Crown size={15} color="#facc15" /> Level {result.level} Cleared
            </>
          ) : (
            <>Level {result.level} · Defeated</>
          )}
        </div>

        <h1
          className="font-display"
          style={{
            margin: 0,
            fontSize: 'clamp(2.4rem, 5vw, 3.8rem)',
            fontWeight: 900,
            letterSpacing: '0.08em',
            color: won ? '#ffffff' : '#ff6b8b',
          }}
        >
          {isTimeAttack ? 'BLITZ DONE' : won ? 'VICTORY' : 'DEFEAT'}
        </h1>

        <p style={{ margin: '10px 0 18px', color: 'var(--text-soft)', fontSize: '1.02rem' }}>
          {isTimeAttack
            ? `You cleared ${result.correctWords} words in 60 seconds!`
            : isEndless
            ? `Defeated ${result.enemiesDefeated} warriors up to Wave ${result.waveReached}.`
            : won
            ? `You defeated ${result.enemyName}! Level ${result.level + 1} is now unlocked.`
            : `${result.enemyName} defeated you. Sharpen your speed and strike back!`}
        </p>

        {result.mode === 'normal' && won && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 20 }}>
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                size={28}
                color={stars >= s ? '#facc15' : '#334155'}
                fill={stars >= s ? '#facc15' : 'none'}
              />
            ))}
          </div>
        )}

        {(unlockedNewLevel || rankedUp || battleCoins > 0 || rewardAlreadyClaimed) && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
            {battleCoins > 0 && (
              <div className="coin-reward-banner">
                <GoldCoin size={20} />
                +{(battleCoins + challengeBonusCoins + achievementBonusCoins).toLocaleString()} First-Time Coins!
              </div>
            )}
            {rewardAlreadyClaimed && (
              <div style={{ padding: '8px 16px', borderRadius: 12, background: 'rgba(148,163,184,0.12)', border: '1px solid rgba(148,163,184,0.3)', color: '#cbd5e1', fontFamily: 'var(--font-hud)', fontWeight: 600, fontSize: '0.9rem' }}>
                Reward already claimed. No additional completion coins.
              </div>
            )}
            {challengesCompleted.map((c) => (
              <div key={c.id} style={{ padding: '8px 14px', borderRadius: 12, background: 'rgba(0,229,255,0.14)', border: '1px solid rgba(0,229,255,0.4)', color: '#67e8f9', fontFamily: 'var(--font-hud)', fontWeight: 700 }}>
                Daily: {c.title} (+{c.coins})
              </div>
            ))}
            {achievementsUnlocked.map((a) => (
              <div key={a.id} style={{ padding: '8px 14px', borderRadius: 12, background: 'rgba(168,85,247,0.18)', border: '1px solid rgba(168,85,247,0.45)', color: '#e9d5ff', fontFamily: 'var(--font-hud)', fontWeight: 700 }}>
                Achievement: {a.title} (+{a.coins})
              </div>
            ))}
            {unlockedNewLevel && (
              <div style={{ padding: '8px 16px', borderRadius: 12, background: 'rgba(34,197,94,0.16)', border: '1px solid rgba(34,197,94,0.45)', color: '#4ade80', fontFamily: 'var(--font-hud)', fontWeight: 700 }}>
                <Award size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                Level {unlockedNewLevel} Unlocked!
              </div>
            )}
            {rankedUp && (
              <div style={{ padding: '8px 16px', borderRadius: 12, background: 'rgba(250,204,21,0.16)', border: '1px solid rgba(250,204,21,0.45)', color: '#fde047', fontFamily: 'var(--font-hud)', fontWeight: 700 }}>
                <Crown size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                Rank Up → {rank.rank}!
              </div>
            )}
          </div>
        )}

        <div style={{ maxWidth: 500, margin: '0 auto 24px', padding: '14px 18px', borderRadius: 14, background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-hud)', fontSize: '0.9rem', marginBottom: 8 }}>
            <span style={{ color: rank.color, fontWeight: 700 }}>{rank.rank}</span>
            <span style={{ color: 'var(--gold)', fontWeight: 700 }}>+{result.xpEarned} XP</span>
          </div>
          <div className="xp-bar-track">
            <div className="xp-bar-fill" style={{ width: `${Math.round(rank.progress * 100)}%` }} />
          </div>
        </div>

        {/* Mandatory Performance Targets Checklist */}
        {result.mode === 'normal' && result.requiredWpm > 0 && (
          <div style={{ maxWidth: 640, margin: '0 auto 22px', padding: '14px 18px', borderRadius: 14, background: 'rgba(0,0,0,0.34)', border: `1px solid ${won ? 'rgba(74,222,128,0.35)' : 'rgba(255,51,102,0.35)'}`, textAlign: 'left' }}>
            <div className="font-hud" style={{ fontSize: '0.82rem', fontWeight: 700, letterSpacing: '0.1em', color: won ? '#4ade80' : '#ff6b8b', marginBottom: 8 }}>
              {won ? 'ALL LEVEL REQUIREMENTS PASSED' : 'REQUIREMENTS NOT MET — LEVEL LOCKED'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8, fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>
              <div style={{ color: result.enemyDefeated ? '#4ade80' : '#ff6b8b' }}>
                {result.enemyDefeated ? '✓' : '✗'} Enemy Defeated
              </div>
              <div style={{ color: result.wpm >= result.requiredWpm ? '#4ade80' : '#ff6b8b' }}>
                {result.wpm >= result.requiredWpm ? '✓' : '✗'} WPM {result.wpm}/{result.requiredWpm}
              </div>
              <div style={{ color: result.accuracy >= result.requiredAccuracy ? '#4ade80' : '#ff6b8b' }}>
                {result.accuracy >= result.requiredAccuracy ? '✓' : '✗'} Acc {result.accuracy}%/{result.requiredAccuracy}%
              </div>
              <div style={{ color: result.correctChars >= result.requiredChars ? '#4ade80' : '#ff6b8b' }}>
                {result.correctChars >= result.requiredChars ? '✓' : '✗'} Chars {result.correctChars}/{result.requiredChars}
              </div>
            </div>
            {!won && Array.isArray(result.failReasons) && result.failReasons.length > 0 && (
              <div style={{ marginTop: 8, fontSize: '0.82rem', color: '#fda4af' }}>
                To advance: {result.failReasons.join(' · ')}
              </div>
            )}
          </div>
        )}

        {/* Clean Player-Only Performance Summary (NO enemy HP/damage stats!) */}
        <div className="results-grid" style={{ marginBottom: 28 }}>
          <div className="stat-tile"><span className="k">Final WPM</span><span className="v" style={{ color: 'var(--cyan)' }}>{result.wpm}</span></div>
          <div className="stat-tile"><span className="k">Accuracy</span><span className="v" style={{ color: 'var(--emerald)' }}>{result.accuracy}%</span></div>
          <div className="stat-tile"><span className="k">Mistakes</span><span className="v" style={{ color: 'var(--red)' }}>{result.errors}</span></div>
          <div className="stat-tile"><span className="k">Words</span><span className="v">{result.correctWords}</span></div>
          <div className="stat-tile"><span className="k">Best Combo</span><span className="v" style={{ color: 'var(--gold)' }}>{result.highestCombo}x</span></div>
          <div className="stat-tile"><span className="k">Time</span><span className="v">{result.duration}s</span></div>
          <div className="stat-tile"><span className="k">Score</span><span className="v" style={{ color: 'var(--gold)' }}>{result.score.toLocaleString()}</span></div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
          {hasNextLevel && (
            <button type="button" className="btn btn-primary btn-lg" onClick={onNextLevel}>
              Level {result.level + 1} <ArrowRight size={18} />
            </button>
          )}
          <button type="button" className={`btn ${hasNextLevel ? '' : 'btn-primary'} btn-lg`} onClick={onRetry}>
            <RotateCcw size={18} /> Retry
          </button>
          <button type="button" className="btn btn-lg" onClick={onSelectLevels}>
            <Swords size={18} /> Levels
          </button>
          <button type="button" className="btn btn-ghost btn-lg" onClick={onHome}>
            <Home size={18} /> Home
          </button>
        </div>
      </section>
    </main>
  );
}
