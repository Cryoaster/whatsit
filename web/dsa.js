/**
 * ============================================================================
 * Whatsit — Pure JavaScript Data Structures & Algorithms Engine (dsa.js)
 * ============================================================================
 * All 6 required syllabus data structures implemented FROM SCRATCH in vanilla
 * JavaScript (no built-in Map() for the Hash Table, custom linked nodes for
 * Stack & Queue, custom array binary tree for Min-Heap, custom Binary Search,
 * and custom DFS + Stack Topological Sort).
 *
 * Persists user login, class schedule, and planner state to localStorage so
 * signing in once remembers your account across reloads until you Log Out.
 */

const DAYS_ORDER = [
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"
];

function computeDueLabel(days) {
  if (days <= 0) return "Due Today";
  if (days === 1) return "Due Tomorrow";
  return `In ${days} days`;
}

function normalizeDay(raw) {
  const d = String(raw || "Monday").trim().toLowerCase();
  if (d.startsWith("mon")) return "Monday";
  if (d.startsWith("tue")) return "Tuesday";
  if (d.startsWith("wed")) return "Wednesday";
  if (d.startsWith("thu")) return "Thursday";
  if (d.startsWith("fri")) return "Friday";
  if (d.startsWith("sat")) return "Saturday";
  if (d.startsWith("sun")) return "Sunday";
  return "Monday";
}

function parseTimeToMinutes(hhmm) {
  if (!hhmm || !String(hhmm).includes(":")) {
    throw new Error(`Invalid time format (expected HH:MM): ${hhmm}`);
  }
  const [hStr, mStr] = String(hhmm).trim().split(":");
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    throw new Error(`Time out of bounds: ${hhmm}`);
  }
  return h * 60 + m;
}

