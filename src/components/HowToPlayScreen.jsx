import { Crown, Flame, Heart, Keyboard, Play, Shield, Swords } from 'lucide-react';

const STEPS = [
  {
    icon: Keyboard,
    color: '#00e5ff',
    title: '1. Type Words & Sentences',
    text: 'Type directly on your keyboard—no need to click inside a box. Green = correct, red = mistake, cyan cursor = next character. Use Backspace to fix typos before finishing a word.',
  },
  {
    icon: Swords,
    color: '#a855f7',
    title: '2. Strike With Every Word',
    text: 'Completing a word cleanly (press Space or finish the line) unleashes an instant punch, kick, or uppercut! Higher WPM speeds up strikes, while higher accuracy & longer words deal more damage.',
  },
  {
    icon: Flame,
    color: '#facc15',
    title: '3. Chain Combos & Specials',
    text: 'Every consecutive correct word builds your combo. Reach 5x (COMBO x5), 10x (COMBO x10), 25x (POWER ATTACK), and 50x (EPIC COMBO) to trigger devastating energy slashes.',
  },
  {
    icon: Shield,
    color: '#34d399',
    title: '4. Defend & Counter-Attack',
    text: 'Watch for the pulsing warning ring before enemies strike! Landing a clean word during an enemy windup triggers a COUNTER STRIKE that cancels their attack and deals bonus damage.',
  },
  {
    icon: Heart,
    color: '#ff3366',
    title: '5. Manage Health & Errors',
    text: 'You begin every battle with 100 HP. Mistakes break your combo and let the enemy press the attack faster—stay calm and prioritize accuracy over reckless mashing.',
  },
  {
    icon: Crown,
    color: '#f97316',
    title: '6. Defeat Bosses & Level Up',
    text: 'Conquer 20 progressively stronger warriors. Every 5th level features a deadly Boss (Demon King, Mech Overlord, Void Sovereign, Chronos Emperor) with unique arenas and music!',
  },
];

export function HowToPlayScreen({ onStartBattle }) {
  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">HOW TO PLAY</h1>
          <p className="page-subtitle">
            Master the art of cyber-combat typing in under a minute.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onStartBattle}>
          <Play size={16} fill="currentColor" /> Enter Arena
        </button>
      </div>

      <section className="settings-grid">
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <article key={step.title} className="glass-panel" style={{ padding: 22, display: 'flex', gap: 16 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  flexShrink: 0,
                  display: 'grid',
                  placeItems: 'center',
                  background: `${step.color}1e`,
                  border: `1px solid ${step.color}55`,
                  color: step.color,
                }}
              >
                <Icon size={22} />
              </div>
              <div>
                <h2 className="font-hud" style={{ margin: '0 0 6px', fontSize: '1.18rem', color: step.color }}>
                  {step.title}
                </h2>
                <p style={{ margin: 0, color: 'var(--text-soft)', lineHeight: 1.55, fontSize: '0.92rem' }}>
                  {step.text}
                </p>
              </div>
            </article>
          );
        })}
      </section>

      <section className="glass-panel" style={{ padding: 22 }}>
        <h2 className="font-hud" style={{ margin: '0 0 10px', fontSize: '1.15rem', color: 'var(--cyan)' }}>
          WPM Power Scaling Bands
        </h2>
        <div className="results-grid">
          <div className="stat-tile"><span className="k">&lt; 20 WPM</span><span className="v" style={{ fontSize: '1.1rem', color: '#94a3b8' }}>Slow · High Pressure</span></div>
          <div className="stat-tile"><span className="k">20–40 WPM</span><span className="v" style={{ fontSize: '1.1rem', color: '#cbd5e1' }}>Steady · Balanced</span></div>
          <div className="stat-tile"><span className="k">40–60 WPM</span><span className="v" style={{ fontSize: '1.1rem', color: '#00e5ff' }}>Swift · +16% DMG</span></div>
          <div className="stat-tile"><span className="k">60–90 WPM</span><span className="v" style={{ fontSize: '1.1rem', color: '#c084fc' }}>Blazing · +34% DMG</span></div>
          <div className="stat-tile"><span className="k">90+ WPM</span><span className="v" style={{ fontSize: '1.1rem', color: '#facc15' }}>Godspeed · +52% DMG</span></div>
        </div>
      </section>
    </main>
  );
}

