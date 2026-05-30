import React, { useState, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import Lobby from './components/Lobby';
import HUD from './components/HUD';
import Arena from './components/Arena';
import Player from './components/Player';
import Enemies from './components/Enemies';
import { supabaseService } from './services/supabase';
import { audioSynth } from './services/audio';

// Waypoints for AI Drones patrol patterns
const DRONE_CONFIGS = [
  {
    id: 'drone_1',
    x: -12, y: 3.5, z: -15,
    hp: 100, maxHp: 100, speed: 3.5,
    currentWaypoint: 0,
    waypoints: [{ x: -12, z: -15 }, { x: -12, z: 10 }, { x: -30, z: -5 }]
  },
  {
    id: 'drone_2',
    x: 22, y: 4, z: -8,
    hp: 100, maxHp: 100, speed: 4,
    currentWaypoint: 0,
    waypoints: [{ x: 22, z: -8 }, { x: 8, z: -25 }, { x: 28, z: -28 }]
  },
  {
    id: 'drone_3',
    x: 0, y: 3, z: -32,
    hp: 120, maxHp: 120, speed: 2.2, // beefy drone
    currentWaypoint: 0,
    waypoints: [{ x: 0, z: -32 }, { x: -20, z: -32 }, { x: 20, z: -32 }]
  },
  {
    id: 'drone_4',
    x: -32, y: 3.2, z: 24,
    hp: 80, maxHp: 80, speed: 5, // fast drone
    currentWaypoint: 0,
    waypoints: [{ x: -32, z: 24 }, { x: -10, z: 12 }, { x: -25, z: 32 }]
  }
];

// 3D Impact Sparks Particle System
const Sparks = React.forwardRef((props, ref) => {
  const [particles, setParticles] = useState([]);

  React.useImperativeHandle(ref, () => ({
    trigger(point) {
      const sparkCount = 18;
      const newSparks = [];
      for (let i = 0; i < sparkCount; i++) {
        newSparks.push({
          pos: point.clone(),
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 6,
            Math.random() * 5.5 + 1.8,
            (Math.random() - 0.5) * 6
          ),
          age: 0,
          id: Math.random()
        });
      }
      setParticles(prev => [...prev, ...newSparks]);
    }
  }));

  // Update particle positions
  useFrame((state, delta) => {
    if (particles.length === 0) return;
    const d = Math.min(delta, 0.1);

    setParticles(prev =>
      prev
        .map(p => {
          // Add velocity
          p.pos.addScaledVector(p.vel, d);
          // Apply gravity
          p.vel.y -= 12 * d;
          p.age += d;
          return p;
        })
        .filter(p => p.age < 0.5) // lifespan 0.5s
    );
  });

  return (
    <group>
      {particles.map(p => (
        <mesh key={p.id} position={[p.pos.x, p.pos.y, p.pos.z]}>
          <sphereGeometry args={[0.08, 4, 4]} />
          <meshBasicMaterial color="#ffbd2e" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
});

// Panning camera while in Lobby state
function CinematicCamera() {
  const { camera } = useThree();
  
  useFrame((state) => {
    const time = state.clock.getElapsedTime() * 0.06; // Panning camera speed
    const x = Math.sin(time) * 36;
    const z = Math.cos(time) * 36;
    camera.position.set(x, 11, z);
    camera.lookAt(new THREE.Vector3(0, 2, 0));
    camera.fov = 68;
    camera.updateProjectionMatrix();
  });

  return null;
}

// Grenades physics manager running inside the R3F Frame Loop
function GrenadesManager({ grenades, setGrenades, onExplode }) {
  useFrame((state, delta) => {
    if (grenades.length === 0) return;
    const d = Math.min(delta, 0.1);

    setGrenades(prev => {
      let expired = false;
      const updated = prev.map(g => {
        // Gravity
        g.vel.y -= 9.8 * d;
        // Position offset
        g.pos.addScaledVector(g.vel, d);

        // Floor bounce check
        if (g.pos.y < 0.2) {
          g.pos.y = 0.2;
          g.vel.y = -g.vel.y * 0.45; // loss bounce
          g.vel.x *= 0.65; // friction
          g.vel.z *= 0.65;
        }

        g.age += d;

        // Trigger explosion after 1.5s fuse
        if (g.age >= 1.5) {
          expired = true;
          // Timeout execution to avoid React state batch update warnings
          setTimeout(() => {
            onExplode(g.pos.clone());
          }, 0);
          return null; // filter out
        }
        return { ...g };
      }).filter(Boolean);

      return expired ? updated : updated;
    });
  });

  return null;
}

export default function App() {
  const [gameState, setGameState] = useState('lobby'); // 'lobby' | 'game'
  const [activeWeapon, setActiveWeapon] = useState('m4'); // 'm4' | 'sniper' | 'pistol'
  
  // Combat HUD states
  const [health, setHealth] = useState(100);
  const [shield, setShield] = useState(50);
  const [score, setScore] = useState(0);
  const [kills, setKills] = useState(0);
  const [deaths, setDeaths] = useState(0);
  const [level, setLevel] = useState(1);

  // Weapon details
  const [ammo, setAmmo] = useState(30);
  const [isReloading, setIsReloading] = useState(false);
  const [grenadesCount, setGrenadesCount] = useState(2); // Tactical frags slot

  // Minimap tracking coordinates
  const [playerPosition, setPlayerPosition] = useState({ x: 0, z: 25 });
  const [playerRotation, setPlayerRotation] = useState(0);

  // Active grenades & drones state
  const [grenades, setGrenades] = useState([]);
  const [drones, setDrones] = useState(JSON.parse(JSON.stringify(DRONE_CONFIGS)));

  // Interactive feedback triggers
  const [showDamageFlash, setShowDamageFlash] = useState(false);
  const [showHitmarker, setShowHitmarker] = useState(false);
  const [hitmarkerType, setHitmarkerType] = useState('body'); // 'body' | 'headshot'
  const [damagePopups, setDamagePopups] = useState([]); // { id, text, x, y, z, isHeadshot }
  const [isPointerLocked, setIsPointerLocked] = useState(false);

  const sparksRef = useRef();

  // Load stats from profile storage on start
  useEffect(() => {
    const profile = supabaseService.getOrCreateProfile();
    setScore(profile.score || 0);
    setKills(profile.kills || 0);
    setDeaths(profile.deaths || 0);
    setLevel(profile.level || 1);
  }, []);

  // Update ammo max limit when changing weapon
  const getMagSize = (wpn) => {
    if (wpn === 'sniper') return 5;
    if (wpn === 'pistol') return 7;
    return 30; // M4 Carbine
  };

  const maxAmmo = getMagSize(activeWeapon);

  useEffect(() => {
    setAmmo(maxAmmo);
    setIsReloading(false);
  }, [activeWeapon]);

  // Sync stats update helper
  const syncPlayerStats = async (updatedScore, updatedKills, updatedDeaths) => {
    const nextLevel = Math.floor(updatedScore / 1000) + 1;
    setLevel(nextLevel);

    const stats = {
      score: updatedScore,
      kills: updatedKills,
      deaths: updatedDeaths,
      level: nextLevel
    };
    
    // Save locally and push to Supabase if connected
    await supabaseService.saveStats(stats);
  };

  // Register shooting hit on drone
  const handleRegisterHit = (droneId, damage, isHeadshot, hitPoint) => {
    // Play hitmarker ping sound
    audioSynth.playHitmarker();
    
    // Set hitmarker indicators
    setHitmarkerType(isHeadshot ? 'headshot' : 'body');
    setShowHitmarker(true);
    setTimeout(() => setShowHitmarker(false), 200);

    // Spawn floating damage numbers in 3D
    const popupId = Math.random().toString();
    const label = isHeadshot ? `-${damage} CRITICAL` : `-${damage}`;
    const newPopup = {
      id: popupId,
      text: label,
      x: hitPoint.x,
      y: hitPoint.y + 0.3,
      z: hitPoint.z,
      isHeadshot
    };
    setDamagePopups(prev => [...prev, newPopup]);
    
    // Fade out damage popup after 0.8s
    setTimeout(() => {
      setDamagePopups(prev => prev.filter(p => p.id !== popupId));
    }, 800);

    // Subtract HP from target
    setDrones(prev =>
      prev.map(d => {
        if (d.id === droneId) {
          const nextHp = Math.max(0, d.hp - damage);
          
          // Check if drone was destroyed
          if (nextHp === 0 && d.hp > 0) {
            handleDroneDestruction(d);
          }
          return { ...d, hp: nextHp };
        }
        return d;
      })
    );
  };

  // Handle destroyed drone
  const handleDroneDestruction = (destroyedDrone) => {
    audioSynth.playExplosion();

    // Reward player points
    const rewardScore = destroyedDrone.maxHp === 120 ? 150 : 100; // heavier drone gives more score
    const nextScore = score + rewardScore;
    const nextKills = kills + 1;

    setScore(nextScore);
    setKills(nextKills);
    syncPlayerStats(nextScore, nextKills, deaths);

    // Respawn target dummy after 4 seconds
    setTimeout(() => {
      setDrones(prev =>
        prev.map(d => {
          if (d.id === destroyedDrone.id) {
            return {
              ...d,
              hp: d.maxHp,
              x: d.waypoints[0].x,
              z: d.waypoints[0].z,
              currentWaypoint: 0
            };
          }
          return d;
        })
      );
    }, 4000);
  };

  // Handle taking damage
  const handlePlayerDamage = (amount) => {
    if (gameState !== 'game' || !isPointerLocked) return;

    // Apply shield absorption if available
    let nextShield = shield;
    let nextHealth = health;

    if (shield > 0) {
      const absorbed = Math.min(shield, amount);
      nextShield -= absorbed;
      amount -= absorbed;
    }

    if (amount > 0) {
      nextHealth = Math.max(0, health - amount);
    }

    setShield(nextShield);
    setHealth(nextHealth);

    // Triggers damage screen warning flash
    setShowDamageFlash(true);
    setTimeout(() => setShowDamageFlash(false), 300);

    // Grunt sound effect
    audioSynth.playHurt();

    // If player falls in battle, trigger defeat reset
    if (nextHealth <= 0) {
      handlePlayerDefeat();
    }
  };

  // Handle player death
  const handlePlayerDefeat = () => {
    audioSynth.playExplosion();

    const nextDeaths = deaths + 1;
    setDeaths(nextDeaths);
    
    // Penalize score slightly (mimic COD rank practice penalty)
    const nextScore = Math.max(0, score - 200);
    setScore(nextScore);
    syncPlayerStats(nextScore, kills, nextDeaths);

    // Reset values
    setHealth(100);
    setShield(50);
    setGrenadesCount(2);

    // Force unlock pointer to alert player
    document.exitPointerLock();
  };

  // Launcher handle for grenades
  const handleThrowGrenade = (pos, vel) => {
    // Pin pull click sound
    audioSynth.playClick(new (window.AudioContext || window.webkitAudioContext)(), 0, 800, 0.08);

    const id = Math.random().toString();
    const newGrenade = {
      id,
      pos,
      vel,
      age: 0
    };
    setGrenades(prev => [...prev, newGrenade]);
  };

  // Handle grenade detonation
  const handleGrenadeExplosion = (explosionPos) => {
    audioSynth.playExplosion();

    // Sparks twice for heavy blast look
    if (sparksRef.current) {
      sparksRef.current.trigger(explosionPos);
      sparksRef.current.trigger(explosionPos);
    }

    // Splash damage calculations
    const explosionRadius = 9.5;
    const maxExplosionDamage = 110;

    setDrones(prev =>
      prev.map(d => {
        const dronePos = new THREE.Vector3(d.x, d.y, d.z);
        const dist = explosionPos.distanceTo(dronePos);

        if (dist < explosionRadius) {
          const fraction = 1 - (dist / explosionRadius);
          const dmg = Math.round(maxExplosionDamage * fraction);

          // Register damage numbers popup
          const popupId = Math.random().toString();
          const newPopup = {
            id: popupId,
            text: `-${dmg} BLAST`,
            x: d.x,
            y: d.y + 0.5,
            z: d.z,
            isHeadshot: false
          };
          setDamagePopups(pop => [...pop, newPopup]);
          setTimeout(() => {
            setDamagePopups(pop => pop.filter(p => p.id !== popupId));
          }, 800);

          const nextHp = Math.max(0, d.hp - dmg);
          if (nextHp === 0 && d.hp > 0) {
            handleDroneDestruction(d);
          }
          return { ...d, hp: nextHp };
        }
        return d;
      })
    );
  };

  const handleStartGame = () => {
    setHealth(100);
    setShield(50);
    setGrenadesCount(2);
    setDrones(JSON.parse(JSON.stringify(DRONE_CONFIGS)));
    setGameState('game');
  };

  const handleExitGame = () => {
    try {
      document.exitPointerLock();
    } catch (e) {}
    setGameState('lobby');
  };

  return (
    <div className="relative w-full h-full" style={{ width: '100vw', height: '100vh', overflow: 'hidden' }}>
      
      {/* 1. LOBBY UI OVERLAY */}
      {gameState === 'lobby' && (
        <Lobby
          onStartGame={handleStartGame}
          activeWeapon={activeWeapon}
          setActiveWeapon={setActiveWeapon}
        />
      )}

      {/* 2. GAME HUD OVERLAY */}
      {gameState === 'game' && (
        <HUD
          ammo={ammo}
          maxAmmo={maxAmmo}
          activeWeapon={activeWeapon}
          isReloading={isReloading}
          health={health}
          shield={shield}
          score={score}
          kills={kills}
          showHitmarker={showHitmarker}
          hitmarkerType={hitmarkerType}
          showDamageFlash={showDamageFlash}
          isPointerLocked={isPointerLocked}
          onExitGame={handleExitGame}
          playerRotation={playerRotation}
          playerPosition={playerPosition}
          drones={drones.filter(d => d.hp > 0)}
          grenadesCount={grenadesCount}
        />
      )}

      {/* 3. PERSISTENT 3D CANVAS WORLD */}
      <Canvas
        shadows
        style={{ position: 'absolute', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 10 }}
        camera={{ position: [0, 1.6, 25], fov: 75, near: 0.1, far: 200 }}
        onCreated={({ gl }) => {
          gl.shadowMap.enabled = true;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
        }}
      >
        {/* Sky shader and fog limits */}
        <color attach="background" args={['#0a0b0d']} />
        <fog attach="fog" args={['#0a0b0d', 15, 65]} />

        {/* Level static objects */}
        <Arena />

        {/* AI Drone soldiers */}
        <Enemies
          drones={drones.filter(d => d.hp > 0)}
          setDrones={setDrones}
          onPlayerDamage={handlePlayerDamage}
          isGameActive={gameState === 'game' && isPointerLocked}
        />

        {/* Gunshot wall collision impact sparks */}
        <Sparks ref={sparksRef} />

        {/* Grenade physics updates */}
        <GrenadesManager
          grenades={grenades}
          setGrenades={setGrenades}
          onExplode={handleGrenadeExplosion}
        />

        {/* Throwable grenades 3D rendering meshes */}
        {grenades.map(g => (
          <mesh key={g.id} position={[g.pos.x, g.pos.y, g.pos.z]} castShadow>
            <sphereGeometry args={[0.18, 8, 8]} />
            <meshStandardMaterial color="#304030" roughness={0.7} metalness={0.9} />
          </mesh>
        ))}

        {/* Cinematic camera in menu, Pointer controls in game */}
        {gameState === 'lobby' ? (
          <CinematicCamera />
        ) : (
          <Player
            activeWeapon={activeWeapon}
            ammo={ammo}
            setAmmo={setAmmo}
            maxAmmo={maxAmmo}
            isReloading={isReloading}
            setIsReloading={setIsReloading}
            score={score}
            setScore={setScore}
            kills={kills}
            setKills={setKills}
            health={health}
            onTakeDamage={handlePlayerDamage}
            registerHit={handleRegisterHit}
            sparksRef={sparksRef}
            drones={drones.filter(d => d.hp > 0)}
            onPlayerMove={setPlayerPosition}
            onPlayerRotate={setPlayerRotation}
            onThrowGrenade={handleThrowGrenade}
            grenadesCount={grenadesCount}
            setGrenadesCount={setGrenadesCount}
          />
        )}

        {/* Projecting 3D floating damage labels */}
        {damagePopups.map((popup) => (
          <Html
            key={popup.id}
            position={[popup.x, popup.y, popup.z]}
            center
            distanceFactor={10}
          >
            <div style={{
              color: popup.isHeadshot ? '#ff3b30' : '#ffcc00',
              fontWeight: 'bold',
              fontFamily: "'Orbitron', sans-serif",
              fontSize: popup.isHeadshot ? '16px' : '12px',
              textShadow: '0 0 5px rgba(0,0,0,0.9), 0 0 8px currentColor',
              whiteSpace: 'nowrap',
              animation: 'float-up-fade 0.8s ease-out forwards',
              pointerEvents: 'none'
            }}>
              {popup.text}
            </div>
          </Html>
        ))}
      </Canvas>

      {/* Floating numbers keyframes */}
      <style>{`
        @keyframes float-up-fade {
          0% { transform: translateY(0) scale(0.85); opacity: 0; }
          15% { transform: translateY(-10px) scale(1.1); opacity: 1; }
          80% { opacity: 1; }
          100% { transform: translateY(-30px) scale(0.9); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
