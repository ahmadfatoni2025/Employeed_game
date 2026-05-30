# Product Requirements Document: 3D Open World Web Game

## Problem Statement
Casual gamers often seek engaging 3D experiences that are easy to access and play. However, many existing 3D games require downloads or specific platforms, limiting their accessibility. A web-based 3D open world game with smooth performance, optimized rendering, and real-time multiplayer features can provide a seamless and immersive experience for casual gamers.

## Goals & Success Metrics
### Goals
1. **User Engagement:** Create a highly engaging and immersive 3D open world environment.
2. **Performance Optimization:** Ensure smooth performance and optimized rendering to maintain a high frame rate even on lower-end devices.
3. **Seamless Experience:** Provide a seamless user experience with auto-save and real-time multiplayer synchronization.
4. **User Retention:** Achieve a high user retention rate by offering compelling gameplay and features.

### Success Metrics
1. **User Engagement:** Average session duration of at least 30 minutes per user.
2. **Performance Optimization:** Maintain a consistent frame rate of 60 FPS on 90% of devices.
3. **Seamless Experience:** Auto-save functionality successfully Syncs user data 99.9% of the time.
4. **User Retention:** Monthly Active Users (MAU) growth of 10% month-over-month for the first six months.

## User Stories
1. **As a player, I want to control my character using keyboard and mouse, so I can navigate the open world smoothly.**
2. **As a player, I want the game to load quickly and maintain high performance, so I can enjoy a smooth gaming experience.**
3. **As a player, I want my character's position and inventory to be automatically saved, so I can resume the game from where I left off.**
4. **As a player, I want to see a loading screen with a progress bar, so I know the game is loading.**
5. **As a player, I want to see my inventory and interact with it, so I can manage my items.**
6. **As a player, I want to play with other players in real-time, so I can have a multiplayer experience.**

## Functional Requirements
1. **Character Control:**
   - Use `PointerLockControls` for mouse-controlled camera movement.
   - Implement keyboard input for character movement using `useKeyboard` hook.
   - Use `Kinematic Collider` for character physics to prevent clipping through objects.

2. **World Rendering:**
   - Implement Level of Detail (LOD) to optimize rendering of distant objects.
   - Use Instanced Mesh for repeated objects like trees to reduce draw calls.
   - Use `Suspense` for asset loading with a Tailwind CSS-styled loading bar.

3. **Inventory Management:**
   - Display inventory UI with item names, quantities, and images.
   - Fetch and update inventory data from Supabase on game start and during gameplay.

4. **Auto-Save and Load:**
   - Save player position, level, and inventory data to Supabase every 30 seconds.
   - Load player data from Supabase on game start to resume the game state.

5. **Real-Time Multiplayer:**
   - Sync player positions in real-time for multiplayer mode.
   - Implement player detection and interaction for collaborative gameplay.

6. **User Authentication:**
   - Implement Google and Email login using Supabase Auth.
   - Ensure secure and seamless user authentication and session management.

## Non-Functional Requirements
1. **Performance:**
   - Maintain a frame rate of 60 FPS on 90% of devices.
   - Ensure smooth and responsive character movement and camera controls.
   - Optimize asset loading and rendering to minimize loading times and CPU/GPU usage.

2. **Security:**
   - Use HTTPS for all data transmissions.
   - Implement secure user authentication and session management.
   - Protect user data with proper encryption and access controls.

3. **Usability:**
   - Provide intuitive controls and UI elements.
   - Ensure the game is accessible on a variety of devices, including desktops and mobile devices.
   - Offer a smooth and consistent user experience across different platforms.

## Open Questions
1. **What is the target audience's preferred device (desktop, mobile, tablet)?**
2. **What are the specific multiplayer features we want to include (e.g., chat, team play)?**
3. **How will we handle user data privacy and compliance with regulations (e.g., GDPR)?**
4. **What is the plan for scaling the backend and database to handle a large number of concurrent users?**




