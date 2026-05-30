import { createClient } from '@supabase/supabase-js';

// Configuration keys for local storage
const URL_KEY = 'webops_supabase_url';
const ANON_KEY = 'webops_supabase_anon_key';
const USER_KEY = 'webops_user_profile';

let supabaseInstance = null;

// Initial config read
const storedUrl = localStorage.getItem(URL_KEY) || '';
const storedKey = localStorage.getItem(ANON_KEY) || '';

if (storedUrl && storedKey) {
  try {
    supabaseInstance = createClient(storedUrl, storedKey);
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
  }
}

// Simulated default leaderboard if offline
const DEFAULT_LEADERBOARD = [
  { name: 'Ghost_141', score: 9850, kills: 98, deaths: 12, level: 15 },
  { name: 'Soap_MacTavish', score: 8540, kills: 85, deaths: 18, level: 12 },
  { name: 'Captain_Price', score: 7920, kills: 72, deaths: 8, level: 14 },
  { name: 'Gaz_Sgt', score: 6200, kills: 58, deaths: 22, level: 9 },
  { name: 'Roach_Tactical', score: 5400, kills: 48, deaths: 15, level: 8 }
];

export const supabaseService = {
  // Check connection status
  isConnected() {
    return supabaseInstance !== null;
  },

  // Save Supabase credentials and initialize client
  saveCredentials(url, key) {
    if (!url || !key) {
      localStorage.removeItem(URL_KEY);
      localStorage.removeItem(ANON_KEY);
      supabaseInstance = null;
      return false;
    }
    try {
      localStorage.setItem(URL_KEY, url);
      localStorage.setItem(ANON_KEY, key);
      supabaseInstance = createClient(url, key);
      return true;
    } catch (err) {
      console.error('Error saving credentials:', err);
      return false;
    }
  },

  getCredentials() {
    return {
      url: localStorage.getItem(URL_KEY) || '',
      key: localStorage.getItem(ANON_KEY) || ''
    };
  },

  // Get or create anonymous guest user
  getOrCreateProfile() {
    let profile = localStorage.getItem(USER_KEY);
    if (profile) {
      try {
        return JSON.parse(profile);
      } catch (e) {
        // Corrupt JSON
      }
    }

    // Generate random soldier guest profile
    const randomId = Math.random().toString(36).substring(2, 9);
    const guestProfile = {
      id: `guest_${randomId}`,
      name: `Recruit_${randomId}`,
      score: 0,
      kills: 0,
      deaths: 0,
      level: 1,
      xp: 0,
      loadout: 'm4',
      isGuest: true
    };
    localStorage.setItem(USER_KEY, JSON.stringify(guestProfile));
    return guestProfile;
  },

  updateLocalProfile(profile) {
    localStorage.setItem(USER_KEY, JSON.stringify(profile));
  },

  // Save stats to Supabase or LocalStorage
  async saveStats(stats) {
    const profile = this.getOrCreateProfile();
    const updatedProfile = { ...profile, ...stats };
    this.updateLocalProfile(updatedProfile);

    if (supabaseInstance) {
      try {
        const { data, error } = await supabaseInstance
          .from('webops_leaderboard')
          .upsert({
            user_id: updatedProfile.id,
            username: updatedProfile.name,
            score: updatedProfile.score,
            kills: updatedProfile.kills,
            deaths: updatedProfile.deaths,
            level: updatedProfile.level,
            updated_at: new Date().toISOString()
          });
        if (error) throw error;
        return { success: true, online: true, data };
      } catch (err) {
        console.warn('Supabase DB save failed, saved locally instead:', err.message);
        return { success: true, online: false, error: err.message };
      }
    }
    return { success: true, online: false };
  },

  // Fetch leaderboard
  async getLeaderboard() {
    if (supabaseInstance) {
      try {
        const { data, error } = await supabaseInstance
          .from('webops_leaderboard')
          .select('username, score, kills, deaths, level')
          .order('score', { ascending: false })
          .limit(10);
        
        if (error) throw error;
        
        // Map table format to frontend format
        return data.map(item => ({
          name: item.username,
          score: item.score,
          kills: item.kills,
          deaths: item.deaths,
          level: item.level
        }));
      } catch (err) {
        console.warn('Failed to fetch online leaderboard, returning local data:', err.message);
      }
    }

    // Merge current player into the default local leaderboard
    const profile = this.getOrCreateProfile();
    const localList = [...DEFAULT_LEADERBOARD];
    const playerIndex = localList.findIndex(p => p.name === profile.name);
    
    if (playerIndex >= 0) {
      localList[playerIndex] = {
        name: profile.name,
        score: profile.score,
        kills: profile.kills,
        deaths: profile.deaths,
        level: profile.level
      };
    } else {
      localList.push({
        name: profile.name,
        score: profile.score,
        kills: profile.kills,
        deaths: profile.deaths,
        level: profile.level
      });
    }

    return localList.sort((a, b) => b.score - a.score).slice(0, 10);
  }
};
