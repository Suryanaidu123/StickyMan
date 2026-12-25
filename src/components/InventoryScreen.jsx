import { useState } from 'react';
import { ArrowUpCircle, Check, Shield } from 'lucide-react';
import { getUpgradeCost, getWeaponById, MAX_UPGRADE_LEVEL, RARITY_COLORS, UPGRADE_STATS } from '../data/weapons';
import { getEquippedWeaponStats } from '../engine/economySystem';
import { CoinCounter } from './GoldCoin';
import { WeaponArt } from './WeaponArt';

export function InventoryScreen({ save, onEquipWeapon, onUnequipWeapon, onUpgradeWeapon }) {
  const [notice, setNotice] = useState('');
  const ownedIds = save.ownedWeapons || ['fists'];
  const [selectedId, setSelectedId] = useState(save.equippedWeapon || 'fists');
  const selectedWeapon = getWeaponById(selectedId);
  const upg = save.weaponUpgrades?.[selectedId] || { damage: 0, speed: 0, crit: 0, special: 0 };
  const eqStats = getEquippedWeaponStats(save);

  const handleUpgrade = (statKey) => {
    const res = onUpgradeWeapon(selectedId, statKey);
    setNotice(res.ok ? `Upgraded ${selectedWeapon.name} ${statKey} to Lv ${res.newLevel}!` : res.error);
  };

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">INVENTORY &amp; FORGE</h1>
          <p className="page-subtitle">
            Equip weapons and upgrade Damage, Speed, Crit &amp; Special Power.
          </p>
        </div>
        <div className="coin-pill-lg">
          <CoinCounter value={save.coins || 0} size={22} showLabel />
        </div>
      </div>

      {notice && (
        <div style={{ padding: '10px 16px', borderRadius: 12, background: 'rgba(34,197,94,0.14)', border: '1px solid rgba(34,197,94,0.45)', color: '#4ade80', fontFamily: 'var(--font-hud)', fontWeight: 700 }}>
          {notice}
        </div>
      )}

      <div className="settings-grid" style={{ alignItems: 'start' }}>
        {/* Owned Weapon List */}
        <section className="glass-panel" style={{ padding: 20 }}>
          <h2 className="font-hud" style={{ margin: '0 0 12px', fontSize: '1.15rem' }}>
            Owned Weapons ({ownedIds.length})
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {ownedIds.map((id) => {
              const w = getWeaponById(id);
              const isSelected = selectedId === id;
              const isEq = save.equippedWeapon === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => { setSelectedId(id); setNotice(''); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: 10,
                    borderRadius: 12,
                    border: `1.5px solid ${isSelected ? RARITY_COLORS[w.rarity] : 'rgba(255,255,255,0.1)'}`,
                    background: isSelected ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.22)',
                    color: '#fff',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <WeaponArt weapon={w} size={48} />
                  <div style={{ flex: 1 }}>
                    <div className="font-hud" style={{ fontWeight: 700, fontSize: '1rem' }}>{w.name}</div>
                    <div style={{ fontSize: '0.76rem', color: RARITY_COLORS[w.rarity] }}>{w.rarity} · {w.specialAbility}</div>
                  </div>
                  {isEq && (
                    <span className="level-badge completed">
                      <Check size={11} /> EQP
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Weapon Details & Upgrades */}
        <section className="glass-panel" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 18 }}>
            <WeaponArt weapon={selectedWeapon} size={86} />
            <div>
              <div style={{ fontSize: '0.78rem', color: RARITY_COLORS[selectedWeapon.rarity], fontFamily: 'var(--font-display)', fontWeight: 800 }}>
                {selectedWeapon.rarity.toUpperCase()}
              </div>
              <h2 className="font-display" style={{ margin: '2px 0', fontSize: '1.35rem' }}>{selectedWeapon.name}</h2>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{selectedWeapon.desc}</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
            {save.equippedWeapon === selectedId ? (
              selectedId !== 'fists' && (
                <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={onUnequipWeapon}>
                  Unequip (Use Bare Fists)
                </button>
              )
            ) : (
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={() => onEquipWeapon(selectedId)}>
                <Shield size={15} /> Equip Weapon
              </button>
            )}
          </div>

          <h3 className="font-hud" style={{ margin: '0 0 10px', fontSize: '1.05rem', color: 'var(--cyan)' }}>
            Upgrade Forge (Player Strength: {eqStats.playerStrength})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {UPGRADE_STATS.map((st) => {
              const cur = upg[st.key] || 0;
              const maxed = cur >= MAX_UPGRADE_LEVEL;
              const cost = getUpgradeCost(st.key, cur);
              return (
                <div key={st.key} className="challenge-row">
                  <div>
                    <div className="font-hud" style={{ fontWeight: 700 }}>
                      {st.label} · Lv {cur}/{MAX_UPGRADE_LEVEL}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{st.perLevel} per upgrade</div>
                  </div>
                  <button
                    type="button"
                    className={`btn ${maxed ? 'btn-ghost' : 'btn-primary'}`}
                    style={{ padding: '7px 12px', fontSize: '0.82rem' }}
                    disabled={maxed}
                    onClick={() => handleUpgrade(st.key)}
                  >
                    {maxed ? 'MAX' : (
                      <>
                        <ArrowUpCircle size={14} /> {cost.toLocaleString()}
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}

