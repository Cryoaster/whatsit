# ClassMate — Student Planner (Pure HTML / CSS / JavaScript DSA Edition)

A standalone, zero-dependency Student Planner featuring **all 6 required custom Data Structures & Algorithms implemented from scratch in vanilla JavaScript** (`web/dsa.js`), automatic browser persistence (`localStorage`), animated onboarding, Dark/Light mode, and a live **Defense Mode Algorithm Inspector**.

## How to Run (Zero Terminal Needed!)

- **Option 1 (Fastest):** Double-click **`web/index.html`** in File Explorer to open it directly in Chrome / Edge!
- **Option 2 (VS Code):** Right-click **`web/index.html`** → **Open with Live Server**.

*(The equivalent pure-Java implementation is also preserved inside `src/` + `run.bat` if you ever need it.)*

## Deploying Online (no server needed)

The web app is 100% static (all logic runs in the browser, data is saved in `localStorage`), so any free static host works. The root `index.html` simply forwards visitors to `web/`.

- **GitHub Pages:** push this folder to a public repo → **Settings → Pages → Deploy from a branch → `main` / `(root)`** → live at `https://<username>.github.io/<repo>/`.
- **Netlify Drop:** drag this folder (or just `web/`) onto https://app.netlify.com/drop.

> Each visitor's planner data is stored in their own browser; it does not sync between devices.

## Installing as a Standalone App (works offline)

Whatsit is a Progressive Web App (`web/manifest.webmanifest` + `web/sw.js`).

- **Windows / Mac (Chrome or Edge):** open https://cryoaster.github.io/whatsit/web/ → click the **Install** icon at the right end of the address bar (or menu **⋮ → Cast, save and share → Install page as app**). It gets its own window, Start-menu / desktop icon, and opens offline.
- **Android (Chrome):** menu **⋮ → Add to Home screen / Install app**.
- **iPhone / iPad (Safari):** **Share → Add to Home Screen**.

After changing files, bump `CACHE_VERSION` in `web/sw.js` so installed copies pick up the update.

## Custom JavaScript Data Structures (`web/dsa.js`)

| # | Feature | Custom Class | Core Algorithm | Time Complexity |
|---|---|---|---|---|
| 1 | Deadline Triage ("Up Next") | `MinHeap` | Bubble-Up Insert & Trickle-Down Heapify | Peek `O(1)`, Insert/Extract `O(log n)` |
| 2 | Undo Action | `UndoStack` | Linked-node LIFO Push & Pop | `O(1)` |
| 3 | Schedule Conflict Checker | `ScheduleConflictChecker` | Sorted Daily Intervals + Binary Search | `O(log n)` |
| 4 | Assignment Lookup | `CustomHashTable` | Custom ASCII Polynomial Hash `mod 101` + Separate Chaining (no built-in `Map()`) | `O(1)` average |
| 5 | Curriculum Roadmap | `CurriculumGraph` | Directed Acyclic Graph + DFS Post-Order Stack Topological Sort | `O(V + E)` |
| 6 | "Someday" Backlog | `BacklogQueue` | Linked-node FIFO Enqueue & Dequeue | `O(1)` |

## 15–20 Minute Presentation Demo Script
1. **Onboarding & Persistence:** Sign in on *"Hey Classmate, let me know you first"*, add or skip your Class Schedule, enjoy the animated *"You're all set!"* screen, then hit **F5 Refresh** to prove your account stays signed in until you click **Log Out**.
2. **Open "Defense Mode"** (top-right button) to display live traces & the SVG Binary Min-Heap tree:
   - **Presenter 1 (Heap & Stack):** Show `ENG-Paper` (7d, weight 10 → `0.70`) floating above `ETH-Post` (1d, weight 1 → `1.00`), insert a new task to show **Bubble-Up**, delete/complete a task, and click **Undo** (LIFO Pop).
   - **Presenter 2 (Binary Search & Custom Hash):** Load Sample Classes, try booking **Monday 13:30–16:30** to trigger a **Binary Search** conflict warning against *Differential Equations (1:00 PM – 2:30 PM)*, then search `DSA-Project` in the top bar to show the **ASCII-to-Bucket** `O(1)` calculation.
   - **Presenter 3 (DAG Topo Sort & FIFO Queue):** Open **Curriculum Roadmap**, click **Re-run DFS Topological Sort** to inspect the post-order stack output, try linking a cycle (`MATH202 → MATH101`) to show DAG cycle protection, and pull a task from the **Someday Backlog** FIFO Queue.
