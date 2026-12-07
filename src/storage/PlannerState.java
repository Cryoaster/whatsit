package storage;

import dsa.BacklogQueue;
import dsa.CurriculumGraph;
import dsa.CustomHashTable;
import dsa.MinHeap;
import dsa.ScheduleConflictChecker;
import dsa.UndoStack;
import model.Assignment;
import model.BacklogItem;
import model.ScheduleBlock;
import model.UserProfile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Central application state uniting all 6 custom Java DSA modules with local
 * JSON file persistence (data/planner-data.json).
 */
public class PlannerState {

    private final Path dataFile;
    private UserProfile profile = new UserProfile();
    private final MinHeap deadlineHeap = new MinHeap();
    private final UndoStack undoStack = new UndoStack();
    private final ScheduleConflictChecker scheduleChecker = new ScheduleConflictChecker();
    private final CustomHashTable assignmentTable = new CustomHashTable(101);
    private final CurriculumGraph curriculumGraph = new CurriculumGraph();
    private final BacklogQueue backlogQueue = new BacklogQueue();

    private final List<Map<String, Object>> defenseLog = new ArrayList<>();
    private boolean initializedWithSeed = false;

    public PlannerState(Path dataFile) {
        this.dataFile = dataFile;
        loadFromDisk();
    }

    // ===================== ACCOUNT & ONBOARDING =====================

