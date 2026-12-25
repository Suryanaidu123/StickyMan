import { useState } from 'react';
import { Calendar, CheckCircle2, Crown, Flame, Gift, Play, Trophy } from 'lucide-react';
import { DAILY_CHALLENGES, getRecentCalendarDays, getTodayKey, STREAK_MILESTONES } from '../data/dailyChallenges';
import { CoinCounter } from './GoldCoin';

export function DailyStreakScreen({ save, onClaimLogin, onClaimMilestone, onPlayChallenge }) {
  const [notice, setNotice] = useState('');
  const today = getTodayKey();
  const loginClaimedToday = (save.claimedLoginDates || []).includes(today);
  const doneToday = save.dailyChallengesDone?.[today] || [];
  const calendarDays = getRecentCalendarDays(28);
  const claimedSet = new Set(save.claimedLoginDates || []);

  const handleLogin = () => {
    const res = onClaimLogin();
    setNotice(res.ok ? `Claimed +${res.coinsAwarded} coins! Streak: ${res.streak} day(s)!` : res.error);
  };

  const handleMilestone = (days) => {
    const res = onClaimMilestone(days);
    setNotice(res.ok ? `Milestone unlocked! +${res.coinsAwarded.toLocaleString()} coins!` : res.error);
  };

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">DAILY STREAKS</h1>
          <p className="page-subtitle">
            Separate login rewards &amp; typing challenges — build streaks for massive coin bonuses.
          </p>
        </div>
        <div className="coin-pill-lg">
          <CoinCounter value={save.coins || 0} size={22} showLabel />
        </div>
      </div>

      {notice && (
        <div style={{ padding: '12px 18px', borderRadius: 12, background: 'rgba(34,197,94,0.14)', border: '1px solid rgba(34,197,94,0.45)', color: '#4ade80', fontFamily: 'var(--font-hud)', fontWeight: 700 }}>
          {notice}
        </div>
      )}

      {/* Streak Hero + Daily Login Reward */}
      <section className="settings-grid">
        <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="font-hud" style={{ color: 'var(--text-muted)', letterSpacing: '0.1em', fontSize: '0.82rem' }}>
              CURRENT STREAK
            </span>
            <Flame size={22} color="#f59e0b" />
          </div>
          <div className="font-display" style={{ fontSize: '2.6rem', color: '#facc15', lineHeight: 1 }}>
            {save.dailyStreak || 0} <span style={{ fontSize: '1.1rem', color: 'var(--text-soft)' }}>DAYS</span>
          </div>
          <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
            Longest Streak: <strong style={{ color: 'var(--cyan)' }}>{save.longestStreak || 0} days</strong>
          </div>
          <button
            type="button"
            className={`btn ${loginClaimedToday ? 'btn-ghost' : 'btn-primary'}`}
            disabled={loginClaimedToday}
            onClick={handleLogin}
          >
            {loginClaimedToday ? (
              <>
                <CheckCircle2 size={16} /> Login Reward Claimed Today
              </>
            ) : (
              <>
                <Gift size={16} /> Claim Daily Login Reward
              </>
            )}
          </button>
        </div>

        {/* 28-Day Streak Calendar */}
        <div className="glass-panel" style={{ padding: 24 }}>
          <h2 className="font-hud" style={{ margin: '0 0 12px', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calendar size={17} color="#00e5ff" /> Last 28 Days
          </h2>
          <div className="streak-cal-grid">
            {calendarDays.map((d) => {
              const hit = claimedSet.has(d.key);
              const isToday = d.key === today;
              return (
                <div
                  key={d.key}
                  className={`streak-day ${hit ? 'done' : ''} ${isToday ? 'today' : ''}`}
                  title={d.key}
                >
                  <span className="wd">{d.weekday}</span>
                  <span className="dn">{d.day}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Streak Milestones */}
      <section className="glass-panel" style={{ padding: 24 }}>
        <h2 className="font-hud" style={{ margin: '0 0 14px', fontSize: '1.18rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Crown size={18} color="#facc15" /> Streak Milestones
        </h2>
        <div className="results-grid">
          {STREAK_MILESTONES.map((m) => {
            const unlocked = (save.longestStreak || 0) >= m.days || (save.dailyStreak || 0) >= m.days;
            const claimed = (save.claimedMilestones || []).includes(m.days);
            return (
              <div key={m.days} className="stat-tile" style={{ justifyContent: 'space-between', gap: 10 }}>
                <div>
                  <span className="k">{m.days} DAYS</span>
                  <div className="font-hud" style={{ fontSize: '1.1rem', fontWeight: 700 }}>{m.label}</div>
                  <div style={{ color: '#facc15', fontFamily: 'var(--font-mono)', fontSize: '0.88rem', marginTop: 4 }}>
                    +{m.coins.toLocaleString()} coins
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn ${claimed ? 'btn-ghost' : unlocked ? 'btn-primary' : 'btn-ghost'}`}
                  style={{ padding: '7px 12px', fontSize: '0.8rem' }}
                  disabled={!unlocked || claimed}
                  onClick={() => handleMilestone(m.days)}
                >
                  {claimed ? 'Claimed' : unlocked ? 'Claim' : `${m.days - (save.longestStreak || 0)}d left`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5 Daily Typing Challenges */}
      <section className="glass-panel" style={{ padding: 24 }}>
        <h2 className="font-hud" style={{ margin: '0 0 14px', fontSize: '1.18rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Trophy size={18} color="#34d399" /> Today&apos;s Typing Challenges ({doneToday.length}/{DAILY_CHALLENGES.length})
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {DAILY_CHALLENGES.map((ch) => {
            const completed = doneToday.includes(ch.id);
            return (
              <div key={ch.id} className="challenge-row">
                <div>
                  <div className="font-hud" style={{ fontSize: '1.08rem', fontWeight: 700, color: completed ? '#4ade80' : '#f8fafc' }}>
                    {completed && <CheckCircle2 size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />}
                    {ch.title}
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>{ch.desc}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ color: '#facc15', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                    +{ch.coins}
                  </span>
                  <button
                    type="button"
                    className={`btn ${completed ? 'btn-ghost' : 'btn-primary'}`}
                    style={{ padding: '8px 14px', fontSize: '0.84rem' }}
                    onClick={() => onPlayChallenge(ch.mode)}
                  >
                    <Play size={13} fill="currentColor" /> {completed ? 'Replay' : 'Play'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}

