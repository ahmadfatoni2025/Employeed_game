import React from 'react';
import { Target, Activity, Shield, Flame } from 'lucide-react';

export default function HUD({
  ammo,
  maxAmmo,
  activeWeapon,
  isReloading,
  health,
  shield,
  score,
  kills,
  showHitmarker,
  hitmarkerType,
  showDamageFlash,
  isPointerLocked,
  onExitGame,
  playerRotation,
  playerPosition,
  drones,
  grenadesCount,
  isAiming
}) {
  const getWeaponDisplayName = () => {
    if (activeWeapon === 'm4') return 'M4 CARBINE';
    if (activeWeapon === 'sniper') return 'L96 SNIPER';
    if (activeWeapon === 'pistol') return 'DESERT EAGLE';
    return 'WEAPON';
  };

  const getCaliberName = () => {
    if (activeWeapon === 'm4') return '5.56x45MM NATO';
    if (activeWeapon === 'sniper') return '7.62x51MM MAGNUM';
    if (activeWeapon === 'pistol') return '.50 ACTION EXPRESS';
    return 'CALIBER';
  };

  // Convert game world XZ [-50, 50] to minimap percentages [0, 100]%
  const getMapCoords = (x, z) => {
    const mapX = ((x + 50) / 100) * 100;
    const mapZ = ((z + 50) / 100) * 100;
    return { x: mapX, z: mapZ };
  };

  const playerMap = getMapCoords(playerPosition.x, playerPosition.z);

  // Approximate scaled dimensions for container boxes on minimap
  // Original container coords:
  // - Green: x: -20, z: -20, w: 6, d: 14 -> left: 27%, top: 23%, w: 6%, h: 14%
  // - Orange: x: 25, z: -15, w: 14, d: 6 -> left: 68%, top: 32%, w: 14%, h: 6%
  // - Blue: x: -25, z: 15, w: 14, d: 6 -> left: 18%, top: 62%, w: 14%, h: 6%
  // - Yellow: x: 18, z: 22, w: 6, d: 12 -> left: 65%, top: 67%, w: 6%, h: 12%
  // - Central core: x: 0, z: 0, w: 12, d: 12 -> left: 44%, top: 44%, w: 12%, h: 12%
  const containerBlocks = [
    { left: 27, top: 23, width: 6, height: 14, color: 'rgba(45, 58, 48, 0.4)', border: '1px solid #34c759' }, // Green
    { left: 68, top: 29, width: 14, height: 6, color: 'rgba(61, 44, 32, 0.4)', border: '1px solid #ff6c00' }, // Orange
    { left: 18, top: 62, width: 14, height: 6, color: 'rgba(32, 45, 61, 0.4)', border: '1px solid #00b0ff' }, // Blue
    { left: 65, top: 66, width: 6, height: 12, color: 'rgba(61, 55, 32, 0.4)', border: '1px solid #ffcc00' }, // Yellow
    { left: 44, top: 44, width: 12, height: 12, color: 'rgba(26, 32, 44, 0.6)', border: '1px solid #00f0ff' }   // Central core
  ];

  return (
    <div className="hud-wrapper hud-helmet">
      
      {/* 1. DAMAGE RADIAL FLASH */}
      <div className={`damage-flash ${showDamageFlash ? 'active' : ''}`} />

      {/* 2. TOP-LEFT TACTICAL RADAR MINIMAP (Reference image 2) */}
      {isPointerLocked && (
        <div className="minimap-wrapper">
          {/* Compass Direction heading indicator */}
          <div className="minimap-compass">RADAR</div>
          <div className="minimap-grid-area">
            {/* Draw container layout outline */}
            {containerBlocks.map((block, i) => (
              <div
                key={i}
                className="minimap-outline-wall"
                style={{
                  left: `${block.left}%`,
                  top: `${block.top}%`,
                  width: `${block.width}%`,
                  height: `${block.height}%`,
                  backgroundColor: block.color,
                  border: block.border
                }}
              />
            ))}

            {/* Drone blips */}
            {drones.map((drone) => {
              const blip = getMapCoords(drone.x, drone.z);
              return (
                <div
                  key={drone.id}
                  className="minimap-blip-drone"
                  style={{
                    left: `${blip.x}%`,
                    top: `${blip.z}%`
                  }}
                />
              );
            })}

            {/* Rotating Player indicator */}
            <div
              className="minimap-blip-player"
              style={{
                left: `${playerMap.x}%`,
                top: `${playerMap.z}%`,
                transform: `translate(-50%, -50%) rotate(${-playerRotation}rad)`
              }}
            />
          </div>
        </div>
      )}

      {/* 3. SNIPER SCOPE FULL-SCREEN VIGNETTE */}
      {isAiming && activeWeapon === 'sniper' && isPointerLocked && (
        <div className="sniper-scope-overlay">
          {/* Reticle crosshair */}
          <div className="scope-crosshair-h" />
          <div className="scope-crosshair-v" />
          <div className="scope-center-ring" />
          <div className="scope-indicator-text">L96 TACTICAL ZOOM</div>
        </div>
      )}

      {/* 4. TOP BAR SECTION */}
      <div className="hud-top-bar" style={{ marginLeft: isPointerLocked ? '150px' : '0px' }}>
        {/* Score & Kills stats panel */}
        <div className="glass-panel hud-stats-panel">
          <div>
            <div className="stat-label">PRACTICE SCORE</div>
            <div className="hud-score-num">{score}</div>
          </div>
          <div className="hud-score-divider" />
          <div>
            <div className="stat-label">ELIMINATIONS</div>
            <div className="hud-kills-num">{kills}</div>
          </div>
        </div>

        {/* Exit Button */}
        <button
          onClick={onExitGame}
          className="btn-hud-retreat"
        >
          ABANDON PRACTICE
        </button>
      </div>

      {/* 5. CENTER SCREEN MESSAGES */}
      <div className="hud-center-prompts">
        {/* Reload visual flash */}
        {isReloading && (
          <div className="reload-alert">
            RELOADING MAG
          </div>
        )}

        {/* Out of ammo flashing message */}
        {ammo === 0 && !isReloading && isPointerLocked && (
          <div className="reload-alert" style={{ borderColor: 'var(--color-red)', color: 'var(--color-red)' }}>
            OUT OF AMMO - PRESS [R]
          </div>
        )}

        {/* Cursor lock resume prompt */}
        {!isPointerLocked && (
          <div className="glass-panel locked-instructions-panel">
            <h2 className="locked-title">CAMERA UNLOCKED</h2>
            <p className="locked-desc">
              Your controls have detached. Click inside the viewport to focus your crosshair and re-engage weapon practice.
            </p>
            <div className="locked-btn-pulse">
              TAP FIELD TO LOCK
            </div>
          </div>
        )}
      </div>

      {/* 6. BOTTOM HUD BAR */}
      <div className="hud-bottom-bar">
        
        {/* VITALS GAUGE (HP & Shield) */}
        <div className="glass-panel hud-vitals-gauge">
          {/* Health Slider */}
          <div className="hud-gauge-row">
            <div className="hud-gauge-header-flex" style={{ color: 'var(--color-green)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                <Activity className="w-3.5 h-3.5" /> VITALS (HP)
              </span>
              <span style={{ fontWeight: 'bold' }}>{health} / 100</span>
            </div>
            <div className="hud-vital-track">
              <div
                className="hud-vital-fill-hp"
                style={{ width: `${health}%` }}
              />
            </div>
          </div>

          {/* Shield Slider */}
          <div className="hud-gauge-row">
            <div className="hud-gauge-header-flex" style={{ color: 'var(--color-cyan)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                <Shield className="w-3.5 h-3.5" /> ARMOR SHIELD
              </span>
              <span style={{ fontWeight: 'bold' }}>{shield} / 50</span>
            </div>
            <div className="hud-vital-track" style={{ height: '6px' }}>
              <div
                className="hud-vital-fill-shield"
                style={{ width: `${(shield / 5) * 10}%` }}
              />
            </div>
          </div>

          {/* Alert flag */}
          {health <= 30 && (
            <div className="vitals-warning-msg">
              CRITICAL DAMAGE LOCKDOWN
            </div>
          )}
        </div>

        {/* WEAPONS & GRENADES STATUS DASHBOARD (Reference image 2) */}
        <div className="glass-panel hud-weapon-dashboard">
          <div className="hud-weapon-names">
            <span className="hud-weapon-primary-title">
              {getWeaponDisplayName()}
            </span>
            <span className="hud-weapon-caliber">
              {getCaliberName()}
            </span>
          </div>

          <div className="hud-ammo-digits">
            <span className="ammo-current">{ammo}</span>
            <span className="ammo-divider">/</span>
            <span className="ammo-max">{maxAmmo}</span>
          </div>

          {/* GRENADE SLOT BAR */}
          <div className="hud-grenade-slot">
            <div className="grenade-icon-wrap">
              <Flame className="w-5 h-5" />
            </div>
            <span className="grenade-count-badge">
              FRAG: {grenadesCount}
            </span>
            <span style={{ fontSize: '0.45rem', fontFamily: 'monospace', color: 'rgba(0, 240, 255, 0.4)', marginTop: '0.1rem' }}>
              [G]
            </span>
          </div>
        </div>

      </div>

    </div>
  );
}