    public synchronized Map<String, Object> signIn(String name) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("name", name);
        return signInInternal(payload, false);
    }

    public synchronized Map<String, Object> signIn(Map<String, Object> profileData) {
        return signInInternal(profileData, true);
    }

    private Map<String, Object> signInInternal(Map<String, Object> profileData, boolean requireStudentNumber) {
        String name = JsonUtil.getString(profileData, "name", "").trim();
        if (name.isEmpty()) {
            throw new IllegalArgumentException("Please enter your full name first.");
        }
        String studentNumber = JsonUtil.getString(profileData, "studentNumber", "").trim();
        if (requireStudentNumber && studentNumber.isEmpty()) {
            throw new IllegalArgumentException("Please enter your student number.");
        }

        boolean isNewProfile = !initializedWithSeed;
        applyProfileFields(profileData);
        profile.setLoggedIn(true);
        if (isNewProfile) {
            seedStarterAcademicData();
            initializedWithSeed = true;
        }
        saveToDisk();
        return buildFullSnapshot();
    }

    public synchronized Map<String, Object> updateProfile(Map<String, Object> profileData) {
        String name = JsonUtil.getString(profileData, "name", "").trim();
        if (name.isEmpty()) {
            throw new IllegalArgumentException("Full name is required.");
        }
        String studentNumber = JsonUtil.getString(profileData, "studentNumber", "").trim();
        if (studentNumber.isEmpty()) {
            throw new IllegalArgumentException("Student number is required.");
        }
        applyProfileFields(profileData);
        saveToDisk();
        return buildFullSnapshot();
    }

    private void applyProfileFields(Map<String, Object> data) {
        if (data == null) return;
        if (data.containsKey("name")) profile.setName(JsonUtil.getString(data, "name", ""));
        if (data.containsKey("studentNumber")) profile.setStudentNumber(JsonUtil.getString(data, "studentNumber", ""));
        if (data.containsKey("program")) profile.setProgram(JsonUtil.getString(data, "program", ""));
        if (data.containsKey("yearLevel")) profile.setYearLevel(JsonUtil.getString(data, "yearLevel", ""));
        if (data.containsKey("email")) profile.setEmail(JsonUtil.getString(data, "email", ""));
        if (data.containsKey("bio")) profile.setBio(JsonUtil.getString(data, "bio", ""));
        if (data.containsKey("avatarAnimal")) profile.setAvatarAnimal(JsonUtil.getString(data, "avatarAnimal", "fox"));
        if (data.containsKey("avatarPhoto")) profile.setAvatarPhoto(JsonUtil.getString(data, "avatarPhoto", ""));
        if (data.containsKey("avatarType")) profile.setAvatarType(JsonUtil.getString(data, "avatarType", "animal"));
    }

    public synchronized Map<String, Object> saveSemesterAndCompleteScheduleStep(String semester, boolean skipped) {
        if (semester != null && !semester.isBlank()) {
            profile.setSemester(semester.trim());
        } else if (profile.getSemester().isBlank()) {
            profile.setSemester("Current Semester");
        }
        profile.setScheduleStepCompleted(true);
        saveToDisk();
        Map<String, Object> res = buildFullSnapshot();
        res.put("skippedSchedule", skipped);
        return res;
    }

    public synchronized Map<String, Object> completeOnboarding() {
        profile.setScheduleStepCompleted(true);
        profile.setOnboardingCompleted(true);
        saveToDisk();
        return buildFullSnapshot();
    }

    public synchronized Map<String, Object> updateSemester(String semester) {
        profile.setSemester(semester == null ? "" : semester.trim());
        saveToDisk();
        return buildFullSnapshot();
    }

    public synchronized Map<String, Object> logout() {
        profile.setLoggedIn(false);
        profile.setScheduleStepCompleted(false);
        profile.setOnboardingCompleted(false);
        saveToDisk();
        return buildFullSnapshot();
    }

    public synchronized Map<String, Object> resetDemoData() {
        deadlineHeap.clear();
        undoStack.clear();
        scheduleChecker.clear();
        assignmentTable.clear();
        curriculumGraph.clear();
        backlogQueue.clear();
        defenseLog.clear();
        seedStarterAcademicData();
        initializedWithSeed = true;
        saveToDisk();
        return buildFullSnapshot();
    }

    // ===================== MODULE 1 & 4: ASSIGNMENTS (MIN-HEAP + HASH TABLE) =====================

    public synchronized Map<String, Object> addAssignment(String code, String title, String subject,
                                                          String instructions, int daysUntilDue, int weight,
                                                          String dueDateLabel) {
        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("Assignment code is required (e.g., DSA-Project).");
        }
        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("Assignment title is required.");
        }
        if (assignmentTable.containsKey(code)) {
            throw new IllegalArgumentException("Assignment code '" + code.trim() + "' already exists. Use a unique code.");
        }

        Assignment task = new Assignment(code, title, subject, instructions, daysUntilDue, weight, dueDateLabel,
                System.currentTimeMillis());

        List<String> heapTrace = deadlineHeap.insert(task);
        CustomHashTable.HashComputation hc = assignmentTable.put(task);

        recordDefenseEvent("MIN_HEAP", "Bubble-Up Insert: " + task.getCode(), "O(log n)", heapTrace);
        recordDefenseEvent("HASH_TABLE", "Custom ASCII Hash Put: " + task.getCode(), "O(1)",
                List.of(hc.getFormulaBreakdown()));

        saveToDisk();
        Map<String, Object> resp = buildFullSnapshot();
        resp.put("lastHeapTrace", heapTrace);
        resp.put("lastHashInfo", hashCompToMap(hc));
        return resp;
    }

    // ===================== MODULE 2: COMPLETE / DELETE & UNDO (STACK) =====================

    public synchronized Map<String, Object> removeAssignment(String code, String actionType) {
        String normalizedAction = "COMPLETED".equalsIgnoreCase(actionType) ? "COMPLETED" : "DELETED";
        Assignment removed = deadlineHeap.removeByCode(code);
        if (removed == null) {
            throw new IllegalArgumentException("Assignment '" + code + "' not found.");
        }
        assignmentTable.remove(code);

        List<String> heapTrace = deadlineHeap.getLastTrace();
        List<String> stackTrace = undoStack.push(removed, normalizedAction);

        recordDefenseEvent("MIN_HEAP", "Re-Heapify after removing " + removed.getCode(), "O(log n)", heapTrace);
        recordDefenseEvent("UNDO_STACK", "LIFO Push (" + normalizedAction + "): " + removed.getCode(), "O(1)", stackTrace);

        saveToDisk();
        Map<String, Object> resp = buildFullSnapshot();
        resp.put("removedCode", removed.getCode());
        resp.put("lastTrace", stackTrace);
        return resp;
    }

    public synchronized Map<String, Object> extractMostUrgent() {
        Assignment top = deadlineHeap.extractMin();
        if (top == null) {
            throw new IllegalArgumentException("No active assignments in the Min-Heap.");
        }
        assignmentTable.remove(top.getCode());
        List<String> heapTrace = deadlineHeap.getLastTrace();
        List<String> stackTrace = undoStack.push(top, "COMPLETED");

        recordDefenseEvent("MIN_HEAP", "Extract-Min + Trickle-Down: " + top.getCode(), "O(log n)", heapTrace);
        recordDefenseEvent("UNDO_STACK", "LIFO Push (COMPLETED): " + top.getCode(), "O(1)", stackTrace);

        saveToDisk();
        Map<String, Object> resp = buildFullSnapshot();
        resp.put("extracted", assignmentToMap(top));
        resp.put("lastTrace", heapTrace);
        return resp;
    }

    public synchronized Map<String, Object> undoLastAssignmentAction() {
        UndoStack.UndoRecord popped = undoStack.pop();
        if (popped == null) {
            throw new IllegalArgumentException("Nothing to undo — Undo Stack is empty.");
        }
        Assignment restored = popped.getAssignment();
        List<String> stackTrace = undoStack.getLastTrace();
        List<String> heapTrace = deadlineHeap.insert(restored);
        assignmentTable.put(restored);

        recordDefenseEvent("UNDO_STACK", "LIFO Pop & Restore: " + restored.getCode(), "O(1)", stackTrace);
        recordDefenseEvent("MIN_HEAP", "Bubble-Up Restored Task: " + restored.getCode(), "O(log n)", heapTrace);

        saveToDisk();
        Map<String, Object> resp = buildFullSnapshot();
        resp.put("restored", assignmentToMap(restored));
        resp.put("lastTrace", stackTrace);
        return resp;
    }

    // ===================== MODULE 4: HASH TABLE LOOKUP =====================

    public synchronized Map<String, Object> lookupAssignmentByCode(String code) {
        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("Enter an assignment code to search (e.g., DSA-Project).");
        }
        CustomHashTable.LookupResult result = assignmentTable.get(code);
        recordDefenseEvent("HASH_TABLE", "O(1) Hash Lookup: \"" + code.trim() + "\"", "O(1)", result.getTrace());

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("found", result.getAssignment() != null);
        resp.put("assignment", result.getAssignment() != null ? assignmentToMap(result.getAssignment()) : null);
        resp.put("hashInfo", hashCompToMap(result.getHashInfo()));
        resp.put("probes", result.getProbesInBucket());
        resp.put("trace", result.getTrace());
        resp.put("defenseLog", defenseLog);
        return resp;
    }

    // ===================== MODULE 3: SCHEDULE CONFLICT CHECKER (BINARY SEARCH) =====================

    public synchronized Map<String, Object> addScheduleBlock(String title, String subject, String dayOfWeek,
                                                             String startTime, String endTime, String type,
                                                             String roomOrNote) {
        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("Title / Subject name is required.");
        }
        int startMin = ScheduleBlock.parseTimeToMinutes(startTime);
        int endMin = ScheduleBlock.parseTimeToMinutes(endTime);
        if (endMin <= startMin) {
            throw new IllegalArgumentException("End time must be later than start time.");
        }

        String id = "blk-" + UUID.randomUUID().toString().substring(0, 8);
        ScheduleBlock candidate = new ScheduleBlock(id, title, subject, dayOfWeek, startMin, endMin, type, roomOrNote);
        ScheduleConflictChecker.CheckResult result = scheduleChecker.addBlock(candidate);

        recordDefenseEvent(
                "BINARY_SEARCH",
                (result.hasConflict() ? "Conflict Detected: " : "Slot Booked: ") + candidate.getTitle(),
                "O(log n)",
                result.getTrace()
        );

        Map<String, Object> resp;
        if (!result.hasConflict()) {
            saveToDisk();
            resp = buildFullSnapshot();
            resp.put("conflict", false);
            resp.put("addedBlock", blockToMap(candidate));
            resp.put("trace", result.getTrace());
        } else {
            resp = buildFullSnapshot();
            resp.put("conflict", true);
            resp.put("conflictingBlock", blockToMap(result.getConflictingBlock()));
            resp.put("candidate", blockToMap(candidate));
            resp.put("trace", result.getTrace());
        }
        return resp;
    }

    public synchronized Map<String, Object> removeScheduleBlock(String id) {
        boolean removed = scheduleChecker.removeBlock(id);
        if (!removed) {
            throw new IllegalArgumentException("Schedule block not found.");
        }
        saveToDisk();
        return buildFullSnapshot();
    }

    public synchronized Map<String, Object> loadSampleClasses() {
        String[][] samples = {
                {"Data Structures & Algorithms", "CS201", "Monday", "09:00", "10:30", "CLASS", "Room CS-302"},
                {"Differential Equations", "MATH202", "Monday", "13:00", "14:30", "CLASS", "Room ENG-204"},
                {"Engineering Data Analysis", "STAT201", "Tuesday", "10:00", "11:30", "CLASS", "Room LAB-105"},
                {"Data Structures & Algorithms Lab", "CS201", "Wednesday", "14:00", "16:00", "CLASS", "CompLab 3"},
                {"Engineering Ethics Seminar", "ETH101", "Thursday", "11:00", "12:00", "CLASS", "Hall B"}
        };
        int added = 0;
        for (String[] s : samples) {
            int st = ScheduleBlock.parseTimeToMinutes(s[3]);
            int en = ScheduleBlock.parseTimeToMinutes(s[4]);
            ScheduleBlock blk = new ScheduleBlock(
                    "blk-" + UUID.randomUUID().toString().substring(0, 8),
                    s[0], s[1], s[2], st, en, s[5], s[6]
            );
            if (!scheduleChecker.addBlock(blk).hasConflict()) {
                added++;
            }
        }
        if (profile.getSemester().isBlank()) {
            profile.setSemester("1st Semester 2026-2027");
        }
        saveToDisk();
        Map<String, Object> resp = buildFullSnapshot();
        resp.put("sampleAddedCount", added);
        return resp;
    }

    // ===================== MODULE 5: CURRICULUM DAG & TOPOLOGICAL SORT =====================

    public synchronized Map<String, Object> addCourse(String code, String name, boolean passed) {
        curriculumGraph.addCourse(code, name, passed);
        CurriculumGraph.TopoResult topo = curriculumGraph.topologicalSortDFS();
        recordDefenseEvent("DAG_DFS", "Added Course & Re-ran DFS Topo Sort: " + code.toUpperCase(),
                "O(V + E)", topo.getTrace());
        saveToDisk();
        return buildFullSnapshot();
    }

    public synchronized Map<String, Object> addPrerequisite(String prereqCode, String unlockedCode) {
        boolean ok = curriculumGraph.addPrerequisite(prereqCode, unlockedCode);
        if (!ok) {
            throw new IllegalArgumentException(
                    "Cannot add prerequisite " + prereqCode + " -> " + unlockedCode +
                    " because it would create a cycle! Curriculums must remain a Directed Acyclic Graph (DAG).");
        }
        CurriculumGraph.TopoResult topo = curriculumGraph.topologicalSortDFS();
        recordDefenseEvent("DAG_DFS", "Linked Edge " + prereqCode.toUpperCase() + " -> " + unlockedCode.toUpperCase(),
                "O(V + E)", topo.getTrace());
        saveToDisk();
        return buildFullSnapshot();
    }

    public synchronized Map<String, Object> toggleCoursePassed(String code) {
        if (!curriculumGraph.togglePassed(code)) {
            throw new IllegalArgumentException("Course '" + code + "' not found.");
        }
        saveToDisk();
        return buildFullSnapshot();
    }

    public synchronized Map<String, Object> removeCourse(String code) {
        if (!curriculumGraph.removeCourse(code)) {
            throw new IllegalArgumentException("Course '" + code + "' not found.");
        }
        curriculumGraph.topologicalSortDFS();
        saveToDisk();
        return buildFullSnapshot();
    }

    public synchronized Map<String, Object> runTopologicalSortTrace() {
        CurriculumGraph.TopoResult topo = curriculumGraph.topologicalSortDFS();
        recordDefenseEvent("DAG_DFS", "DFS Topological Sort Executed", "O(V + E)", topo.getTrace());
        Map<String, Object> resp = buildFullSnapshot();
        resp.put("lastTrace", topo.getTrace());
        return resp;
    }

    // ===================== MODULE 6: SOMEDAY BACKLOG (FIFO QUEUE) =====================

    public synchronized Map<String, Object> enqueueBacklog(String title, String category) {
        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("Backlog task title is required.");
        }
        String id = "q-" + UUID.randomUUID().toString().substring(0, 8);
        BacklogItem item = new BacklogItem(id, title, category, System.currentTimeMillis());
        List<String> trace = backlogQueue.enqueue(item);
        recordDefenseEvent("BACKLOG_QUEUE", "FIFO Enqueue: " + item.getTitle(), "O(1)", trace);
        saveToDisk();
        Map<String, Object> resp = buildFullSnapshot();
        resp.put("lastTrace", trace);
        return resp;
    }

    public synchronized Map<String, Object> dequeueBacklog() {
        BacklogItem served = backlogQueue.dequeue();
        if (served == null) {
            throw new IllegalArgumentException("Someday Backlog Queue is already empty!");
        }
        List<String> trace = backlogQueue.getLastTrace();
        recordDefenseEvent("BACKLOG_QUEUE", "FIFO Dequeue (Front): " + served.getTitle(), "O(1)", trace);
        saveToDisk();
        Map<String, Object> resp = buildFullSnapshot();
        resp.put("dequeued", backlogToMap(served));
        resp.put("lastTrace", trace);
        return resp;
    }

    // ===================== SNAPSHOT BUILDER FOR FRONTEND =====================

    public synchronized Map<String, Object> buildFullSnapshot() {
        Map<String, Object> root = new LinkedHashMap<>();

        // Profile
        root.put("profile", profileToMap());

        // Module 1: Min-Heap
        List<Map<String, Object>> sortedTasks = new ArrayList<>();
        for (Assignment a : deadlineHeap.getSortedTasks()) sortedTasks.add(assignmentToMap(a));
        List<Map<String, Object>> rawHeapArray = new ArrayList<>();
        for (Assignment a : deadlineHeap.getHeapArraySnapshot()) rawHeapArray.add(assignmentToMap(a));

        Map<String, Object> heapData = new LinkedHashMap<>();
        heapData.put("size", deadlineHeap.size());
        heapData.put("topTask", deadlineHeap.peek() != null ? assignmentToMap(deadlineHeap.peek()) : null);
        heapData.put("sortedTasks", sortedTasks);
        heapData.put("heapArray", rawHeapArray);
        heapData.put("lastTrace", deadlineHeap.getLastTrace());
        root.put("deadlineHeap", heapData);

        // Module 2: Undo Stack
        List<Map<String, Object>> stackItems = new ArrayList<>();
        for (UndoStack.UndoRecord rec : undoStack.getSnapshotTopToBottom()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("actionType", rec.getActionType());
            m.put("timestamp", rec.getTimestamp());
            m.put("assignment", assignmentToMap(rec.getAssignment()));
            stackItems.add(m);
        }
        Map<String, Object> undoData = new LinkedHashMap<>();
        undoData.put("size", undoStack.size());
        undoData.put("items", stackItems);
        undoData.put("lastTrace", undoStack.getLastTrace());
        root.put("undoStack", undoData);

        // Module 3: Schedule Conflict Checker
        Map<String, Object> byDay = new LinkedHashMap<>();
        for (String day : ScheduleConflictChecker.DAYS_ORDER) {
            List<Map<String, Object>> dayList = new ArrayList<>();
            for (ScheduleBlock blk : scheduleChecker.getBlocksByDay(day)) {
                dayList.add(blockToMap(blk));
            }
            byDay.put(day, dayList);
        }
        List<Map<String, Object>> allBlocks = new ArrayList<>();
        for (ScheduleBlock blk : scheduleChecker.getAllBlocks()) allBlocks.add(blockToMap(blk));

        Map<String, Object> schedData = new LinkedHashMap<>();
        schedData.put("daysOrder", List.of(ScheduleConflictChecker.DAYS_ORDER));
        schedData.put("byDay", byDay);
        schedData.put("allBlocks", allBlocks);
        schedData.put("classCount", allBlocks.stream().filter(b -> "CLASS".equals(b.get("type"))).count());
        schedData.put("studyCount", allBlocks.stream().filter(b -> "STUDY".equals(b.get("type"))).count());
        schedData.put("lastTrace", scheduleChecker.getLastTrace());
        root.put("schedule", schedData);

        // Module 4: Custom Hash Table
        List<Map<String, Object>> buckets = new ArrayList<>();
        for (CustomHashTable.BucketView bv : assignmentTable.getOccupiedBuckets()) {
            Map<String, Object> bm = new LinkedHashMap<>();
            bm.put("index", bv.getIndex());
            bm.put("codes", bv.getCodes());
            buckets.add(bm);
        }
        Map<String, Object> hashData = new LinkedHashMap<>();
        hashData.put("size", assignmentTable.size());
        hashData.put("capacity", assignmentTable.capacity());
        hashData.put("occupiedBuckets", buckets);
        hashData.put("lastTrace", assignmentTable.getLastTrace());
        root.put("hashTable", hashData);

        // Module 5: Curriculum DAG & Topological Sort
        CurriculumGraph.TopoResult topo = curriculumGraph.topologicalSortDFS();
        List<Map<String, Object>> coursesList = new ArrayList<>();
        for (String code : topo.getOrderedCodes()) {
            CurriculumGraph.CourseNode node = curriculumGraph.getCourse(code);
            if (node == null) continue;
            Map<String, Object> cm = new LinkedHashMap<>();
            cm.put("code", node.getCode());
            cm.put("name", node.getName());
            cm.put("passed", node.isPassed());
            cm.put("unlocked", curriculumGraph.isUnlocked(code));
            cm.put("tier", topo.getSemesterTier().getOrDefault(code, 1));
            cm.put("prerequisites", curriculumGraph.getPrerequisitesOf(code));
            cm.put("unlocks", curriculumGraph.getUnlockedBy(code));
            coursesList.add(cm);
        }
        List<Map<String, Object>> edgesList = new ArrayList<>();
        for (CurriculumGraph.Edge e : curriculumGraph.getAllEdges()) {
            Map<String, Object> em = new LinkedHashMap<>();
            em.put("from", e.getFrom());
            em.put("to", e.getTo());
            edgesList.add(em);
        }
        Map<String, Object> currData = new LinkedHashMap<>();
        currData.put("orderedCodes", topo.getOrderedCodes());
        currData.put("courses", coursesList);
        currData.put("edges", edgesList);
        currData.put("hasCycle", topo.hasCycle());
        currData.put("lastTrace", topo.getTrace());
        root.put("curriculum", currData);

        // Module 6: Someday Backlog Queue
        List<Map<String, Object>> queueItems = new ArrayList<>();
        for (BacklogItem item : backlogQueue.getSnapshotFrontToRear()) {
            queueItems.add(backlogToMap(item));
        }
        Map<String, Object> queueData = new LinkedHashMap<>();
        queueData.put("size", backlogQueue.size());
        queueData.put("front", backlogQueue.peek() != null ? backlogToMap(backlogQueue.peek()) : null);
        queueData.put("items", queueItems);
        queueData.put("lastTrace", backlogQueue.getLastTrace());
        root.put("backlogQueue", queueData);

        // Defense Mode live activity log
        root.put("defenseLog", defenseLog);
        return root;
    }

    // ===================== PERSISTENCE =====================

    private void saveToDisk() {
        try {
            if (dataFile.getParent() != null) {
                Files.createDirectories(dataFile.getParent());
            }
            Map<String, Object> doc = new LinkedHashMap<>();
            doc.put("initializedWithSeed", initializedWithSeed);

            doc.put("profile", profileToMap());

            List<Map<String, Object>> assignments = new ArrayList<>();
            for (Assignment a : deadlineHeap.getHeapArraySnapshot()) {
                assignments.add(assignmentToMap(a));
            }
            doc.put("assignments", assignments);

            // Save undo stack from BOTTOM to TOP so re-pushing preserves exact order
            List<UndoStack.UndoRecord> topToBottom = undoStack.getSnapshotTopToBottom();
            List<Map<String, Object>> undoBottomToTop = new ArrayList<>();
            for (int i = topToBottom.size() - 1; i >= 0; i--) {
                UndoStack.UndoRecord r = topToBottom.get(i);
                Map<String, Object> um = new LinkedHashMap<>();
                um.put("actionType", r.getActionType());
                um.put("timestamp", r.getTimestamp());
                um.put("assignment", assignmentToMap(r.getAssignment()));
                undoBottomToTop.add(um);
            }
            doc.put("undoStack", undoBottomToTop);

            List<Map<String, Object>> blocks = new ArrayList<>();
            for (ScheduleBlock blk : scheduleChecker.getAllBlocks()) {
                blocks.add(blockToMap(blk));
            }
            doc.put("scheduleBlocks", blocks);

            List<Map<String, Object>> courses = new ArrayList<>();
            for (CurriculumGraph.CourseNode c : curriculumGraph.getAllCourses()) {
                Map<String, Object> cm = new LinkedHashMap<>();
                cm.put("code", c.getCode());
                cm.put("name", c.getName());
                cm.put("passed", c.isPassed());
                courses.add(cm);
            }
            doc.put("courses", courses);

            List<Map<String, Object>> edges = new ArrayList<>();
            for (CurriculumGraph.Edge e : curriculumGraph.getAllEdges()) {
                Map<String, Object> em = new LinkedHashMap<>();
                em.put("from", e.getFrom());
                em.put("to", e.getTo());
                edges.add(em);
            }
            doc.put("edges", edges);

            List<Map<String, Object>> backlog = new ArrayList<>();
            for (BacklogItem b : backlogQueue.getSnapshotFrontToRear()) {
                backlog.add(backlogToMap(b));
            }
            doc.put("backlog", backlog);

            Files.writeString(dataFile, JsonUtil.toJson(doc), StandardCharsets.UTF_8);
        } catch (IOException e) {
            System.err.println("[Storage] Failed to save planner state: " + e.getMessage());
        }
    }

    @SuppressWarnings("unchecked")
    private void loadFromDisk() {
        if (!Files.exists(dataFile)) return;
        try {
            String content = Files.readString(dataFile, StandardCharsets.UTF_8);
            Map<String, Object> doc = JsonUtil.parseObject(content);
            this.initializedWithSeed = JsonUtil.getBoolean(doc, "initializedWithSeed", false);

            Map<String, Object> prof = JsonUtil.getMap(doc, "profile");
            this.profile = new UserProfile(
                    JsonUtil.getString(prof, "name", ""),
                    JsonUtil.getString(prof, "studentNumber", ""),
                    JsonUtil.getString(prof, "program", ""),
                    JsonUtil.getString(prof, "yearLevel", ""),
                    JsonUtil.getString(prof, "email", ""),
                    JsonUtil.getString(prof, "bio", ""),
                    JsonUtil.getString(prof, "avatarType", "animal"),
                    JsonUtil.getString(prof, "avatarAnimal", "fox"),
                    JsonUtil.getString(prof, "avatarPhoto", ""),
                    JsonUtil.getString(prof, "semester", ""),
                    JsonUtil.getBoolean(prof, "loggedIn", false),
                    JsonUtil.getBoolean(prof, "scheduleStepCompleted", false),
                    JsonUtil.getBoolean(prof, "onboardingCompleted", false)
            );

            for (Object o : JsonUtil.getList(doc, "assignments")) {
                if (o instanceof Map<?, ?> raw) {
                    Assignment a = mapToAssignment((Map<String, Object>) raw);
                    deadlineHeap.insert(a);
                    assignmentTable.put(a);
                }
            }

            for (Object o : JsonUtil.getList(doc, "undoStack")) {
                if (o instanceof Map<?, ?> raw) {
                    Map<String, Object> m = (Map<String, Object>) raw;
                    Assignment a = mapToAssignment(JsonUtil.getMap(m, "assignment"));
                    undoStack.push(a, JsonUtil.getString(m, "actionType", "DELETED"));
                }
            }

            for (Object o : JsonUtil.getList(doc, "scheduleBlocks")) {
                if (o instanceof Map<?, ?> raw) {
                    Map<String, Object> m = (Map<String, Object>) raw;
                    ScheduleBlock blk = new ScheduleBlock(
                            JsonUtil.getString(m, "id", "blk-" + UUID.randomUUID().toString().substring(0, 8)),
                            JsonUtil.getString(m, "title", ""),
                            JsonUtil.getString(m, "subject", ""),
                            JsonUtil.getString(m, "dayOfWeek", "Monday"),
                            JsonUtil.getInt(m, "startMinutes", 540),
                            JsonUtil.getInt(m, "endMinutes", 600),
                            JsonUtil.getString(m, "type", "STUDY"),
                            JsonUtil.getString(m, "roomOrNote", "")
                    );
                    scheduleChecker.addBlock(blk);
                }
            }

            for (Object o : JsonUtil.getList(doc, "courses")) {
                if (o instanceof Map<?, ?> raw) {
                    Map<String, Object> m = (Map<String, Object>) raw;
                    curriculumGraph.addCourse(
                            JsonUtil.getString(m, "code", ""),
                            JsonUtil.getString(m, "name", ""),
                            JsonUtil.getBoolean(m, "passed", false)
                    );
                }
            }

            for (Object o : JsonUtil.getList(doc, "edges")) {
                if (o instanceof Map<?, ?> raw) {
                    Map<String, Object> m = (Map<String, Object>) raw;
                    curriculumGraph.addPrerequisite(
                            JsonUtil.getString(m, "from", ""),
                            JsonUtil.getString(m, "to", "")
                    );
                }
            }

            for (Object o : JsonUtil.getList(doc, "backlog")) {
                if (o instanceof Map<?, ?> raw) {
                    Map<String, Object> m = (Map<String, Object>) raw;
                    backlogQueue.enqueue(new BacklogItem(
                            JsonUtil.getString(m, "id", "q-" + UUID.randomUUID().toString().substring(0, 8)),
                            JsonUtil.getString(m, "title", ""),
                            JsonUtil.getString(m, "category", "General"),
                            JsonUtil.getLong(m, "createdAt", System.currentTimeMillis())
                    ));
                }
            }
        } catch (Exception e) {
            System.err.println("[Storage] Could not parse saved planner data, starting fresh: " + e.getMessage());
        }
    }

    /**
     * Seeds realistic syllabus-aligned sample items for a first-time user so the
     * Min-Heap, Hash Table, Backlog Queue, and Prerequisite DAG shine right away.
     */
    private void seedStarterAcademicData() {
        Assignment a1 = new Assignment(
                "ENG-Paper",
                "60-Page Engineering Data Analysis Research Paper",
                "Engineering Data Analysis",
                "Compile regression datasets, run hypothesis tests, include APA citations and visual plots.",
                7, 10, "In 7 days", System.currentTimeMillis() - 300000
        );
        Assignment a2 = new Assignment(
                "ETH-Post",
                "Quick Discussion Board Reflection Post",
                "Engineering Ethics",
                "Write a 200-word response on AI accountability and reply to one classmate.",
                1, 1, "Due Tomorrow", System.currentTimeMillis() - 200000
        );
        Assignment a3 = new Assignment(
                "DSA-Project",
                "Student Planner DSA Architecture & Defense",
                "Data Structures & Algorithms",
                "Demonstrate Min-Heap Bubble-Up, Binary Search conflict checking, Custom ASCII Hash Table, and DFS Topological Sort.",
                5, 9, "In 5 days", System.currentTimeMillis() - 100000
        );
        Assignment a4 = new Assignment(
                "DEQ-Set4",
                "Differential Equations Problem Set #4",
                "Differential Equations",
                "Solve Laplace transform exercises #1-#12 from Chapter 6 and show full derivations.",
                4, 6, "In 4 days", System.currentTimeMillis() - 50000
        );

        for (Assignment a : List.of(a2, a1, a4, a3)) {
            deadlineHeap.insert(a);
            assignmentTable.put(a);
        }

        // Seed Someday Backlog (FIFO Queue)
        backlogQueue.enqueue(new BacklogItem("q-seed-1", "Organize study desk & cable setup", "Workspace", System.currentTimeMillis() - 60000));
        backlogQueue.enqueue(new BacklogItem("q-seed-2", "Clean up Google Drive semester folders", "Digital", System.currentTimeMillis() - 40000));
        backlogQueue.enqueue(new BacklogItem("q-seed-3", "Color-code lecture review flashcards", "Study Prep", System.currentTimeMillis() - 20000));

        // Seed Curriculum DAG
        curriculumGraph.addCourse("MATH101", "College Algebra", true);
        curriculumGraph.addCourse("MATH102", "Calculus 1", true);
        curriculumGraph.addCourse("MATH201", "Calculus 2", false);
        curriculumGraph.addCourse("MATH202", "Differential Equations", false);
        curriculumGraph.addCourse("STAT201", "Engineering Data Analysis", false);
        curriculumGraph.addCourse("CS101", "Intro to Programming", true);
        curriculumGraph.addCourse("CS102", "Discrete Mathematics", true);
        curriculumGraph.addCourse("CS201", "Data Structures & Algorithms", false);
        curriculumGraph.addCourse("CS301", "Design & Analysis of Algorithms", false);

        curriculumGraph.addPrerequisite("MATH101", "MATH102");
        curriculumGraph.addPrerequisite("MATH102", "MATH201");
        curriculumGraph.addPrerequisite("MATH201", "MATH202");
        curriculumGraph.addPrerequisite("MATH102", "STAT201");
        curriculumGraph.addPrerequisite("CS101", "CS201");
        curriculumGraph.addPrerequisite("CS102", "CS201");
        curriculumGraph.addPrerequisite("CS201", "CS301");
        curriculumGraph.topologicalSortDFS();
    }

    private void recordDefenseEvent(String module, String title, String complexity, List<String> steps) {
        Map<String, Object> ev = new LinkedHashMap<>();
        ev.put("id", "ev-" + System.currentTimeMillis() + "-" + (int) (Math.random() * 1000));
        ev.put("module", module);
        ev.put("title", title);
        ev.put("complexity", complexity);
        ev.put("timestamp", System.currentTimeMillis());
        ev.put("steps", new ArrayList<>(steps));
        defenseLog.add(0, ev);
        if (defenseLog.size() > 25) {
            defenseLog.remove(defenseLog.size() - 1);
        }
    }

    // ===================== MAPPING HELPERS =====================

    private Map<String, Object> profileToMap() {
        Map<String, Object> prof = new LinkedHashMap<>();
        prof.put("name", profile.getName());
        prof.put("studentNumber", profile.getStudentNumber());
        prof.put("program", profile.getProgram());
        prof.put("yearLevel", profile.getYearLevel());
        prof.put("email", profile.getEmail());
        prof.put("bio", profile.getBio());
        prof.put("avatarType", profile.getAvatarType());
        prof.put("avatarAnimal", profile.getAvatarAnimal());
        prof.put("avatarPhoto", profile.getAvatarPhoto());
        prof.put("semester", profile.getSemester());
        prof.put("loggedIn", profile.isLoggedIn());
        prof.put("scheduleStepCompleted", profile.isScheduleStepCompleted());
        prof.put("onboardingCompleted", profile.isOnboardingCompleted());
        return prof;
    }

    private Map<String, Object> assignmentToMap(Assignment a) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("code", a.getCode());
        m.put("title", a.getTitle());
        m.put("subject", a.getSubject());
        m.put("instructions", a.getInstructions());
        m.put("daysUntilDue", a.getDaysUntilDue());
        m.put("weight", a.getWeight());
        m.put("priorityScore", a.getPriorityScore());
        m.put("urgencyLevel", a.getUrgencyLevel());
        m.put("dueDateLabel", a.getDueDateLabel());
        m.put("createdAt", a.getCreatedAt());
        return m;
    }

    private Assignment mapToAssignment(Map<String, Object> m) {
        return new Assignment(
                JsonUtil.getString(m, "code", "TASK"),
                JsonUtil.getString(m, "title", "Untitled"),
                JsonUtil.getString(m, "subject", ""),
                JsonUtil.getString(m, "instructions", ""),
                JsonUtil.getInt(m, "daysUntilDue", 1),
                JsonUtil.getInt(m, "weight", 5),
                JsonUtil.getString(m, "dueDateLabel", ""),
                JsonUtil.getLong(m, "createdAt", System.currentTimeMillis())
        );
    }

    private Map<String, Object> blockToMap(ScheduleBlock b) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", b.getId());
        m.put("title", b.getTitle());
        m.put("subject", b.getSubject());
        m.put("dayOfWeek", b.getDayOfWeek());
        m.put("startMinutes", b.getStartMinutes());
        m.put("endMinutes", b.getEndMinutes());
        m.put("startTime", b.getStartTimeStr());
        m.put("endTime", b.getEndTimeStr());
        m.put("timeRangeLabel", b.getTimeRangeLabel());
        m.put("type", b.getType());
        m.put("roomOrNote", b.getRoomOrNote());
        return m;
    }

    private Map<String, Object> backlogToMap(BacklogItem b) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", b.getId());
        m.put("title", b.getTitle());
        m.put("category", b.getCategory());
        m.put("createdAt", b.getCreatedAt());
        return m;
    }

    private Map<String, Object> hashCompToMap(CustomHashTable.HashComputation hc) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("normalizedKey", hc.getNormalizedKey());
        m.put("bucketIndex", hc.getBucketIndex());
        m.put("capacity", hc.getCapacity());
        m.put("rawHash", hc.getRawHash());
        m.put("formulaBreakdown", hc.getFormulaBreakdown());
        return m;
    }
}