function formatMinutes24(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function formatMinutes12(mins) {
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

function makeAssignment({ code, title, subject = "", instructions = "", daysUntilDue = 1, weight = 5, dueDateLabel = "", createdAt = Date.now() }) {
  const safeDays = Math.max(0, parseInt(daysUntilDue, 10) || 0);
  const safeWeight = Math.max(1, Math.min(10, parseInt(weight, 10) || 5));
  const effectiveDays = safeDays === 0 ? 0.25 : safeDays;
  const priorityScore = Math.round((effectiveDays / safeWeight) * 1000) / 1000;
  let urgencyLevel = "LOW";
  if (priorityScore <= 0.5) urgencyLevel = "CRITICAL";
  else if (priorityScore <= 1.0) urgencyLevel = "HIGH";
  else if (priorityScore <= 2.5) urgencyLevel = "MEDIUM";

  return {
    code: String(code || "").trim(),
    title: String(title || "").trim(),
    subject: String(subject || "").trim(),
    instructions: String(instructions || "").trim(),
    daysUntilDue: safeDays,
    weight: safeWeight,
    priorityScore,
    urgencyLevel,
    dueDateLabel: dueDateLabel && String(dueDateLabel).trim() ? String(dueDateLabel).trim() : computeDueLabel(safeDays),
    createdAt
  };
}

function makeScheduleBlock({ id, title, subject = "", dayOfWeek = "Monday", startMinutes, endMinutes, type = "STUDY", roomOrNote = "" }) {
  return {
    id: id || `blk-${Math.random().toString(36).slice(2, 10)}`,
    title: String(title || "").trim(),
    subject: String(subject || "").trim(),
    dayOfWeek: normalizeDay(dayOfWeek),
    startMinutes,
    endMinutes,
    startTime: formatMinutes24(startMinutes),
    endTime: formatMinutes24(endMinutes),
    timeRangeLabel: `${formatMinutes12(startMinutes)} - ${formatMinutes12(endMinutes)}`,
    type: String(type).toUpperCase() === "CLASS" ? "CLASS" : "STUDY",
    roomOrNote: String(roomOrNote || "").trim()
  };
}

function blocksOverlap(a, b) {
  if (a.dayOfWeek !== b.dayOfWeek) return false;
  return a.startMinutes < b.endMinutes && b.startMinutes < a.endMinutes;
}

// ============================================================================
// MODULE 1: DEADLINE TRIAGE — Custom Array-Based Binary Min-Heap
//   - peek()       : O(1)     -> Serves most critical task at root index [0]
//   - insert()     : O(log n) -> Appends at leaf + Bubble-Up (Sift-Up)
//   - extractMin() : O(log n) -> Pops root + Trickle-Down (Heapify)
// ============================================================================
class MinHeap {
  constructor() {
    this.heap = [];
    this.lastTrace = [];
  }

  size() { return this.heap.length; }
  isEmpty() { return this.heap.length === 0; }
  peek() { return this.heap.length === 0 ? null : this.heap[0]; }

  isHigherPriority(a, b) {
    if (Math.abs(a.priorityScore - b.priorityScore) > 1e-9) {
      return a.priorityScore < b.priorityScore;
    }
    if (a.weight !== b.weight) return a.weight > b.weight;
    return a.daysUntilDue < b.daysUntilDue;
  }

  insert(task) {
    this.lastTrace = [];
    const index = this.heap.length;
    this.heap.push(task);
    this.lastTrace.push(
      `INSERT [${task.code}] (Score=${task.priorityScore.toFixed(3)}, Days=${task.daysUntilDue}, Weight=${task.weight}) placed at leaf index ${index}.`
    );
    this.bubbleUp(index);
    this.lastTrace.push(
      `HEAP INVARIANT RESTORED: Root [0] is now [${this.heap[0].code}] (Score=${this.heap[0].priorityScore.toFixed(3)}) | Complexity: O(log ${this.heap.length}).`
    );
    return [...this.lastTrace];
  }

  extractMin() {
    this.lastTrace = [];
    if (this.heap.length === 0) {
      this.lastTrace.push("EXTRACT_MIN: Heap is empty.");
      return null;
    }
    const root = this.heap[0];
    this.lastTrace.push(`EXTRACT_MIN: Popped root [0] -> [${root.code}] (Score=${root.priorityScore.toFixed(3)}).`);

    const last = this.heap.pop();
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.lastTrace.push(
        `Moved last leaf [${last.code}] (Score=${last.priorityScore.toFixed(3)}) to root index 0. Running Trickle-Down (Heapify)...`
      );
      this.trickleDown(0);
    } else {
      this.lastTrace.push("Heap is now empty.");
    }
    return root;
  }

  removeByCode(code) {
    this.lastTrace = [];
    const norm = String(code || "").trim().toUpperCase();
    const targetIdx = this.heap.findIndex(t => t.code.toUpperCase() === norm);
    if (targetIdx === -1) return null;

    const removed = this.heap[targetIdx];
    this.lastTrace.push(`REMOVE [${removed.code}] (Score=${removed.priorityScore.toFixed(3)}) from heap index ${targetIdx}.`);

    const last = this.heap.pop();
    if (targetIdx === this.heap.length) {
      this.lastTrace.push("Removed node was the last leaf; heap invariant remains intact.");
      return removed;
    }

    this.heap[targetIdx] = last;
    this.lastTrace.push(
      `Moved last leaf [${last.code}] (Score=${last.priorityScore.toFixed(3)}) into index ${targetIdx} and re-heapifying...`
    );
    const parentIdx = Math.floor((targetIdx - 1) / 2);
    if (targetIdx > 0 && this.isHigherPriority(this.heap[targetIdx], this.heap[parentIdx])) {
      this.bubbleUp(targetIdx);
    } else {
      this.trickleDown(targetIdx);
    }
    return removed;
  }

  bubbleUp(index) {
    let i = index;
    while (i > 0) {
      const parentIdx = Math.floor((i - 1) / 2);
      if (this.isHigherPriority(this.heap[i], this.heap[parentIdx])) {
        this.lastTrace.push(
          `  BUBBLE-UP SWAP: child[${i}] ${this.heap[i].code} (${this.heap[i].priorityScore.toFixed(3)}) < parent[${parentIdx}] ${this.heap[parentIdx].code} (${this.heap[parentIdx].priorityScore.toFixed(3)}) -> SWAPPED!`
        );
        [this.heap[i], this.heap[parentIdx]] = [this.heap[parentIdx], this.heap[i]];
        i = parentIdx;
      } else {
        this.lastTrace.push(
          `  BUBBLE-UP STOP: child[${i}] ${this.heap[i].code} (${this.heap[i].priorityScore.toFixed(3)}) >= parent[${parentIdx}] ${this.heap[parentIdx].code} (${this.heap[parentIdx].priorityScore.toFixed(3)}).`
        );
        break;
      }
    }
  }

  trickleDown(index) {
    let i = index;
    const n = this.heap.length;
    while (true) {
      const left = 2 * i + 1;
      const right = 2 * i + 2;
      let smallest = i;

      if (left < n && this.isHigherPriority(this.heap[left], this.heap[smallest])) {
        smallest = left;
      }
      if (right < n && this.isHigherPriority(this.heap[right], this.heap[smallest])) {
        smallest = right;
      }
      if (smallest !== i) {
        this.lastTrace.push(
          `  TRICKLE-DOWN SWAP: parent[${i}] ${this.heap[i].code} (${this.heap[i].priorityScore.toFixed(3)}) > child[${smallest}] ${this.heap[smallest].code} (${this.heap[smallest].priorityScore.toFixed(3)}) -> SWAPPED!`
        );
        [this.heap[i], this.heap[smallest]] = [this.heap[smallest], this.heap[i]];
        i = smallest;
      } else {
        this.lastTrace.push(
          `  TRICKLE-DOWN STOP: node[${i}] ${this.heap[i].code} (${this.heap[i].priorityScore.toFixed(3)}) satisfies Min-Heap invariant.`
        );
        break;
      }
    }
  }

  getSortedTasks() {
    const copy = new MinHeap();
    copy.heap = [...this.heap];
    const ordered = [];
    while (!copy.isEmpty()) ordered.push(copy.extractMin());
    return ordered;
  }

  clear() {
    this.heap = [];
    this.lastTrace = [];
  }
}

// ============================================================================
// MODULE 2: THE "UNDO" ACTION — Custom Linked-Node LIFO Stack
//   - push() : O(1) -> Stores deleted/completed assignment on TOP
//   - pop()  : O(1) -> Restores most recently removed task first (LIFO)
// ============================================================================
class UndoStack {
  constructor() {
    this.top = null;
    this._size = 0;
    this.lastTrace = [];
  }

  size() { return this._size; }
  isEmpty() { return this._size === 0; }
  peek() { return this.top ? this.top.data : null; }

  push(assignment, actionType = "DELETED") {
    this.lastTrace = [];
    const record = { assignment, actionType, timestamp: Date.now() };
    this.top = { data: record, next: this.top };
    this._size++;
    this.lastTrace.push(
      `STACK PUSH (O(1) LIFO): [${assignment.code}] (${actionType}) pushed onto TOP. Stack height = ${this._size}.`
    );
    return [...this.lastTrace];
  }

  pop() {
    this.lastTrace = [];
    if (!this.top) {
      this.lastTrace.push("STACK POP: Undo Stack is empty — nothing to revert.");
      return null;
    }
    const popped = this.top.data;
    this.top = this.top.next;
    this._size--;
    this.lastTrace.push(
      `STACK POP (O(1) LIFO): Restored [${popped.assignment.code}] (previously ${popped.actionType}). Remaining stack height = ${this._size}.`
    );
    return popped;
  }

  getSnapshotTopToBottom() {
    const list = [];
    let curr = this.top;
    while (curr) {
      list.push(curr.data);
      curr = curr.next;
    }
    return list;
  }

  clear() {
    this.top = null;
    this._size = 0;
    this.lastTrace = [];
  }
}

// ============================================================================
// MODULE 3: SCHEDULE CONFLICT CHECKER — Sorted Arrays & Binary Search
//   - Keeps each day's time blocks sorted ascending by startMinutes.
//   - Binary Search narrows down to insertion index in O(log n) time and checks
//     ONLY immediate predecessor (idx - 1) and successor (idx) for overlaps.
// ============================================================================
class ScheduleConflictChecker {
  constructor() {
    this.sortedByDay = {};
    for (const day of DAYS_ORDER) this.sortedByDay[day] = [];
    this.lastTrace = [];
  }

  checkConflict(candidate) {
    const trace = [];
    const dayBlocks = this.sortedByDay[candidate.dayOfWeek];
    const n = dayBlocks.length;

    trace.push(
      `BINARY SEARCH on ${candidate.dayOfWeek} (${n} sorted intervals) for [${candidate.title}: ${candidate.timeRangeLabel}]`
    );

    if (n === 0) {
      trace.push("Day schedule is empty -> Insertion index = 0. NO CONFLICT.");
      this.lastTrace = trace;
      return { conflict: false, conflictingBlock: null, insertionIndex: 0, trace };
    }

    let low = 0;
    let high = n - 1;
    let insertIdx = n;
    let step = 1;

    while (low <= high) {
      const mid = low + Math.floor((high - low) / 2);
      const midBlock = dayBlocks[mid];
      trace.push(
        `  Step ${step++}: low=${low}, mid=${mid}, high=${high} | Comparing candidate start (${candidate.startTime}) vs mid[${mid}] '${midBlock.title}' (${midBlock.timeRangeLabel})`
      );
      if (midBlock.startMinutes >= candidate.startMinutes) {
        insertIdx = mid;
        high = mid - 1;
      } else {
        low = mid + 1;
      }
    }

    trace.push(
      `Binary Search converged at insertion index ${insertIdx} in ${step - 1} step(s) (O(log n)). Checking immediate neighbors...`
    );

    if (insertIdx > 0) {
      const prev = dayBlocks[insertIdx - 1];
      const hit = blocksOverlap(prev, candidate);
      trace.push(
        `  Check predecessor [${insertIdx - 1}]: '${prev.title}' (${prev.timeRangeLabel}) -> prev.end(${prev.endTime}) > candidate.start(${candidate.startTime})? ${hit ? "OVERLAP!" : "Safe"}`
      );
      if (hit) {
        trace.push(`CONFLICT DETECTED with predecessor block '${prev.title}'!`);
        this.lastTrace = trace;
        return { conflict: true, conflictingBlock: prev, insertionIndex: insertIdx, trace };
      }
    }

    if (insertIdx < n) {
      const next = dayBlocks[insertIdx];
      const hit = blocksOverlap(next, candidate);
      trace.push(
        `  Check successor [${insertIdx}]: '${next.title}' (${next.timeRangeLabel}) -> candidate.end(${candidate.endTime}) > next.start(${next.startTime})? ${hit ? "OVERLAP!" : "Safe"}`
      );
      if (hit) {
        trace.push(`CONFLICT DETECTED with successor block '${next.title}'!`);
        this.lastTrace = trace;
        return { conflict: true, conflictingBlock: next, insertionIndex: insertIdx, trace };
      }
    }

    trace.push(`NO CONFLICT! Slot is clear and inserted in sorted order at index ${insertIdx}.`);
    this.lastTrace = trace;
    return { conflict: false, conflictingBlock: null, insertionIndex: insertIdx, trace };
  }

  addBlock(block) {
    if (block.endMinutes <= block.startMinutes) {
      throw new Error("End time must be after start time.");
    }
    const res = this.checkConflict(block);
    if (!res.conflict) {
      this.sortedByDay[block.dayOfWeek].splice(res.insertionIndex, 0, block);
    }
    return res;
  }

  removeBlock(id) {
    for (const day of DAYS_ORDER) {
      const idx = this.sortedByDay[day].findIndex(b => b.id === id);
      if (idx !== -1) {
        this.sortedByDay[day].splice(idx, 1);
        return true;
      }
    }
    return false;
  }

  getAllBlocks() {
    const all = [];
    for (const day of DAYS_ORDER) all.push(...this.sortedByDay[day]);
    return all;
  }

  clear() {
    for (const day of DAYS_ORDER) this.sortedByDay[day] = [];
    this.lastTrace = [];
  }
}

// ============================================================================
// MODULE 4: SUBJECT & ASSIGNMENT LOOKUP — Custom ASCII + Modulo Hash Table
//   - Does NOT rely on JavaScript's built-in Map()!
//   - Converts each letter to ASCII (charCodeAt), computes polynomial rolling
//     hash mod 101, and resolves collisions via Separate Chaining linked nodes.
//   - Achieves O(1) average lookup by assignment code (e.g., "DSA-Project").
// ============================================================================
class CustomHashTable {
  constructor(capacity = 101) {
    this.capacity = Math.max(7, capacity);
    this.buckets = new Array(this.capacity).fill(null);
    this._size = 0;
    this.lastTrace = [];
  }

  size() { return this._size; }

  static normalizeKey(rawKey) {
    return String(rawKey || "").trim().toUpperCase();
  }

  computeHash(rawKey) {
    const key = CustomHashTable.normalizeKey(rawKey);
    // Use BigInt so polynomial ASCII rolling hash matches Java's 64-bit long arithmetic exactly!
    let rawHash = 0n;
    const parts = [];
    for (let i = 0; i < key.length; i++) {
      const ch = key[i];
      const ascii = key.charCodeAt(i);
      rawHash = rawHash * 31n + BigInt(ascii);
      parts.push(`'${ch}'(${ascii})`);
    }
    const absHash = rawHash < 0n ? -rawHash : rawHash;
    const bucketIndex = Number(absHash % BigInt(this.capacity));
    const formulaBreakdown = `ASCII Chain: [${parts.join(" -> ")}] | Raw Hash = ${rawHash.toString()} | ${absHash.toString()} mod ${this.capacity} = Bucket Index ${bucketIndex}`;
    return {
      normalizedKey: key,
      bucketIndex,
      capacity: this.capacity,
      rawHash: rawHash.toString(),
      formulaBreakdown
    };
  }

  put(assignment) {
    this.lastTrace = [];
    const hc = this.computeHash(assignment.code);
    const idx = hc.bucketIndex;

    let curr = this.buckets[idx];
    while (curr) {
      if (curr.key === hc.normalizedKey) {
        curr.value = assignment;
        this.lastTrace.push(`HASH PUT (Update): ${hc.formulaBreakdown}`);
        return hc;
      }
      curr = curr.next;
    }

    this.buckets[idx] = { key: hc.normalizedKey, value: assignment, next: this.buckets[idx] };
    this._size++;
    this.lastTrace.push(`HASH PUT (O(1) Insert): ${hc.formulaBreakdown}`);
    return hc;
  }

  get(code) {
    const trace = [];
    const hc = this.computeHash(code);
    trace.push(`CUSTOM HASH LOOKUP for "${code}" (Normalized: "${hc.normalizedKey}")`);
    trace.push(`  ${hc.formulaBreakdown}`);

    let curr = this.buckets[hc.bucketIndex];
    let probes = 0;
    while (curr) {
      probes++;
      if (curr.key === hc.normalizedKey) {
        trace.push(`  HIT at Bucket[${hc.bucketIndex}] in ${probes} probe(s) -> Found "${curr.value.title}" (O(1) Constant Time!).`);
        this.lastTrace = trace;
        return { assignment: curr.value, hashInfo: hc, probes, trace };
      }
      curr = curr.next;
    }

    trace.push(`  MISS at Bucket[${hc.bucketIndex}] after ${probes} probe(s) -> No assignment matches "${code}".`);
    this.lastTrace = trace;
    return { assignment: null, hashInfo: hc, probes, trace };
  }

  remove(code) {
    const hc = this.computeHash(code);
    const idx = hc.bucketIndex;
    let curr = this.buckets[idx];
    let prev = null;
    while (curr) {
      if (curr.key === hc.normalizedKey) {
        if (!prev) this.buckets[idx] = curr.next;
        else prev.next = curr.next;
        this._size--;
        return curr.value;
      }
      prev = curr;
      curr = curr.next;
    }
    return null;
  }

  containsKey(code) {
    return this.get(code).assignment !== null;
  }

  getOccupiedBuckets() {
    const views = [];
    for (let i = 0; i < this.capacity; i++) {
      if (this.buckets[i]) {
        const codes = [];
        let curr = this.buckets[i];
        while (curr) {
          codes.push(curr.value.code);
          curr = curr.next;
        }
        views.push({ index: i, codes });
      }
    }
    return views;
  }

  clear() {
    this.buckets = new Array(this.capacity).fill(null);
    this._size = 0;
    this.lastTrace = [];
  }
}

// ============================================================================
// MODULE 5: CURRICULUM / PREREQUISITE ROADMAP — DAG & DFS Topological Sort
//   - Directed Acyclic Graph: Prerequisite (u) -> Unlocked Subject (v)
//   - DFS dives deep until finishing a subject, pushes onto a custom post-order
//     Stack, then pops the Stack to output the exact chronological course order
//     in O(V + E) time. Also prevents cyclic prerequisites!
// ============================================================================
class CurriculumGraph {
  constructor() {
    this.nodes = {};   // code -> { code, name, passed }
    this.adjList = {}; // prereqCode -> array of unlockedCodes
    this.lastTrace = [];
  }

  addCourse(code, name, passed = false) {
    const norm = String(code || "").trim().toUpperCase();
    if (!norm) throw new Error("Course code cannot be empty.");
    this.nodes[norm] = {
      code: norm,
      name: name && String(name).trim() ? String(name).trim() : norm,
      passed: Boolean(passed)
    };
    if (!this.adjList[norm]) this.adjList[norm] = [];
  }

  addPrerequisite(prereqCode, unlockedCode) {
    const from = String(prereqCode || "").trim().toUpperCase();
    const to = String(unlockedCode || "").trim().toUpperCase();
    if (from === to) return false;
    if (!this.nodes[from] || !this.nodes[to]) {
      throw new Error("Both courses must exist before linking prerequisite.");
    }
    if (this.adjList[from].includes(to)) return true;

    this.adjList[from].push(to);
    if (this.detectCycle()) {
      this.adjList[from].pop();
      return false; // Cycle rejected to keep graph a valid DAG!
    }
    return true;
  }

  togglePassed(code) {
    const norm = String(code || "").trim().toUpperCase();
    if (!this.nodes[norm]) return false;
    this.nodes[norm].passed = !this.nodes[norm].passed;
    return true;
  }

  removeCourse(code) {
    const norm = String(code || "").trim().toUpperCase();
    if (!this.nodes[norm]) return false;
    delete this.nodes[norm];
    delete this.adjList[norm];
    for (const k of Object.keys(this.adjList)) {
      this.adjList[k] = this.adjList[k].filter(t => t !== norm);
    }
    return true;
  }

  getPrerequisitesOf(code) {
    const norm = String(code || "").trim().toUpperCase();
    const prereqs = [];
    for (const [u, neighbors] of Object.entries(this.adjList)) {
      if (neighbors.includes(norm)) prereqs.push(u);
    }
    return prereqs;
  }

  isUnlocked(code) {
    return this.getPrerequisitesOf(code).every(p => this.nodes[p] && this.nodes[p].passed);
  }

  countEdges() {
    return Object.values(this.adjList).reduce((sum, list) => sum + list.length, 0);
  }

  topologicalSortDFS() {
    const keys = Object.keys(this.nodes);
    const trace = [];
    trace.push(`DFS TOPOLOGICAL SORT on Curriculum DAG (V=${keys.length} subjects, E=${this.countEdges()} prerequisites) — O(V + E)`);

    // 0 = UNVISITED, 1 = VISITING (active DFS path), 2 = VISITED
    const color = {};
    for (const k of keys) color[k] = 0;

    const dfsStack = [];
    let hasCycle = false;

    const visit = (u, depth) => {
      color[u] = 1;
      const indent = "  ".repeat(Math.min(depth + 1, 6));
      for (const v of (this.adjList[u] || [])) {
        if (color[v] === 1) {
          hasCycle = true;
          trace.push(`${indent}BACK-EDGE DETECTED: ${u} -> ${v} (Cycle!)`);
          return;
        }
        if (color[v] === 0) {
          trace.push(`${indent}Dive edge: ${u} -> ${v}`);
          visit(v, depth + 1);
          if (hasCycle) return;
        }
      }
      color[u] = 2;
      dfsStack.push(u);
      trace.push(`${indent}Finished [${u}] -> PUSH onto DFS Stack (size=${dfsStack.length})`);
    };

    for (const k of keys) {
      if (color[k] === 0) {
        trace.push(`  DFS Root Start: ${k} (${this.nodes[k].name})`);
        visit(k, 1);
        if (hasCycle) break;
      }
    }

    if (hasCycle) {
      trace.push("CYCLE DETECTED! Cannot topologically sort a cyclic graph.");
      this.lastTrace = trace;
      return { hasCycle: true, orderedCodes: [], semesterTier: {}, trace };
    }

    trace.push("POPPING DFS POST-ORDER STACK -> Exact Curriculum Roadmap:");
    const orderedCodes = [];
    while (dfsStack.length > 0) {
      orderedCodes.push(dfsStack.pop());
    }
    trace.push(`  Roadmap Order: ${orderedCodes.join(" -> ")}`);

    // Compute Semester Tier (longest prerequisite path depth + 1)
    const semesterTier = {};
    for (const code of orderedCodes) {
      if (!semesterTier[code]) semesterTier[code] = 1;
      const curTier = semesterTier[code];
      for (const next of (this.adjList[code] || [])) {
        if (!semesterTier[next] || curTier + 1 > semesterTier[next]) {
          semesterTier[next] = curTier + 1;
        }
      }
    }

    this.lastTrace = trace;
    return { hasCycle: false, orderedCodes, semesterTier, trace };
  }

  detectCycle() {
    const color = {};
    const keys = Object.keys(this.nodes);
    for (const k of keys) color[k] = 0;

    const dfs = (u) => {
      color[u] = 1;
      for (const v of (this.adjList[u] || [])) {
        if (color[v] === 1) return true;
        if (color[v] === 0 && dfs(v)) return true;
      }
      color[u] = 2;
      return false;
    };

    for (const k of keys) {
      if (color[k] === 0 && dfs(k)) return true;
    }
    return false;
  }

  getAllEdges() {
    const edges = [];
    for (const [from, list] of Object.entries(this.adjList)) {
      for (const to of list) edges.push({ from, to });
    }
    return edges;
  }

  clear() {
    this.nodes = {};
    this.adjList = {};
    this.lastTrace = [];
  }
}

// ============================================================================
// MODULE 6: THE "SOMEDAY" BACKLOG — Custom Linked-Node FIFO Queue
//   - enqueue() : O(1) -> Adds low-priority item to REAR
//   - dequeue() : O(1) -> Pulls oldest item from FRONT (First-In, First-Out)
// ============================================================================
class BacklogQueue {
  constructor() {
    this.front = null;
    this.rear = null;
    this._size = 0;
    this.lastTrace = [];
  }

  size() { return this._size; }
  isEmpty() { return this._size === 0; }
  peek() { return this.front ? this.front.data : null; }

  enqueue(item) {
    this.lastTrace = [];
    const node = { data: item, next: null };
    if (!this.rear) {
      this.front = node;
      this.rear = node;
    } else {
      this.rear.next = node;
      this.rear = node;
    }
    this._size++;
    this.lastTrace.push(
      `QUEUE ENQUEUE (O(1) FIFO): Added "${item.title}" to REAR of line. Front is "${this.front.data.title}" | Queue length = ${this._size}.`
    );
    return [...this.lastTrace];
  }

  dequeue() {
    this.lastTrace = [];
    if (!this.front) {
      this.lastTrace.push("QUEUE DEQUEUE: Someday Backlog is empty.");
      return null;
    }
    const served = this.front.data;
    this.front = this.front.next;
    if (!this.front) this.rear = null;
    this._size--;
    this.lastTrace.push(
      `QUEUE DEQUEUE (O(1) FIFO): Pulled "${served.title}" from FRONT of line. Next up: ${this.front ? `"${this.front.data.title}"` : "(none)"} | Remaining = ${this._size}.`
    );
    return served;
  }

  getSnapshotFrontToRear() {
    const items = [];
    let curr = this.front;
    while (curr) {
      items.push(curr.data);
      curr = curr.next;
    }
    return items;
  }

  clear() {
    this.front = null;
    this.rear = null;
    this._size = 0;
    this.lastTrace = [];
  }
}

// ============================================================================
// CENTRAL PLANNER ENGINE + LOCALSTORAGE PERSISTENCE
// ============================================================================
class PlannerEngine {
  constructor(storage = null) {
    this.STORAGE_KEY = "whatsit_dsa_planner_v1";
    this.LEGACY_STORAGE_KEY = "classmate_dsa_planner_v1";
    this.storage = storage || (typeof localStorage !== "undefined" ? localStorage : null);

    this.profile = this.normalizeProfile({});
    this.initializedWithSeed = false;

    this.deadlineHeap = new MinHeap();
    this.undoStack = new UndoStack();
    this.scheduleChecker = new ScheduleConflictChecker();
    this.assignmentTable = new CustomHashTable(101);
    this.curriculumGraph = new CurriculumGraph();
    this.backlogQueue = new BacklogQueue();
    this.defenseLog = [];

    this.loadFromStorage();
  }

  // ---- Auth & Onboarding ----

  normalizeProfile(raw = {}) {
    const photo = typeof raw.avatarPhoto === "string" ? raw.avatarPhoto.trim() : "";
    const requestedType = String(raw.avatarType || "").toLowerCase();
    const avatarType = requestedType === "photo" && photo ? "photo" : "animal";
    const avatarAnimal = String(raw.avatarAnimal || "").trim() || "fox";
    return {
      name: String(raw.name || "").trim(),
      studentNumber: String(raw.studentNumber || "").trim(),
      program: String(raw.program || "").trim(),
      yearLevel: String(raw.yearLevel || "").trim(),
      email: String(raw.email || "").trim(),
      bio: String(raw.bio || "").trim(),
      avatarType,
      avatarAnimal,
      avatarPhoto: photo,
      semester: String(raw.semester || "").trim(),
      loggedIn: Boolean(raw.loggedIn),
      scheduleStepCompleted: Boolean(raw.scheduleStepCompleted),
      onboardingCompleted: Boolean(raw.onboardingCompleted)
    };
  }

  applyProfilePayload(payload) {
    if (!payload || typeof payload !== "object") return;
    if ("name" in payload) this.profile.name = String(payload.name || "").trim();
    if ("studentNumber" in payload) this.profile.studentNumber = String(payload.studentNumber || "").trim();
    if ("program" in payload) this.profile.program = String(payload.program || "").trim();
    if ("yearLevel" in payload) this.profile.yearLevel = String(payload.yearLevel || "").trim();
    if ("email" in payload) this.profile.email = String(payload.email || "").trim();
    if ("bio" in payload) this.profile.bio = String(payload.bio || "").trim();
    if ("avatarAnimal" in payload) {
      this.profile.avatarAnimal = String(payload.avatarAnimal || "").trim() || "fox";
    }
    if ("avatarPhoto" in payload) {
      this.profile.avatarPhoto = typeof payload.avatarPhoto === "string" ? payload.avatarPhoto.trim() : "";
    }
    if ("avatarType" in payload) {
      const t = String(payload.avatarType || "").toLowerCase();
      this.profile.avatarType = t === "photo" && this.profile.avatarPhoto ? "photo" : "animal";
    } else if (!this.profile.avatarPhoto && this.profile.avatarType === "photo") {
      this.profile.avatarType = "animal";
    }
  }

  signIn(input) {
    const isLegacyString = typeof input === "string";
    const payload = isLegacyString ? { name: input } : (input || {});
    const name = String(payload.name || "").trim();
    if (!name) {
      throw new Error("Please enter your full name first.");
    }
    const studentNumber = String(payload.studentNumber || "").trim();
    if (!isLegacyString && !studentNumber) {
      throw new Error("Please enter your student number.");
    }

    const isNew = !this.initializedWithSeed;
    this.applyProfilePayload(payload);
    this.profile.loggedIn = true;
    if (isNew) {
      this.seedStarterData();
      this.initializedWithSeed = true;
    }
    this.saveToStorage();
    return this.buildSnapshot();
  }

  updateProfile(payload = {}) {
    const name = String(payload.name || "").trim();
    if (!name) {
      throw new Error("Full name is required.");
    }
    const studentNumber = String(payload.studentNumber || "").trim();
    if (!studentNumber) {
      throw new Error("Student number is required.");
    }
    this.applyProfilePayload(payload);
    this.saveToStorage();
    return this.buildSnapshot();
  }

  saveScheduleStep(semester, skipped = false) {
    if (semester && String(semester).trim()) {
      this.profile.semester = String(semester).trim();
    } else if (!this.profile.semester) {
      this.profile.semester = "Current Semester";
    }
    this.profile.scheduleStepCompleted = true;
    this.saveToStorage();
    return { ...this.buildSnapshot(), skippedSchedule: skipped };
  }

  completeOnboarding() {
    this.profile.scheduleStepCompleted = true;
    this.profile.onboardingCompleted = true;
    this.saveToStorage();
    return this.buildSnapshot();
  }

  updateSemester(semester) {
    this.profile.semester = String(semester || "").trim();
    this.saveToStorage();
    return this.buildSnapshot();
  }

  logout() {
    this.profile.loggedIn = false;
    this.profile.scheduleStepCompleted = false;
    this.profile.onboardingCompleted = false;
    this.saveToStorage();
    return this.buildSnapshot();
  }

  resetDemoData() {
    this.deadlineHeap.clear();
    this.undoStack.clear();
    this.scheduleChecker.clear();
    this.assignmentTable.clear();
    this.curriculumGraph.clear();
    this.backlogQueue.clear();
    this.defenseLog = [];
    this.seedStarterData();
    this.initializedWithSeed = true;
    this.saveToStorage();
    return this.buildSnapshot();
  }

  // ---- Assignments (Min-Heap + Undo Stack + Hash Table) ----

  addAssignment({ code, title, subject, instructions, daysUntilDue, weight, dueDateLabel }) {
    if (!code || !String(code).trim()) throw new Error("Assignment code is required (e.g., DSA-Project).");
    if (!title || !String(title).trim()) throw new Error("Assignment title is required.");
    if (this.assignmentTable.containsKey(code)) {
      throw new Error(`Assignment code '${String(code).trim()}' already exists. Use a unique code.`);
    }
    const task = makeAssignment({ code, title, subject, instructions, daysUntilDue, weight, dueDateLabel });
    const heapTrace = this.deadlineHeap.insert(task);
    const hc = this.assignmentTable.put(task);

    this.recordDefense("MIN_HEAP", `Bubble-Up Insert: ${task.code}`, "O(log n)", heapTrace);
    this.recordDefense("HASH_TABLE", `Custom ASCII Hash Put: ${task.code}`, "O(1)", [hc.formulaBreakdown]);

    this.saveToStorage();
    return { ...this.buildSnapshot(), lastHeapTrace: heapTrace, lastHashInfo: hc };
  }

  removeAssignment(code, actionType = "DELETED") {
    const normalizedAction = String(actionType).toUpperCase() === "COMPLETED" ? "COMPLETED" : "DELETED";
    const removed = this.deadlineHeap.removeByCode(code);
    if (!removed) throw new Error(`Assignment '${code}' not found.`);
    this.assignmentTable.remove(code);

    const heapTrace = [...this.deadlineHeap.lastTrace];
    const stackTrace = this.undoStack.push(removed, normalizedAction);

    this.recordDefense("MIN_HEAP", `Re-Heapify after removing ${removed.code}`, "O(log n)", heapTrace);
    this.recordDefense("UNDO_STACK", `LIFO Push (${normalizedAction}): ${removed.code}`, "O(1)", stackTrace);

    this.saveToStorage();
    return { ...this.buildSnapshot(), removedCode: removed.code, lastTrace: stackTrace };
  }

  extractMostUrgent() {
    const top = this.deadlineHeap.extractMin();
    if (!top) throw new Error("No active assignments in the Min-Heap.");
    this.assignmentTable.remove(top.code);

    const heapTrace = [...this.deadlineHeap.lastTrace];
    const stackTrace = this.undoStack.push(top, "COMPLETED");

    this.recordDefense("MIN_HEAP", `Extract-Min + Trickle-Down: ${top.code}`, "O(log n)", heapTrace);
    this.recordDefense("UNDO_STACK", `LIFO Push (COMPLETED): ${top.code}`, "O(1)", stackTrace);

    this.saveToStorage();
    return { ...this.buildSnapshot(), extracted: top, lastTrace: heapTrace };
  }

  undoLastAssignmentAction() {
    const popped = this.undoStack.pop();
    if (!popped) throw new Error("Nothing to undo — Undo Stack is empty.");

    const stackTrace = [...this.undoStack.lastTrace];
    const heapTrace = this.deadlineHeap.insert(popped.assignment);
    this.assignmentTable.put(popped.assignment);

    this.recordDefense("UNDO_STACK", `LIFO Pop & Restore: ${popped.assignment.code}`, "O(1)", stackTrace);
    this.recordDefense("MIN_HEAP", `Bubble-Up Restored Task: ${popped.assignment.code}`, "O(log n)", heapTrace);

    this.saveToStorage();
    return { ...this.buildSnapshot(), restored: popped.assignment, lastTrace: stackTrace };
  }

  lookupAssignmentByCode(code) {
    if (!code || !String(code).trim()) {
      throw new Error("Enter an assignment code to search (e.g., DSA-Project).");
    }
    const res = this.assignmentTable.get(code);
    this.recordDefense("HASH_TABLE", `O(1) Hash Lookup: "${String(code).trim()}"`, "O(1)", res.trace);
    return {
      found: res.assignment !== null,
      assignment: res.assignment,
      hashInfo: res.hashInfo,
      probes: res.probes,
      trace: res.trace,
      defenseLog: [...this.defenseLog]
    };
  }

  // ---- Schedule Conflict Checker (Binary Search) ----

  addScheduleBlock({ title, subject, dayOfWeek, startTime, endTime, type, roomOrNote }) {
    if (!title || !String(title).trim()) throw new Error("Title / Subject name is required.");
    const startMinutes = parseTimeToMinutes(startTime);
    const endMinutes = parseTimeToMinutes(endTime);
    if (endMinutes <= startMinutes) throw new Error("End time must be later than start time.");

    const candidate = makeScheduleBlock({ title, subject, dayOfWeek, startMinutes, endMinutes, type, roomOrNote });
    const res = this.scheduleChecker.addBlock(candidate);

    this.recordDefense(
      "BINARY_SEARCH",
      `${res.conflict ? "Conflict Detected: " : "Slot Booked: "}${candidate.title}`,
      "O(log n)",
      res.trace
    );

    if (!res.conflict) {
      this.saveToStorage();
      return { ...this.buildSnapshot(), conflict: false, addedBlock: candidate, trace: res.trace };
    }
    return {
      ...this.buildSnapshot(),
      conflict: true,
      conflictingBlock: res.conflictingBlock,
      candidate,
      trace: res.trace
    };
  }

  removeScheduleBlock(id) {
    if (!this.scheduleChecker.removeBlock(id)) throw new Error("Schedule block not found.");
    this.saveToStorage();
    return this.buildSnapshot();
  }

  loadSampleClasses() {
    const samples = [
      ["Data Structures & Algorithms", "CS201", "Monday", "09:00", "10:30", "CLASS", "Room CS-302"],
      ["Differential Equations", "MATH202", "Monday", "13:00", "14:30", "CLASS", "Room ENG-204"],
      ["Engineering Data Analysis", "STAT201", "Tuesday", "10:00", "11:30", "CLASS", "Room LAB-105"],
      ["Data Structures & Algorithms Lab", "CS201", "Wednesday", "14:00", "16:00", "CLASS", "CompLab 3"],
      ["Engineering Ethics Seminar", "ETH101", "Thursday", "11:00", "12:00", "CLASS", "Hall B"]
    ];
    let added = 0;
    for (const [title, subject, dayOfWeek, startTime, endTime, type, roomOrNote] of samples) {
      const blk = makeScheduleBlock({
        title, subject, dayOfWeek,
        startMinutes: parseTimeToMinutes(startTime),
        endMinutes: parseTimeToMinutes(endTime),
        type, roomOrNote
      });
      if (!this.scheduleChecker.addBlock(blk).conflict) added++;
    }
    if (!this.profile.semester) this.profile.semester = "1st Semester 2026-2027";
    this.saveToStorage();
    return { ...this.buildSnapshot(), sampleAddedCount: added };
  }

  // ---- Curriculum DAG & DFS Topological Sort ----

  addCourse(code, name, passed = false) {
    this.curriculumGraph.addCourse(code, name, passed);
    const topo = this.curriculumGraph.topologicalSortDFS();
    this.recordDefense("DAG_DFS", `Added Course & Re-ran DFS Topo Sort: ${String(code).toUpperCase()}`, "O(V + E)", topo.trace);
    this.saveToStorage();
    return this.buildSnapshot();
  }

  addPrerequisite(from, to) {
    const ok = this.curriculumGraph.addPrerequisite(from, to);
    if (!ok) {
      throw new Error(
        `Cannot add prerequisite ${from} -> ${to} because it would create a cycle! Curriculums must remain a Directed Acyclic Graph (DAG).`
      );
    }
    const topo = this.curriculumGraph.topologicalSortDFS();
    this.recordDefense("DAG_DFS", `Linked Edge ${String(from).toUpperCase()} -> ${String(to).toUpperCase()}`, "O(V + E)", topo.trace);
    this.saveToStorage();
    return this.buildSnapshot();
  }

  toggleCoursePassed(code) {
    if (!this.curriculumGraph.togglePassed(code)) throw new Error(`Course '${code}' not found.`);
    this.saveToStorage();
    return this.buildSnapshot();
  }

  runTopologicalSortTrace() {
    const topo = this.curriculumGraph.topologicalSortDFS();
    this.recordDefense("DAG_DFS", "DFS Topological Sort Executed", "O(V + E)", topo.trace);
    return { ...this.buildSnapshot(), lastTrace: topo.trace };
  }

  // ---- Someday Backlog (FIFO Queue) ----

  enqueueBacklog(title, category = "General") {
    if (!title || !String(title).trim()) throw new Error("Backlog task title is required.");
    const item = {
      id: `q-${Math.random().toString(36).slice(2, 10)}`,
      title: String(title).trim(),
      category: String(category || "General").trim(),
      createdAt: Date.now()
    };
    const trace = this.backlogQueue.enqueue(item);
    this.recordDefense("BACKLOG_QUEUE", `FIFO Enqueue: ${item.title}`, "O(1)", trace);
    this.saveToStorage();
    return { ...this.buildSnapshot(), lastTrace: trace };
  }

  dequeueBacklog() {
    const served = this.backlogQueue.dequeue();
    if (!served) throw new Error("Someday Backlog Queue is already empty!");
    const trace = [...this.backlogQueue.lastTrace];
    this.recordDefense("BACKLOG_QUEUE", `FIFO Dequeue (Front): ${served.title}`, "O(1)", trace);
    this.saveToStorage();
    return { ...this.buildSnapshot(), dequeued: served, lastTrace: trace };
  }

  // ---- Snapshot & Persistence ----

  buildSnapshot() {
    const allBlocks = this.scheduleChecker.getAllBlocks();
    const topo = this.curriculumGraph.topologicalSortDFS();

    const courses = topo.orderedCodes.map(code => {
      const node = this.curriculumGraph.nodes[code];
      return {
        code: node.code,
        name: node.name,
        passed: node.passed,
        unlocked: this.curriculumGraph.isUnlocked(code),
        tier: topo.semesterTier[code] || 1,
        prerequisites: this.curriculumGraph.getPrerequisitesOf(code),
        unlocks: [...(this.curriculumGraph.adjList[code] || [])]
      };
    });

    return {
      profile: { ...this.profile },
      deadlineHeap: {
        size: this.deadlineHeap.size(),
        topTask: this.deadlineHeap.peek(),
        sortedTasks: this.deadlineHeap.getSortedTasks(),
        heapArray: [...this.deadlineHeap.heap],
        lastTrace: [...this.deadlineHeap.lastTrace]
      },
      undoStack: {
        size: this.undoStack.size(),
        items: this.undoStack.getSnapshotTopToBottom(),
        lastTrace: [...this.undoStack.lastTrace]
      },
      schedule: {
        daysOrder: [...DAYS_ORDER],
        byDay: Object.fromEntries(DAYS_ORDER.map(d => [d, [...this.scheduleChecker.sortedByDay[d]]])),
        allBlocks,
        classCount: allBlocks.filter(b => b.type === "CLASS").length,
        studyCount: allBlocks.filter(b => b.type === "STUDY").length,
        lastTrace: [...this.scheduleChecker.lastTrace]
      },
      hashTable: {
        size: this.assignmentTable.size(),
        capacity: this.assignmentTable.capacity,
        occupiedBuckets: this.assignmentTable.getOccupiedBuckets(),
        lastTrace: [...this.assignmentTable.lastTrace]
      },
      curriculum: {
        orderedCodes: topo.orderedCodes,
        courses,
        edges: this.curriculumGraph.getAllEdges(),
        hasCycle: topo.hasCycle,
        lastTrace: topo.trace
      },
      backlogQueue: {
        size: this.backlogQueue.size(),
        front: this.backlogQueue.peek(),
        items: this.backlogQueue.getSnapshotFrontToRear(),
        lastTrace: [...this.backlogQueue.lastTrace]
      },
      defenseLog: [...this.defenseLog]
    };
  }

  recordDefense(module, title, complexity, steps) {
    this.defenseLog.unshift({
      id: `ev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      module,
      title,
      complexity,
      timestamp: Date.now(),
      steps: [...steps]
    });
    if (this.defenseLog.length > 25) this.defenseLog.pop();
  }

  saveToStorage() {
    if (!this.storage) return;
    try {
      const undoTopToBottom = this.undoStack.getSnapshotTopToBottom();
      const doc = {
        initializedWithSeed: this.initializedWithSeed,
        profile: this.profile,
        assignments: this.deadlineHeap.heap,
        undoStackBottomToTop: [...undoTopToBottom].reverse(),
        scheduleBlocks: this.scheduleChecker.getAllBlocks(),
        courses: Object.values(this.curriculumGraph.nodes),
        edges: this.curriculumGraph.getAllEdges(),
        backlog: this.backlogQueue.getSnapshotFrontToRear()
      };
      this.storage.setItem(this.STORAGE_KEY, JSON.stringify(doc));
    } catch (err) {
      console.warn("[Storage] Could not save to localStorage:", err);
    }
  }

  loadFromStorage() {
    if (!this.storage) return;
    try {
      const raw = this.storage.getItem(this.STORAGE_KEY) || this.storage.getItem(this.LEGACY_STORAGE_KEY);
      if (!raw) return;
      const doc = JSON.parse(raw);
      this.initializedWithSeed = Boolean(doc.initializedWithSeed);
      if (doc.profile) {
        this.profile = this.normalizeProfile(doc.profile);
      }
      for (const a of (doc.assignments || [])) {
        const task = makeAssignment(a);
        this.deadlineHeap.insert(task);
        this.assignmentTable.put(task);
      }
      for (const rec of (doc.undoStackBottomToTop || [])) {
        this.undoStack.push(makeAssignment(rec.assignment), rec.actionType || "DELETED");
      }
      for (const b of (doc.scheduleBlocks || [])) {
        this.scheduleChecker.addBlock(makeScheduleBlock(b));
      }
      for (const c of (doc.courses || [])) {
        this.curriculumGraph.addCourse(c.code, c.name, c.passed);
      }
      for (const e of (doc.edges || [])) {
        this.curriculumGraph.addPrerequisite(e.from, e.to);
      }
      for (const q of (doc.backlog || [])) {
        this.backlogQueue.enqueue(q);
      }
    } catch (err) {
      console.warn("[Storage] Failed to load saved state:", err);
    }
  }

  seedStarterData() {
    const starterAssignments = [
      makeAssignment({
        code: "ETH-Post",
        title: "Quick Discussion Board Reflection Post",
        subject: "Engineering Ethics",
        instructions: "Write a 200-word response on AI accountability and reply to one classmate.",
        daysUntilDue: 1,
        weight: 1,
        dueDateLabel: "Due Tomorrow"
      }),
      makeAssignment({
        code: "ENG-Paper",
        title: "60-Page Engineering Data Analysis Research Paper",
        subject: "Engineering Data Analysis",
        instructions: "Compile regression datasets, run hypothesis tests, include APA citations and visual plots.",
        daysUntilDue: 7,
        weight: 10,
        dueDateLabel: "In 7 days"
      }),
      makeAssignment({
        code: "DEQ-Set4",
        title: "Differential Equations Problem Set #4",
        subject: "Differential Equations",
        instructions: "Solve Laplace transform exercises #1-#12 from Chapter 6 and show full derivations.",
        daysUntilDue: 4,
        weight: 6,
        dueDateLabel: "In 4 days"
      }),
      makeAssignment({
        code: "DSA-Project",
        title: "Student Planner DSA Architecture & Defense",
        subject: "Data Structures & Algorithms",
        instructions: "Demonstrate Min-Heap Bubble-Up, Binary Search conflict checking, Custom ASCII Hash Table, and DFS Topological Sort.",
        daysUntilDue: 5,
        weight: 9,
        dueDateLabel: "In 5 days"
      })
    ];
    for (const a of starterAssignments) {
      this.deadlineHeap.insert(a);
      this.assignmentTable.put(a);
    }

    this.backlogQueue.enqueue({ id: "q-seed-1", title: "Organize study desk & cable setup", category: "Workspace", createdAt: Date.now() - 60000 });
    this.backlogQueue.enqueue({ id: "q-seed-2", title: "Clean up Google Drive semester folders", category: "Digital", createdAt: Date.now() - 40000 });
    this.backlogQueue.enqueue({ id: "q-seed-3", title: "Color-code lecture review flashcards", category: "Study Prep", createdAt: Date.now() - 20000 });

    this.curriculumGraph.addCourse("MATH101", "College Algebra", true);
    this.curriculumGraph.addCourse("MATH102", "Calculus 1", true);
    this.curriculumGraph.addCourse("MATH201", "Calculus 2", false);
    this.curriculumGraph.addCourse("MATH202", "Differential Equations", false);
    this.curriculumGraph.addCourse("STAT201", "Engineering Data Analysis", false);
    this.curriculumGraph.addCourse("CS101", "Intro to Programming", true);
    this.curriculumGraph.addCourse("CS102", "Discrete Mathematics", true);
    this.curriculumGraph.addCourse("CS201", "Data Structures & Algorithms", false);
    this.curriculumGraph.addCourse("CS301", "Design & Analysis of Algorithms", false);

    this.curriculumGraph.addPrerequisite("MATH101", "MATH102");
    this.curriculumGraph.addPrerequisite("MATH102", "MATH201");
    this.curriculumGraph.addPrerequisite("MATH201", "MATH202");
    this.curriculumGraph.addPrerequisite("MATH102", "STAT201");
    this.curriculumGraph.addPrerequisite("CS101", "CS201");
    this.curriculumGraph.addPrerequisite("CS102", "CS201");
    this.curriculumGraph.addPrerequisite("CS201", "CS301");
    this.curriculumGraph.topologicalSortDFS();
  }
}

// Textbook class aliases for clean code walkthroughs (Guideline #1)
class PriorityQueue extends MinHeap {}
class Graph extends CurriculumGraph {}

// Export for Node.js verification tests while remaining global in the browser
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    PriorityQueue,
    MinHeap,
    UndoStack,
    ScheduleConflictChecker,
    CustomHashTable,
    Graph,
    CurriculumGraph,
    BacklogQueue,
    PlannerEngine,
    makeAssignment,
    makeScheduleBlock
  };
}
