/**
 * Mock Dataset Generator & Efficiency Benchmark (5,000 Dummy Records)
 * Satisfies Implementation Guideline #2:
 *   "Before connecting to a real database, generate a mock JSON dataset of
 *    5,000 dummy records to test the efficiency of your algorithms."
 *
 * Run with Node.js:
 *   node student-planner/web/mockBenchmark.js
 */

const fs = require("fs");
const path = require("path");
const { performance } = require("perf_hooks");
const {
  PriorityQueue,
  UndoStack,
  ScheduleConflictChecker,
  CustomHashTable,
  Graph,
  BacklogQueue,
  makeAssignment,
  makeScheduleBlock
} = require("./dsa.js");

const RECORD_COUNT = 5000;
const SUBJECTS = [
  "Data Structures & Algorithms",
  "Differential Equations",
  "Engineering Data Analysis",
  "Calculus 2",
  "Discrete Mathematics",
  "Operating Systems",
  "Software Engineering",
  "Engineering Ethics",
  "Linear Algebra",
  "Computer Networks"
];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function generateMockDataset(count = RECORD_COUNT) {
  const assignments = [];
  const backlog = [];
  for (let i = 1; i <= count; i++) {
    const subj = SUBJECTS[i % SUBJECTS.length];
    const code = `TASK-${String(i).padStart(4, "0")}`;
    const daysUntilDue = (i * 7) % 45 + 1;
    const weight = (i % 10) + 1;
    assignments.push({
      code,
      title: `${subj} Milestone #${i}`,
      subject: subj,
      instructions: `Complete module deliverable #${i} for ${subj} and submit PDF to LMS.`,
      daysUntilDue,
      weight
    });
    backlog.push({
      id: `q-${i}`,
      title: `Someday organizer task #${i}`,
      category: i % 2 === 0 ? "Workspace" : "Digital",
      createdAt: Date.now() - (count - i) * 1000
    });
  }
  return {
    generatedAt: new Date().toISOString(),
    totalRecords: count,
    assignments,
    backlog
  };
}

