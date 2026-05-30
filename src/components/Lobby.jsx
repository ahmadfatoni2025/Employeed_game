import React, { useState, useEffect } from 'react';
import { supabaseService } from '../services/supabase';
import { audioSynth } from '../services/audio';
import { Settings, Volume2, VolumeX, Shield, Activity, Database, User, Lock, Play, Trophy, HelpCircle } from 'lucide-react';

export default function Lobby({ onStartGame, activeWeapon, setActiveWeapon }) {
  const [profile, setProfile] = useState({ name: '', score: 0, kills: 0, deaths: 0, level: 1 });
  const [leaderboard, setLeaderboard] = useState([]);
  const [isMuted, setIsMuted] = useState(audioSynth.getMuteState());
  const [showConfig, setShowConfig] = useState(false);
  const [dbUrl, setDbUrl] = useState('');
  const [dbKey, setDbKey] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionMsg, setConnectionMsg] = useState('');

  // Load profile & leaderboard on mount
  useEffect(() => {
    const userProfile = supabaseService.getOrCreateProfile();
    setProfile(userProfile);

    const creds = supabaseService.getCredentials();
    setDbUrl(creds.url);
    setDbKey(creds.key);

    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    const list = await supabaseService.getLeaderboard();
    setLeaderboard(list);
  };

  const handleNameChange = (e) => {
    const newName = e.target.value.substring(0, 16);
    const updated = { ...profile, name: newName || 'Recruit' };
    setProfile(updated);
    supabaseService.updateLocalProfile(updated);
  };

  const toggleSound = () => {
    const muted = audioSynth.toggleMute();
    setIsMuted(muted);
    // Play a brief hitmarker confirmation sound if unmuted
    if (!muted) {
      setTimeout(() => {
        audioSynth.playHitmarker();
      }, 50);
    }
  };

  const handleConnectDb = async (e) => {
    e.preventDefault();
    setIsConnecting(true);
    setConnectionMsg('');

    const success = supabaseService.saveCredentials(dbUrl, dbKey);
    
    // Simulate delay for user feedback
    setTimeout(async () => {
      setIsConnecting(false);
      if (success && supabaseService.isConnected()) {
        setConnectionMsg('Connected successfully! Database is synced.');
        // Push current stats
        await supabaseService.saveStats(profile);
        fetchLeaderboard();
      } else {
        setConnectionMsg('Failed to connect. Please check credentials.');
      }
    }, 1000);
  };

  const handleDisconnectDb = () => {
    supabaseService.saveCredentials('', '');
    setDbUrl('');
    setDbKey('');
    setConnectionMsg('Disconnected from database.');
    fetchLeaderboard();
  };

  const weapons = [
    {
      id: 'm4',
      name: 'M4 CARBINE',
      type: 'Assault Rifle',
      desc: 'Balanced rate of fire and low recoil. Perfect for mid-range practice.',
      damage: 75,
      fireRate: 85,
      accuracy: 65,
      mobility: 70,
      magSize: 30,
      ammoType: '5.56x45mm'
    },
    {
      id: 'sniper',
      name: 'L96 SNIPER',
      type: 'Bolt-Action Rifle',
      desc: 'Extreme damage and zoom. Slow fire rate but devastating single shot.',
      damage: 100,
      fireRate: 15,
      accuracy: 95,
      mobility: 40,
      magSize: 5,
      ammoType: '7.62x51mm NATO'
    },
    {
      id: 'pistol',
      name: 'DESERT EAGLE',
      type: 'Heavy Handgun',
      desc: 'High caliber sidearm. Strong stopping power with moderate recoil.',
      damage: 60,
      fireRate: 40,
      accuracy: 75,
      mobility: 90,
      magSize: 7,
      ammoType: '.50 AE'
    }
  ];

  return (
    <div className="lobby-wrapper tech-grid">
      {/* SCAN LINES EFFECT */}
      <div className="scan-line"></div>

      {/* HEADER SECTION */}
      <header className="lobby-header">
        <div className="lobby-brand">
          <Shield className="w-8 h-8 text-[#00f0ff]" style={{ filter: 'drop-shadow(0 0 8px rgba(0,240,255,0.5))' }} />
          <div>
            <h1 className="lobby-title glow-text-cyan">
              WEB OPS: DRILL
            </h1>
            <p className="lobby-subtitle">
              MILITARY SHOOTING PRACTICE STACK v1.0.4
            </p>
          </div>
        </div>

        <div className="lobby-controls">
          <div className="status-badge">
            <span 
              className={`status-dot ${supabaseService.isConnected() ? 'online' : 'offline'}`} 
            />
            {supabaseService.isConnected() ? 'ONLINE: DB SYNCED' : 'LOCAL SIMULATOR'}
          </div>

          <button
            onClick={toggleSound}
            className="icon-btn"
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>

          <button
            onClick={() => setShowConfig(!showConfig)}
            className="icon-btn"
            title="Database Configuration"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="lobby-grid">
        
        {/* LEFT COLUMN: SOLDIER SETUP & WEAPONS */}
        <section className="lobby-col-left">
          {/* PROFILE CARD */}
          <div className="glass-panel profile-panel">
            <div className="profile-avatar-group">
              <div className="profile-avatar">
                <User className="w-7 h-7 text-[#00f0ff]" />
              </div>
              <div>
                <div className="stat-label">SOLDIER NAME</div>
                <input
                  type="text"
                  value={profile.name}
                  onChange={handleNameChange}
                  className="profile-name-input"
                />
              </div>
            </div>

            <div className="profile-stats-group">
              <div>
                <div className="stat-label">LEVEL</div>
                <div className="stat-val-cyan">{profile.level}</div>
              </div>
              <div>
                <div className="stat-label">SCORE</div>
                <div className="stat-val-yellow">{profile.score}</div>
              </div>
              <div>
                <div className="stat-label">KILLS / DEATHS</div>
                <div className="stat-val-red">{profile.kills} / {profile.deaths}</div>
              </div>
            </div>
          </div>

          {/* WEAPON LOADOUT */}
          <div>
            <h2 className="loadout-header">
              <Activity className="w-4 h-4" /> CHOOSE PRIMARY LOADOUT
            </h2>
            <div className="weapons-row">
              {weapons.map((w) => {
                const isActive = activeWeapon === w.id;
                return (
                  <div
                    key={w.id}
                    onClick={() => {
                      setActiveWeapon(w.id);
                      audioSynth.playClick(new (window.AudioContext || window.webkitAudioContext)(), 0.1, 1000, 0.05);
                    }}
                    className={`glass-panel weapon-card ${isActive ? 'active' : ''}`}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <span className="weapon-badge">
                          {w.type}
                        </span>
                        {isActive && (
                          <span className="status-dot online" style={{ width: '8px', height: '8px' }} />
                        )}
                      </div>
                      <h3 className="weapon-card-title">
                        {w.name}
                      </h3>
                      <p className="weapon-card-desc">
                        {w.desc}
                      </p>
                    </div>

                    {/* Stats details */}
                    <div className="weapon-stat-row">
                      <div>
                        <div className="weapon-stat-label-flex">
                          <span>DAMAGE</span>
                          <span>{w.damage}%</span>
                        </div>
                        <div className="progress-track">
                          <div className="progress-fill-red" style={{ width: `${w.damage}%` }} />
                        </div>
                      </div>
                      
                      <div style={{ marginTop: '0.5rem' }}>
                        <div className="weapon-stat-label-flex">
                          <span>FIRE RATE</span>
                          <span>{w.fireRate}%</span>
                        </div>
                        <div className="progress-track">
                          <div className="progress-fill-cyan" style={{ width: `${w.fireRate}%` }} />
                        </div>
                      </div>

                      <div style={{ marginTop: '0.5rem' }}>
                        <div className="weapon-stat-label-flex">
                          <span>ACCURACY</span>
                          <span>{w.accuracy}%</span>
                        </div>
                        <div className="progress-track">
                          <div className="progress-fill-green" style={{ width: `${w.accuracy}%` }} />
                        </div>
                      </div>

                      <div className="weapon-card-ammo">
                        <span>MAGAZINE CAPACITY</span>
                        <span style={{ color: 'var(--color-cyan)', fontWeight: 'bold' }}>{w.magSize} RDS</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* TUTORIAL INFO */}
          <div className="glass-panel tutorial-panel">
            <h3 className="tutorial-title">
              <HelpCircle className="w-4 h-4" /> KEYBOARD & MOUSE SCHEMATICS
            </h3>
            <div className="tutorial-grid">
              <div className="tutorial-item">
                <span className="key-badge">W,A,S,D</span>
                <span>Move</span>
              </div>
              <div className="tutorial-item">
                <span className="key-badge">MOUSE 1</span>
                <span>Fire Weapon</span>
              </div>
              <div className="tutorial-item">
                <span className="key-badge">MOUSE 2</span>
                <span>ADS Zoom</span>
              </div>
              <div className="tutorial-item">
                <span className="key-badge">R</span>
                <span>Reload</span>
              </div>
              <div className="tutorial-item">
                <span className="key-badge">SPACE</span>
                <span>Jump</span>
              </div>
              <div className="tutorial-item">
                <span className="key-badge">SHIFT</span>
                <span>Sprint</span>
              </div>
              <div className="tutorial-item">
                <span className="key-badge">C</span>
                <span>Crouch</span>
              </div>
              <div className="tutorial-item">
                <span className="key-badge">G</span>
                <span>Throw Frag</span>
              </div>
              <div className="tutorial-item" style={{ gridColumn: 'span 2' }}>
                <span className="key-badge-red">ESC</span>
                <span>Unlock Mouse / Back</span>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: LEADERBOARDS & DATABASE CONFIG */}
        <section className="lobby-col-right">
          {/* PLAY BUTTON */}
          <button
            onClick={() => {
              // Ensure audio context is ready
              const ctx = new (window.AudioContext || window.webkitAudioContext)();
              if (ctx.state === 'suspended') ctx.resume();
              onStartGame();
            }}
            className="btn-deploy"
          >
            <Play className="w-6 h-6" style={{ fill: 'currentColor' }} /> DEPLOY TO ARENA
          </button>

          {/* LEADERBOARD CARD */}
          <div className="glass-panel leaderboard-panel">
            <h3 className="leaderboard-title">
              <Trophy className="w-4 h-4 text-[#ffcc00]" /> GLOBAL LEADERBOARD
            </h3>

            <div className="leaderboard-rows">
              {leaderboard.map((item, idx) => {
                const isMe = item.name === profile.name;
                return (
                  <div
                    key={idx}
                    className={`leaderboard-row ${isMe ? 'me' : ''}`}
                  >
                    <div className="leaderboard-player-info">
                      <span className={`rank-num ${idx === 0 ? 'rank-1' : idx === 1 ? 'rank-2' : idx === 2 ? 'rank-3' : 'rank-rest'}`}>
                        {idx + 1}.
                      </span>
                      <span>{item.name}</span>
                      <span className="player-lvl-tag">
                        Lvl {item.level}
                      </span>
                    </div>
                    <div className="leaderboard-scores">
                      <span style={{ color: 'rgba(224,229,235,0.5)' }}>{item.kills}K</span>
                      <span className="score-val">{item.score}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            
            <button
              onClick={fetchLeaderboard}
              style={{
                marginTop: 'auto',
                paddingTop: '1rem',
                textAlign: 'left',
                background: 'none',
                border: 'none',
                color: 'var(--color-cyan)',
                fontFamily: 'monospace',
                fontSize: '0.65rem',
                cursor: 'pointer',
                textDecoration: 'underline'
              }}
            >
              // REFETCH LEADERBOARD STATS
            </button>
          </div>

          {/* EXPANDABLE SUPABASE CONFIG FORM */}
          {showConfig && (
            <div className="glass-panel db-panel">
              <h3 className="db-title">
                <Database className="w-4 h-4" /> DATABASE CONTROL PANEL
              </h3>
              <form onSubmit={handleConnectDb} className="db-form">
                <div className="db-field">
                  <label className="db-field-label">
                    SUPABASE URL
                  </label>
                  <input
                    type="text"
                    value={dbUrl}
                    onChange={(e) => setDbUrl(e.target.value)}
                    placeholder="https://your-project.supabase.co"
                    className="db-form-input"
                    required
                  />
                </div>
                <div className="db-field">
                  <label className="db-field-label">
                    SUPABASE API KEY
                  </label>
                  <input
                    type="password"
                    value={dbKey}
                    onChange={(e) => setDbKey(e.target.value)}
                    placeholder="eyJhbGciOi..."
                    className="db-form-input"
                    required
                  />
                </div>
                
                {connectionMsg && (
                  <p 
                    className="db-status-msg" 
                    style={{ color: connectionMsg.includes('successfully') ? 'var(--color-green)' : 'var(--color-red)' }}
                  >
                    {connectionMsg}
                  </p>
                )}

                <div className="db-actions-row">
                  <button
                    type="submit"
                    disabled={isConnecting}
                    className="db-connect-btn"
                  >
                    {isConnecting ? 'SYNCING...' : 'CONNECT'}
                  </button>
                  
                  {supabaseService.isConnected() && (
                    <button
                      type="button"
                      onClick={handleDisconnectDb}
                      className="db-disconnect-btn"
                    >
                      CLEAR
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}
        </section>
      </main>

      {/* FOOTER */}
      <footer className="lobby-footer">
        <div>CODENAME: ANTIMATTER WEB DRILL CORE</div>
        <div>STYLING DRIVEN BY VANILLA CSS DEFAULTS</div>
      </footer>
    </div>
  );
}
