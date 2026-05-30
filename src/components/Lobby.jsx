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
      desc: 'Balanced rate of fire and low recoil. Perfect for mid-range skirmishes.',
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
    <div className="absolute inset-0 z-50 flex flex-col bg-[#0a0b0d] text-[#e0e5eb] select-none tech-grid overflow-y-auto p-4 md:p-8">
      {/* SCAN LINES EFFECT */}
      <div className="scan-line"></div>

      {/* HEADER SECTION */}
      <header className="flex flex-col md:flex-row justify-between items-center border-b border-[rgba(0,240,255,0.15)] pb-6 mb-8 w-full max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <Shield className="w-8 h-8 text-[#00f0ff] drop-shadow-[0_0_8px_rgba(0,240,255,0.5)]" />
          <div>
            <h1 className="text-2xl md:text-3xl font-black tracking-widest text-[#00f0ff] glow-text-cyan font-hud">
              WEB OPS: DRILL
            </h1>
            <p className="text-xs text-[rgba(0,240,255,0.6)] font-mono tracking-wider">
              MILITARY SHOOTING PRACTICE STACK v1.0.4
            </p>
          </div>
        </div>

        <div className="flex gap-4 items-center mt-4 md:mt-0">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded bg-[rgba(18,22,28,0.6)] border border-[rgba(0,240,255,0.15)] text-xs font-mono">
            <span className={`w-2.5 h-2.5 rounded-full ${supabaseService.isConnected() ? 'bg-[#34c759] shadow-[0_0_8px_#34c759]' : 'bg-[#ff6c00] shadow-[0_0_8px_#ff6c00]'}`} />
            {supabaseService.isConnected() ? 'ONLINE: DB SYNCED' : 'LOCAL SIMULATOR'}
          </div>

          <button
            onClick={toggleSound}
            className="p-2.5 rounded border border-[rgba(0,240,255,0.2)] bg-[rgba(18,22,28,0.8)] text-[#00f0ff] hover:bg-[#00f0ff] hover:text-[#0a0b0d] hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] transition-all"
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>

          <button
            onClick={() => setShowConfig(!showConfig)}
            className="p-2.5 rounded border border-[rgba(0,240,255,0.2)] bg-[rgba(18,22,28,0.8)] text-[#00f0ff] hover:bg-[#00f0ff] hover:text-[#0a0b0d] hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] transition-all"
            title="Database Configuration"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full max-w-7xl mx-auto flex-grow items-start pb-8">
        
        {/* LEFT COLUMN: SOLDIER SETUP & WEAPONS */}
        <section className="lg:col-span-8 flex flex-col gap-6 w-full">
          {/* PROFILE CARD */}
          <div className="glass-panel p-6 flex flex-col md:flex-row gap-6 items-center justify-between">
            <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="w-14 h-14 rounded-full border-2 border-[#00f0ff] flex items-center justify-center bg-[rgba(0,240,255,0.05)] shadow-[0_0_10px_rgba(0,240,255,0.2)]">
                <User className="w-7 h-7 text-[#00f0ff]" />
              </div>
              <div className="flex-grow">
                <div className="text-xs font-mono text-[rgba(224,229,235,0.5)] tracking-wider">SOLDIER NAME</div>
                <input
                  type="text"
                  value={profile.name}
                  onChange={handleNameChange}
                  className="bg-transparent text-xl font-bold font-hud border-b border-[rgba(0,240,255,0.3)] focus:border-[#00f0ff] outline-none text-[#00f0ff] tracking-wide w-full max-w-[240px] pt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 md:gap-10 border-t md:border-t-0 md:border-l border-[rgba(224,229,235,0.1)] pt-4 md:pt-0 md:pl-8 w-full md:w-auto">
              <div>
                <div className="text-[10px] font-mono text-[rgba(224,229,235,0.5)] tracking-wider">LEVEL</div>
                <div className="text-xl font-bold font-hud text-[#00f0ff]">{profile.level}</div>
              </div>
              <div>
                <div className="text-[10px] font-mono text-[rgba(224,229,235,0.5)] tracking-wider">SCORE</div>
                <div className="text-xl font-bold font-hud text-[#ffcc00]">{profile.score}</div>
              </div>
              <div>
                <div className="text-[10px] font-mono text-[rgba(224,229,235,0.5)] tracking-wider">KILLS/DEATHS</div>
                <div className="text-xl font-bold font-hud text-[#ff3b30]">{profile.kills}/{profile.deaths}</div>
              </div>
            </div>
          </div>

          {/* WEAPON LOADOUT */}
          <div>
            <h2 className="text-md font-bold font-hud tracking-widest text-[#00f0ff] mb-4 flex items-center gap-2">
              <Activity className="w-4 h-4" /> CHOOSE PRIMARY LOADOUT
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {weapons.map((w) => {
                const isActive = activeWeapon === w.id;
                return (
                  <div
                    key={w.id}
                    onClick={() => {
                      setActiveWeapon(w.id);
                      audioSynth.playClick(new (window.AudioContext || window.webkitAudioContext)(), 0.1, 1000, 0.05);
                    }}
                    className={`glass-panel cursor-pointer p-5 flex flex-col justify-between transition-all duration-300 transform ${
                      isActive 
                        ? 'border-[#00f0ff] shadow-[0_0_20px_rgba(0,240,255,0.25)] -translate-y-1' 
                        : 'border-[rgba(0,240,255,0.1)] opacity-70 hover:opacity-100 hover:-translate-y-0.5'
                    }`}
                  >
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-[10px] font-mono tracking-widest px-2 py-0.5 rounded bg-[rgba(0,240,255,0.1)] text-[#00f0ff] border border-[rgba(0,240,255,0.1)]">
                          {w.type}
                        </span>
                        {isActive && (
                          <span className="w-2 h-2 rounded-full bg-[#00f0ff] shadow-[0_0_8px_#00f0ff]" />
                        )}
                      </div>
                      <h3 className="text-lg font-black font-hud text-[#e0e5eb] tracking-wide mb-1">
                        {w.name}
                      </h3>
                      <p className="text-xs text-[rgba(224,229,235,0.6)] leading-relaxed mb-4">
                        {w.desc}
                      </p>
                    </div>

                    {/* Stats details */}
                    <div className="space-y-2 mt-auto border-t border-[rgba(224,229,235,0.06)] pt-3">
                      <div>
                        <div className="flex justify-between text-[10px] font-mono text-[rgba(224,229,235,0.5)]">
                          <span>DAMAGE</span>
                          <span>{w.damage}%</span>
                        </div>
                        <div className="h-1 bg-[rgba(255,255,255,0.05)] rounded overflow-hidden">
                          <div className="h-full bg-[#ff3b30]" style={{ width: `${w.damage}%` }} />
                        </div>
                      </div>
                      
                      <div>
                        <div className="flex justify-between text-[10px] font-mono text-[rgba(224,229,235,0.5)]">
                          <span>FIRE RATE</span>
                          <span>{w.fireRate}%</span>
                        </div>
                        <div className="h-1 bg-[rgba(255,255,255,0.05)] rounded overflow-hidden">
                          <div className="h-full bg-[#00f0ff]" style={{ width: `${w.fireRate}%` }} />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[10px] font-mono text-[rgba(224,229,235,0.5)]">
                          <span>ACCURACY</span>
                          <span>{w.accuracy}%</span>
                        </div>
                        <div className="h-1 bg-[rgba(255,255,255,0.05)] rounded overflow-hidden">
                          <div className="h-full bg-[#34c759]" style={{ width: `${w.accuracy}%` }} />
                        </div>
                      </div>

                      <div className="flex justify-between text-[10px] font-mono text-[rgba(224,229,235,0.5)] pt-1">
                        <span>MAGAZINE</span>
                        <span className="text-[#00f0ff] font-bold">{w.magSize} RDS</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* TUTORIAL INFO */}
          <div className="glass-panel p-5">
            <h3 className="text-sm font-bold font-hud tracking-widest text-[#00f0ff] mb-3 flex items-center gap-2">
              <HelpCircle className="w-4 h-4" /> KEYBOARD & MOUSE SCHEMATICS
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono text-[rgba(224,229,235,0.75)]">
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 rounded bg-[rgba(255,255,255,0.07)] border border-[rgba(255,255,255,0.1)] text-[#00f0ff] font-bold">W, A, S, D</span>
                <span>Movement</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 rounded bg-[rgba(255,255,255,0.07)] border border-[rgba(255,255,255,0.1)] text-[#00f0ff] font-bold">MOUSE 1</span>
                <span>Fire Weapon</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 rounded bg-[rgba(255,255,255,0.07)] border border-[rgba(255,255,255,0.1)] text-[#00f0ff] font-bold">MOUSE 2</span>
                <span>Aim (ADS)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 rounded bg-[rgba(255,255,255,0.07)] border border-[rgba(255,255,255,0.1)] text-[#00f0ff] font-bold">R</span>
                <span>Reload</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 rounded bg-[rgba(255,255,255,0.07)] border border-[rgba(255,255,255,0.1)] text-[#00f0ff] font-bold">SPACE</span>
                <span>Jump</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 rounded bg-[rgba(255,255,255,0.07)] border border-[rgba(255,255,255,0.1)] text-[#00f0ff] font-bold">SHIFT</span>
                <span>Sprint</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 rounded bg-[rgba(255,255,255,0.07)] border border-[rgba(255,255,255,0.1)] text-[#00f0ff] font-bold">C</span>
                <span>Crouch</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 rounded bg-[rgba(255,255,255,0.07)] border border-[rgba(255,255,255,0.1)] text-[#ff3b30] font-bold">ESC</span>
                <span>Unlock Mouse</span>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: LEADERBOARDS & DATABASE CONFIG */}
        <section className="lg:col-span-4 flex flex-col gap-6 w-full">
          {/* PLAY BUTTON */}
          <button
            onClick={() => {
              // Ensure audio is initialized
              const ctx = new (window.AudioContext || window.webkitAudioContext)();
              if (ctx.state === 'suspended') ctx.resume();
              onStartGame();
            }}
            className="w-full py-5 rounded bg-gradient-to-r from-[#00f0ff] to-[#00b0ff] text-[#0a0b0d] text-lg font-black tracking-widest font-hud shadow-[0_0_25px_rgba(0,240,255,0.4)] hover:shadow-[0_0_35px_rgba(0,240,255,0.65)] hover:scale-[1.02] transform transition-all flex items-center justify-center gap-2 border border-[#00f0ff]"
          >
            <Play className="w-6 h-6 fill-current" /> DEPLOY TO ARENA
          </button>

          {/* LEADERBOARD CARD */}
          <div className="glass-panel p-5 flex flex-col flex-grow min-h-[300px]">
            <h3 className="text-sm font-bold font-hud tracking-widest text-[#00f0ff] mb-4 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#ffcc00]" /> GLOBAL LEADERBOARD
            </h3>

            <div className="flex-grow space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {leaderboard.map((item, idx) => {
                const isMe = item.name === profile.name;
                return (
                  <div
                    key={idx}
                    className={`flex items-center justify-between p-2.5 rounded text-xs font-mono ${
                      isMe 
                        ? 'bg-[rgba(0,240,255,0.15)] border border-[rgba(0,240,255,0.35)] text-[#00f0ff] font-bold' 
                        : 'bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.05)] text-[rgba(224,229,235,0.85)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`w-5 text-right font-hud font-bold ${idx === 0 ? 'text-[#ffcc00]' : idx === 1 ? 'text-[#e0e5eb]' : idx === 2 ? 'text-[#ff6c00]' : 'text-[rgba(224,229,235,0.4)]'}`}>
                        {idx + 1}.
                      </span>
                      <span className="truncate max-w-[120px]">{item.name}</span>
                      <span className="px-1 py-0.5 rounded bg-[rgba(255,255,255,0.05)] text-[10px] text-[rgba(224,229,235,0.5)]">
                        Lvl {item.level}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-[rgba(224,229,235,0.5)]">{item.kills}K</span>
                      <span className="text-[#ffcc00] font-bold font-hud">{item.score}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            
            <button
              onClick={fetchLeaderboard}
              className="mt-4 text-[10px] font-mono tracking-wider text-[#00f0ff] hover:underline bg-transparent border-0 cursor-pointer self-start"
            >
              // REFRESH LEADERBOARD DATA
            </button>
          </div>

          {/* EXPANDABLE SUPABASE CONFIG FORM */}
          {showConfig && (
            <div className="glass-panel p-5 animate-fade-in border-[#ff6c00]">
              <h3 className="text-xs font-bold font-hud tracking-widest text-[#ff6c00] mb-3 flex items-center gap-1.5">
                <Database className="w-4 h-4" /> SUPABASE DATABASE CONNECTION
              </h3>
              <form onSubmit={handleConnectDb} className="space-y-3.5">
                <div>
                  <label className="block text-[10px] font-mono text-[rgba(224,229,235,0.5)] mb-1">
                    SUPABASE URL
                  </label>
                  <input
                    type="text"
                    value={dbUrl}
                    onChange={(e) => setDbUrl(e.target.value)}
                    placeholder="https://your-project.supabase.co"
                    className="w-full px-2.5 py-1.5 rounded bg-[rgba(0,0,0,0.5)] border border-[rgba(255,108,0,0.2)] text-xs text-[#e0e5eb] focus:outline-none focus:border-[#ff6c00]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-[rgba(224,229,235,0.5)] mb-1">
                    SUPABASE ANON API KEY
                  </label>
                  <input
                    type="password"
                    value={dbKey}
                    onChange={(e) => setDbKey(e.target.value)}
                    placeholder="eyJhbGciOi..."
                    className="w-full px-2.5 py-1.5 rounded bg-[rgba(0,0,0,0.5)] border border-[rgba(255,108,0,0.2)] text-xs text-[#e0e5eb] focus:outline-none focus:border-[#ff6c00]"
                    required
                  />
                </div>
                
                {connectionMsg && (
                  <p className={`text-[10px] font-mono ${connectionMsg.includes('successfully') ? 'text-[#34c759]' : 'text-[#ff3b30]'}`}>
                    {connectionMsg}
                  </p>
                )}

                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={isConnecting}
                    className="flex-grow py-1.5 rounded bg-[rgba(255,108,0,0.15)] text-[#ff6c00] hover:bg-[#ff6c00] hover:text-[#0a0b0d] border border-[#ff6c00] text-xs font-bold transition-all"
                  >
                    {isConnecting ? 'CONNECTING...' : 'CONNECT'}
                  </button>
                  
                  {supabaseService.isConnected() && (
                    <button
                      type="button"
                      onClick={handleDisconnectDb}
                      className="px-3 py-1.5 rounded bg-[rgba(255,59,48,0.1)] text-[#ff3b30] hover:bg-[#ff3b30] hover:text-white border border-[#ff3b30] text-xs font-bold transition-all"
                    >
                      DISCONNECT
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}
        </section>
      </main>

      {/* FOOTER */}
      <footer className="w-full max-w-7xl mx-auto border-t border-[rgba(224,229,235,0.06)] mt-8 pt-4 flex flex-col sm:flex-row justify-between items-center text-[10px] font-mono text-[rgba(224,229,235,0.4)]">
        <div>CODENAME: ANTIMATTER SHIELD PRACTICE PROJECT</div>
        <div className="mt-2 sm:mt-0">MADE WITH THREE.JS & REACT THREE FIBER</div>
      </footer>
    </div>
  );
}