function runBenchmarks() {
  console.log(`\n=== Generating ${RECORD_COUNT.toLocaleString()} Mock Academic Records ===`);
  const dataset = generateMockDataset(RECORD_COUNT);

  const outDir = path.resolve(__dirname, "..", "data");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "mock-dataset-5000.json");
  fs.writeFileSync(outPath, JSON.stringify(dataset, null, 2), "utf8");
  console.log(`Saved mock JSON dataset -> ${outPath} (${(fs.statSync(outPath).size / 1024).toFixed(1)} KB)\n`);

  // 1. PriorityQueue (Min-Heap) Insert + O(1) Peek across 5,000 items
  const pq = new PriorityQueue();
  const tHeapStart = performance.now();
  for (const raw of dataset.assignments) {
    pq.insert(makeAssignment(raw));
  }
  const tHeapInsert = performance.now() - tHeapStart;

  const tPeekStart = performance.now();
  const mostUrgent = pq.peek();
  const tPeek = performance.now() - tPeekStart;

  // 2. CustomHashTable O(1) Lookup vs Linear Array Scan O(n) over 5,000 items
  const hashTable = new CustomHashTable(1009); // prime capacity for 5,000 records
  for (const raw of dataset.assignments) {
    hashTable.put(makeAssignment(raw));
  }
  const targetCode = "TASK-4997";

  const tHashStart = performance.now();
  let hashHit = null;
  for (let r = 0; r < 1000; r++) {
    hashHit = hashTable.get(targetCode);
  }
  const tHashAvgMs = (performance.now() - tHashStart) / 1000;

  const tLinearStart = performance.now();
  let linearHit = null;
  for (let r = 0; r < 1000; r++) {
    linearHit = dataset.assignments.find(a => a.code === targetCode);
  }
  const tLinearAvgMs = (performance.now() - tLinearStart) / 1000;

  // 3. UndoStack (LIFO) 5,000 pushes + pops
  const stack = new UndoStack();
  const tStackStart = performance.now();
  for (let i = 0; i < 1000; i++) stack.push(makeAssignment(dataset.assignments[i]), "DELETED");
  for (let i = 0; i < 1000; i++) stack.pop();
  const tStackMs = performance.now() - tStackStart;

  // 4. ScheduleConflictChecker (Binary Search) across 700 non-overlapping 1-min slots per day (~4,900 slots)
  const scheduler = new ScheduleConflictChecker();
  const tSchedStart = performance.now();
  let booked = 0;
  for (let d = 0; d < DAYS.length; d++) {
    for (let m = 0; m < 700; m++) {
      const start = m * 2;
      const res = scheduler.addBlock(makeScheduleBlock({
        id: `s-${d}-${m}`,
        title: `Session ${m}`,
        dayOfWeek: DAYS[d],
        startMinutes: start,
        endMinutes: start + 1,
        type: "STUDY"
      }));
      if (!res.conflict) booked++;
    }
  }
  const tSchedMs = performance.now() - tSchedStart;

  const tCheckStart = performance.now();
  const conflictCheck = scheduler.checkConflict(makeScheduleBlock({
    id: "probe",
    title: "Conflict Probe",
    dayOfWeek: "Monday",
    startMinutes: 900,
    endMinutes: 905,
    type: "STUDY"
  }));
  const tCheckMs = performance.now() - tCheckStart;

  // 5. Curriculum Graph (DAG) with 500 chained courses + DFS Topological Sort
  const dag = new Graph();
  for (let i = 1; i <= 500; i++) dag.addCourse(`SUBJ${i}`, `Subject ${i}`, false);
  for (let i = 1; i < 500; i++) dag.addPrerequisite(`SUBJ${i}`, `SUBJ${i + 1}`);
  const tTopoStart = performance.now();
  const topo = dag.topologicalSortDFS();
  const tTopoMs = performance.now() - tTopoStart;

  // 6. BacklogQueue (FIFO) 5,000 enqueues + 5,000 dequeues
  const queue = new BacklogQueue();
  const tQueueStart = performance.now();
  for (const item of dataset.backlog) queue.enqueue(item);
  while (!queue.isEmpty()) queue.dequeue();
  const tQueueMs = performance.now() - tQueueStart;

  console.log("=== Efficiency Benchmark Results (5,000 Mock Records) ===");
  console.log(`1. PriorityQueue (Min-Heap) : Inserted 5,000 tasks in ${tHeapInsert.toFixed(2)} ms | O(1) Peek: ${tPeek.toFixed(4)} ms -> Root [${mostUrgent.code}] (Score ${mostUrgent.priorityScore})`);
  console.log(`2. CustomHashTable vs Array : Hash O(1) avg ${tHashAvgMs.toFixed(5)} ms vs Linear Scan O(n) avg ${tLinearAvgMs.toFixed(5)} ms (${(tLinearAvgMs / Math.max(tHashAvgMs, 0.00001)).toFixed(1)}x faster!) | Hit: ${hashHit.assignment.code}`);
  console.log(`3. UndoStack (LIFO)         : 1,000 pushes + 1,000 pops in ${tStackMs.toFixed(2)} ms`);
  console.log(`4. Binary Search Scheduler  : Indexed ${booked.toLocaleString()} sorted blocks in ${tSchedMs.toFixed(2)} ms | Single conflict check: ${tCheckMs.toFixed(4)} ms (conflict=${conflictCheck.conflict})`);
  console.log(`5. Curriculum DAG DFS Sort  : Sorted ${topo.orderedCodes.length} courses in ${tTopoMs.toFixed(2)} ms (cycle=${topo.hasCycle})`);
  console.log(`6. BacklogQueue (FIFO)      : 5,000 enqueues + 5,000 dequeues in ${tQueueMs.toFixed(2)} ms`);
  console.log("=========================================================\n");
}

runBenchmarks();
