import { useState } from 'react';
import { Check, Lock, ShoppingBag, Sparkles } from 'lucide-react';
import { RARITY_COLORS, WEAPON_CATEGORIES, WEAPONS } from '../data/weapons';
import { CoinCounter, GoldCoin } from './GoldCoin';
import { WeaponArt } from './WeaponArt';

export function StoreScreen({ save, onBuyWeapon, onEquipWeapon }) {
  const [category, setCategory] = useState('All');
  const [feedback, setFeedback] = useState('');

  const filtered =
    category === 'All'
      ? WEAPONS
      : WEAPONS.filter((w) => w.category === category || w.rarity === category);

  const ownedSet = new Set(save.ownedWeapons || ['fists']);

  const handleBuy = (w) => {
    const res = onBuyWeapon(w.id);
    setFeedback(res.ok ? `Purchased ${w.name}! Equip it right away.` : res.error);
  };

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">WEAPON STORE</h1>
          <p className="page-subtitle">
            10 unique katanas, greatswords, dual blades, and mythical relics — earned through typing mastery.
          </p>
        </div>
        <div className="coin-pill-lg">
          <CoinCounter value={save.coins || 0} size={22} showLabel />
        </div>
      </div>

      {feedback && (
        <div style={{ padding: '10px 16px', borderRadius: 12, background: 'rgba(0,229,255,0.12)', border: '1px solid rgba(0,229,255,0.35)', color: 'var(--cyan)', fontFamily: 'var(--font-hud)', fontWeight: 700 }}>
          {feedback}
        </div>
      )}

      <div className="mode-pills" style={{ flexWrap: 'wrap', alignSelf: 'flex-start' }}>
        {WEAPON_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`mode-pill ${category === cat ? 'active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <section className="levels-grid">
        {filtered.map((w) => {
          const owned = ownedSet.has(w.id);
          const equipped = save.equippedWeapon === w.id;
          const levelLocked = (save.unlockedLevel || 1) < w.unlockLevel;
          const rarityCol = RARITY_COLORS[w.rarity] || '#94a3b8';

          return (
            <article
              key={w.id}
              className="level-card unlocked"
              style={{ '--card-accent': rarityCol, borderColor: `${rarityCol}44` }}
            >
              <div className="level-card-top">
                <span className="level-num" style={{ color: rarityCol }}>
                  {w.rarity.toUpperCase()}
                </span>
                <span className="level-badge">LVL {w.unlockLevel}+</span>
              </div>

              <div className="level-avatar-row">
                <WeaponArt weapon={w} size={74} />
                <div style={{ minWidth: 0 }}>
                  <h2 className="level-name">{w.name}</h2>
                  <div className="level-rank" style={{ color: rarityCol }}>
                    <Sparkles size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    {w.specialAbility}
                  </div>
                </div>
              </div>

              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.4, flex: 1 }}>
                {w.desc}
              </p>

              <div className="level-stats-mini">
                <div><span>ATK</span><strong>+{w.attackBonus}</strong></div>
                <div><span>SPD</span><strong>+{Math.round(w.speedBonus * 100)}%</strong></div>
                <div><span>CRIT</span><strong>+{Math.round(w.critBonus * 100)}%</strong></div>
              </div>

              {equipped ? (
                <button type="button" className="btn btn-ghost" style={{ width: '100%', padding: '10px', color: '#4ade80' }} disabled>
                  <Check size={15} /> Equipped
                </button>
              ) : owned ? (
                <button type="button" className="btn btn-primary" style={{ width: '100%', padding: '10px' }} onClick={() => onEquipWeapon(w.id)}>
                  Equip Weapon
                </button>
              ) : levelLocked ? (
                <button type="button" className="btn btn-ghost" style={{ width: '100%', padding: '10px' }} disabled>
                  <Lock size={14} /> Unlocks LVL {w.unlockLevel}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '10px' }}
                  onClick={() => handleBuy(w)}
                >
                  <ShoppingBag size={14} /> <GoldCoin size={16} /> {w.price.toLocaleString()}
                </button>
              )}
            </article>
          );
        })}
      </section>
    </main>
  );
}