Tentu, mari kita pertajam PRD tersebut dengan fokus pada implementasi menggunakan *modern tech stack* yang Anda tentukan. Penggunaan **Next.js** dan **Supabase** adalah pilihan yang sangat tepat untuk menangani performa serta persistensi data pada game berbasis web.

Berikut adalah detail teknis dan arsitektur untuk proyek tersebut:

---

## **Technical PRD: 3D Open World Web Game**

### **1. Tech Stack (Spesifikasi Modern)**

* **Framework:** Next.js 14+ (App Router) untuk performa SSR dan optimasi rute.
* **3D Engine:** Three.js dengan **React Three Fiber (R3F)** (memungkinkan pengelolaan objek 3D sebagai komponen React).
* **Physics:** **@react-three/cannon** atau **Rapier** (untuk deteksi tabrakan yang ringan).
* **Styling & UI:** **Tailwind CSS** & **shadcn/ui** (untuk HUD, menu paus, dan layar loading).
* **Backend & Database:** **Supabase**
* *Auth:* Login pemain (Google/Email).
* *Database:* Menyimpan koordinat (x, y, z), level, dan inventory.
* *Realtime:* Sinkronisasi posisi jika ingin membuat fitur multiplayer.


* **State Management:** **Zustand** (sangat ringan dan cocok untuk sinkronisasi state antara UI React dan scene 3D).

---

### **2. Fitur Utama & Implementasi Teknis**

#### **A. Pergerakan Karakter & Kamera**

* **Kamera:** Menggunakan `PointerLockControls` agar pemain bisa mengontrol arah pandang menggunakan mouse layaknya game FPS/TPS.
* **Physics:** Karakter menggunakan objek *Kinematic Collider* agar tidak menembus dinding atau jatuh dari map.

#### **B. World Management (Optimasi)**

* **Level of Detail (LOD):** Objek yang jauh dari pemain akan dirender dengan kualitas rendah untuk menghemat GPU.
* **Instanced Mesh:** Jika ada ribuan pohon, kita gunakan *instancing* agar GPU hanya melakukan satu kali *draw call* untuk semua pohon tersebut.
* **Asset Loading:** Menggunakan `Suspense` dari React untuk menampilkan *loading bar* yang cantik (dibuat dengan Tailwind) saat aset `.glb` sedang diunduh.

#### **C. Sistem Persistensi (Supabase Integration)**

* **Auto-Save:** Mengirimkan koordinat posisi pemain ke tabel `player_stats` di Supabase secara berkala (misal setiap 30 detik atau saat pemain logout).
* **Inventory:** Mengambil data item dari tabel `inventory` saat game dimulai.

---

### **3. Struktur Proyek (Next.js)**

```text
/src
 ├── /app              # Next.js App Router
 ├── /components
 │    ├── /canvas       # Semua komponen 3D (Player, Map, Lights)
 │    └── /interface    # UI Game (HUD, Inventory, Menu) menggunakan Tailwind
 ├── /hooks            # Custom hooks untuk input keyboard (useKeyboard)
 ├── /store            # Zustand store (game state, score, health)
 └── /lib              # Konfigurasi Supabase client

```

---

### **4. Skema Database (Supabase)**

| Table | Columns | Deskripsi |
| --- | --- | --- |
| **profiles** | `id, username, avatar_url` | Data dasar pemain. |
| **game_state** | `user_id, last_x, last_y, last_z, world_id` | Posisi terakhir pemain di dunia. |
| **inventory** | `user_id, item_id, quantity` | Daftar item yang dimiliki. |

---

### **5. Langkah Pertama Pengembangan (MVP)**

1. **Initialize:** Setup Next.js dan instalasi `three`, `@types/three`, dan `@react-three/fiber`.
2. **Scene Dasar:** Buat lantai (*infinite grid*) dan satu kotak sebagai perwakilan karakter.
3. **Movement:** Gunakan `useFrame` dari R3F untuk memperbarui posisi karakter berdasarkan input keyboard.
4. **Integration:** Hubungkan dengan Supabase untuk fitur Login pertama.
