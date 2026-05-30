import React from 'react';
import { Target, Activity, Shield, Crosshair } from 'lucide-react';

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
  onExitGame
}) {
  const getWeaponDisplayName = () => {
    if (activeWeapon === 'm4') return 'M4 CARBINE';
    if (activeWeapon === 'sniper') return 'L96 SNIPER';
    if (activeWeapon === 'pistol') return 'DESERT EAGLE';
    return 'WEAPON';
  };

  const getAmmoType = () => {
    if (activeWeapon === 'm4') return '5.56x45MM';
    if (activeWeapon === 'sniper') return '7.62x51MM';
    if (activeWeapon === 'pistol') return '.50 AE';
    return 'AMMUNITION';
  };

  const percentHealth = Math.max(0, health);
  const percentShield = Math.max(0, shield);

  return (
    <div className="absolute inset-0 z-40 pointer-events-none flex flex-col justify-between p-6 hud-helmet">
      
      {/* 1. DAMAGE FLASH RADIAL VIGNETTE */}
      <div className={`damage-flash ${showDamageFlash ? 'active' : ''}`} />

      {/* 2. TOP BAR HUD (STATS & CONTROLS) */}
      <div className="flex justify-between items-start w-full">
        {/* SCORE & KILLS CARD */}
        <div className="glass-panel px-4 py-2.5 flex items-center gap-6">
          <div>
            <div className="text-[10px] font-mono text-[rgba(0,240,255,0.6)] tracking-wider">DRILL SCORE</div>
            <div className="text-lg font-black font-hud text-[#ffcc00] glow-text-orange">{score}</div>
          </div>
          <div className="h-6 w-px bg-[rgba(0,240,255,0.15)]" />
          <div>
            <div className="text-[10px] font-mono text-[rgba(0,240,255,0.6)] tracking-wider">ELIMINATIONS</div>
            <div className="text-lg font-black font-hud text-[#00f0ff] glow-text-cyan">{kills}</div>
          </div>
        </div>

        {/* EXIT BUTTON (Pointer Events enabled) */}
        <button
          onClick={onExitGame}
          className="pointer-events-auto px-4 py-2 rounded bg-[rgba(255,59,48,0.15)] text-[#ff3b30] hover:bg-[#ff3b30] hover:text-white border border-[#ff3b30] text-xs font-black tracking-widest font-hud transition-all"
        >
          RETREAT TO LOBBY
        </button>
      </div>

      {/* 3. CENTER SCREEN ELEMENTS (CROSSHAIR, HITMARKER, LOCKED PROMPTS) */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center">
        
        {/* CROSSHAIR & RETICLE */}
        {!isReloading && isPointerLocked && (
          <div className="crosshair-container">
            <div className="crosshair-dot" />
            <div className="crosshair-line crosshair-top" />
            <div className="crosshair-line crosshair-bottom" />
            <div className="crosshair-line crosshair-left" />
            <div className="crosshair-line crosshair-right" />

            {/* HITMARKER INDICATOR */}
            <div className={`hitmarker ${showHitmarker ? 'active' : ''}`}>
              <div className="hitmarker-line" style={{ backgroundColor: hitmarkerType === 'headshot' ? '#ff3b30' : '#00f0ff' }} />
              <div className="hitmarker-line" style={{ backgroundColor: hitmarkerType === 'headshot' ? '#ff3b30' : '#00f0ff' }} />
              <div className="hitmarker-line" style={{ backgroundColor: hitmarkerType === 'headshot' ? '#ff3b30' : '#00f0ff' }} />
              <div className="hitmarker-line" style={{ backgroundColor: hitmarkerType === 'headshot' ? '#ff3b30' : '#00f0ff' }} />
            </div>
          </div>
        )}

        {/* RELOAD ALERTS */}
        {isReloading && (
          <div className="hud-text-orange text-sm font-black tracking-widest animate-pulse mt-12 bg-[rgba(18,22,28,0.85)] px-4 py-2 border border-[#ff6c00] rounded">
            RELOADING MAGAZINE
          </div>
        )}

        {/* OUT OF AMMO PROMPT */}
        {ammo === 0 && !isReloading && isPointerLocked && (
          <div className="hud-text-orange text-sm font-black tracking-widest animate-pulse mt-12 bg-[rgba(255,59,48,0.2)] px-4 py-2 border border-[#ff3b30] rounded">
            LOW AMMO - PRESS [R]
          </div>
        )}

        {/* POINTER LOCK RESUME DRILL HELPER (Pointer Events enabled) */}
        {!isPointerLocked && (
          <div className="glass-panel p-6 flex flex-col items-center text-center max-w-sm border-[#00f0ff] pointer-events-auto bg-[rgba(10,12,16,0.9)] shadow-[0_0_30px_rgba(0,240,255,0.4)]">
            <h2 className="text-lg font-black font-hud text-[#00f0ff] mb-2 tracking-widest">
              TACTICAL LOCK SUSPENDED
            </h2>
            <p className="text-xs text-[rgba(224,229,235,0.7)] leading-relaxed mb-4">
              Your mouse has been unlocked. Click the battlefield screen below to focus controls and start firing.
            </p>
            <div className="px-5 py-2.5 bg-[#00f0ff] text-[#0a0b0d] font-black text-xs tracking-widest font-hud animate-pulse rounded border border-[#00f0ff]">
              ENGAGE SHOOTING LOCK
            </div>
          </div>
        )}
      </div>

      {/* 4. BOTTOM BAR HUD (HEALTH & AMMUNITION) */}
      <div className="flex flex-col md:flex-row justify-between items-end w-full gap-4 mt-auto">
        
        {/* HEALTH & SHIELD BLOCK */}
        <div className="glass-panel p-4 flex flex-col gap-2.5 min-w-[240px]">
          {/* Health Bar */}
          <div>
            <div className="flex justify-between items-center text-[10px] font-mono mb-1">
              <span className="flex items-center gap-1 text-[#34c759]">
                <Activity className="w-3.5 h-3.5" /> VITALS (HP)
              </span>
              <span className="font-bold font-hud text-[#34c759]">{percentHealth} / 100</span>
            </div>
            <div className="h-2 bg-[rgba(255,255,255,0.05)] rounded overflow-hidden border border-[rgba(52,199,89,0.15)]">
              <div
                className="h-full bg-gradient-to-r from-[#20c24d] to-[#34c759] transition-all duration-300"
                style={{ width: `${percentHealth}%` }}
              />
            </div>
          </div>

          {/* Shield Bar */}
          <div>
            <div className="flex justify-between items-center text-[10px] font-mono mb-1">
              <span className="flex items-center gap-1 text-[#00f0ff]">
                <Shield className="w-3.5 h-3.5" /> ARMOR SHIELD
              </span>
              <span className="font-bold font-hud text-[#00f0ff]">{percentShield} / 50</span>
            </div>
            <div className="h-1.5 bg-[rgba(255,255,255,0.05)] rounded overflow-hidden border border-[rgba(0,240,255,0.15)]">
              <div
                className="h-full bg-gradient-to-r from-[#00b0ff] to-[#00f0ff] transition-all duration-300"
                style={{ width: `${(percentShield / 50) * 100}%` }}
              />
            </div>
          </div>

          {/* Low health alert */}
          {health <= 30 && (
            <div className="text-[10px] font-mono text-[#ff3b30] font-bold tracking-widest animate-pulse">
              // WARNING: CRITICAL CELL DAMAGE //
            </div>
          )}
        </div>

        {/* AMMUNITION BLOCK */}
        <div className="glass-panel p-4 flex items-center justify-between min-w-[200px] border-[#00f0ff] shadow-[0_0_15px_rgba(0,240,255,0.15)]">
          <div className="flex flex-col">
            <div className="text-md font-black font-hud text-[#e0e5eb] tracking-wide">
              {getWeaponDisplayName()}
            </div>
            <div className="text-[9px] font-mono text-[rgba(0,240,255,0.6)]">
              {getAmmoType()}
            </div>
          </div>
          
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-black font-hud text-[#00f0ff] glow-text-cyan">
              {ammo}
            </span>
            <span className="text-sm font-mono text-[rgba(224,229,235,0.4)]">
              /
            </span>
            <span className="text-md font-hud text-[rgba(224,229,235,0.7)]">
              {maxAmmo}
            </span>
          </div>
        </div>

      </div>

    </div>
  );
}
