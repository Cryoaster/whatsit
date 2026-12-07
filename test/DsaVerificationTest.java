import dsa.BacklogQueue;
import dsa.CurriculumGraph;
import dsa.CustomHashTable;
import dsa.MinHeap;
import dsa.ScheduleConflictChecker;
import dsa.UndoStack;
import model.Assignment;
import model.BacklogItem;
import model.ScheduleBlock;
import storage.PlannerState;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Automated verification suite for all 6 custom DSA implementations and
 * JSON account/planner persistence.
 */
public class DsaVerificationTest {

    private static int passed = 0;

    private static void check(boolean condition, String name) {
        if (!condition) {
            throw new AssertionError("FAILED: " + name);
        }
        passed++;
        System.out.println("  [PASS] " + name);
    }

    public static void main(String[] args) throws Exception {
        System.out.println("=== Running Student Planner Java DSA Verification Suite ===");

        // 1. Min-Heap (Deadline Triage)
        MinHeap heap = new MinHeap();
        Assignment discussion = new Assignment("ETH-Post", "Quick Discussion Post", "Ethics", "", 1, 1, "", 1);
        Assignment paper = new Assignment("ENG-Paper", "60-Page Research Paper", "EDA", "", 7, 10, "", 2);
        Assignment project = new Assignment("DSA-Project", "DSA Capstone", "DSA", "", 5, 9, "", 3);

        heap.insert(discussion);
        heap.insert(paper);
        check(heap.peek().getCode().equals("ENG-Paper"),
                "Min-Heap Bubble-Up: 60-page paper (7d/w10=0.70) floats above discussion post (1d/w1=1.00)");

        heap.insert(project);
        check(heap.peek().getCode().equals("DSA-Project"),
                "Min-Heap Bubble-Up: DSA-Project (5d/w9=0.556) floats to root [0]");

        Assignment first = heap.extractMin();
        Assignment second = heap.extractMin();
        Assignment third = heap.extractMin();
        check(first.getCode().equals("DSA-Project") && second.getCode().equals("ENG-Paper") && third.getCode().equals("ETH-Post"),
                "Min-Heap Trickle-Down (Heapify) extracts in exact priority order");

        // 2. Undo Stack (LIFO)
        UndoStack stack = new UndoStack();
        stack.push(discussion, "DELETED");
        stack.push(paper, "COMPLETED");
        check(stack.pop().getAssignment().getCode().equals("ENG-Paper"),
                "Undo Stack LIFO Pop restores most recent item first (ENG-Paper)");
        check(stack.pop().getAssignment().getCode().equals("ETH-Post"),
                "Undo Stack LIFO Pop restores prior item next (ETH-Post)");
        check(stack.isEmpty(), "Undo Stack is empty after popping all frames");

        // 3. Schedule Conflict Checker (Sorted Intervals + Binary Search)
        ScheduleConflictChecker sched = new ScheduleConflictChecker();
        ScheduleBlock diffEq = new ScheduleBlock("1", "Differential Equations", "MATH202", "Monday",
                13 * 60, 14 * 60 + 30, "CLASS", "ENG-204");
        ScheduleBlock morning = new ScheduleBlock("2", "DSA Lecture", "CS201", "Monday",
                9 * 60, 10 * 60 + 30, "CLASS", "CS-302");
        check(!sched.addBlock(diffEq).hasConflict(), "Binary Search books 13:00-14:30 cleanly");
        check(!sched.addBlock(morning).hasConflict(), "Binary Search inserts 09:00-10:30 before 13:00 in sorted order");
        check(sched.getBlocksByDay("Monday").get(0).getId().equals("2"), "Daily array stays sorted ascending by startMinutes");

        ScheduleBlock overlapStudy = new ScheduleBlock("3", "3-Hour Study Block", "MATH202", "Monday",
                13 * 60 + 30, 16 * 60 + 30, "STUDY", "");
        ScheduleConflictChecker.CheckResult conflictRes = sched.addBlock(overlapStudy);
        check(conflictRes.hasConflict() && conflictRes.getConflictingBlock().getId().equals("1"),
                "Binary Search detects overlapping 13:30-16:30 study block against 13:00-14:30 class");

        ScheduleBlock adjacentStudy = new ScheduleBlock("4", "Adjacent Study Block", "MATH202", "Monday",
                14 * 60 + 30, 17 * 60 + 30, "STUDY", "");
        check(!sched.addBlock(adjacentStudy).hasConflict(),
                "Binary Search allows exact back-to-back slot 14:30-17:30 without false conflict");

        // 4. Custom Hash Table (ASCII + Modulo + Separate Chaining)
        CustomHashTable table = new CustomHashTable(101);
        table.put(project);
        table.put(paper);
        CustomHashTable.LookupResult lookup = table.get("dsa-project");
        check(lookup.getAssignment() != null && lookup.getAssignment().getCode().equals("DSA-Project"),
                "Custom ASCII Hash Table retrieves DSA-Project in O(1) case-insensitively");
        check(lookup.getHashInfo().getBucketIndex() >= 0 && lookup.getHashInfo().getBucketIndex() < 101,
                "Custom Hash index is within [0, 100]");

        CustomHashTable smallTable = new CustomHashTable(7); // force chaining collisions
        smallTable.put(discussion);
        smallTable.put(paper);
        smallTable.put(project);
        check(smallTable.get("ENG-Paper").getAssignment() != null && smallTable.get("ETH-Post").getAssignment() != null,
                "Separate Chaining resolves hash collisions cleanly");

        // 5. Curriculum DAG & DFS Topological Sort
        CurriculumGraph dag = new CurriculumGraph();
        dag.addCourse("ALG", "Algebra", true);
        dag.addCourse("CALC1", "Calculus 1", false);
        dag.addCourse("CALC2", "Calculus 2", false);
        dag.addCourse("DEQ", "Differential Equations", false);
        check(dag.addPrerequisite("ALG", "CALC1"), "DAG links ALG -> CALC1");
        check(dag.addPrerequisite("CALC1", "CALC2"), "DAG links CALC1 -> CALC2");
        check(dag.addPrerequisite("CALC2", "DEQ"), "DAG links CALC2 -> DEQ");
        check(!dag.addPrerequisite("DEQ", "ALG"), "DAG cycle protection rejects circular edge DEQ -> ALG");

        CurriculumGraph.TopoResult topo = dag.topologicalSortDFS();
        List<String> order = topo.getOrderedCodes();
        check(!topo.hasCycle()
                && order.indexOf("ALG") < order.indexOf("CALC1")
                && order.indexOf("CALC1") < order.indexOf("CALC2")
                && order.indexOf("CALC2") < order.indexOf("DEQ"),
                "DFS Topological Sort outputs exact prerequisite sequence: " + order);

        // 6. Someday Backlog (FIFO Queue)
        BacklogQueue queue = new BacklogQueue();
        queue.enqueue(new BacklogItem("q1", "Organize desk", "Workspace", 1));
        queue.enqueue(new BacklogItem("q2", "Clean up Google Drive", "Digital", 2));
        check(queue.dequeue().getTitle().equals("Organize desk"), "FIFO Queue dequeues first item added first");
        check(queue.dequeue().getTitle().equals("Clean up Google Drive"), "FIFO Queue dequeues second item next");
        check(queue.isEmpty(), "FIFO Queue empty after serving all tasks");

        // 7. Persistence & Account Sign-In Recall (Personal Info, Student Number, Animal Figure / Photo)
        Path tempFile = Files.createTempFile("planner-test-", ".json");
        try {
            PlannerState state1 = new PlannerState(tempFile);
            Map<String, Object> profilePayload = new LinkedHashMap<>();
            profilePayload.put("name", "Alex Rivera");
            profilePayload.put("studentNumber", "2026-00142");
            profilePayload.put("program", "BS Computer Science");
            profilePayload.put("yearLevel", "2nd Year");
            profilePayload.put("email", "alex@university.edu");
            profilePayload.put("bio", "Build clean DSA projects");
            profilePayload.put("avatarType", "animal");
            profilePayload.put("avatarAnimal", "owl");
            state1.signIn(profilePayload);
            state1.saveSemesterAndCompleteScheduleStep("1st Semester 2026-2027", false);
            state1.completeOnboarding();
            state1.removeAssignment("ETH-Post", "DELETED");

            PlannerState state2 = new PlannerState(tempFile);
            Map<String, Object> snap = state2.buildFullSnapshot();
            @SuppressWarnings("unchecked")
            Map<String, Object> prof = (Map<String, Object>) snap.get("profile");
            @SuppressWarnings("unchecked")
            Map<String, Object> undoSnap = (Map<String, Object>) snap.get("undoStack");

            check("Alex Rivera".equals(prof.get("name"))
                    && "2026-00142".equals(prof.get("studentNumber"))
                    && "BS Computer Science".equals(prof.get("program"))
                    && "2nd Year".equals(prof.get("yearLevel"))
                    && "alex@university.edu".equals(prof.get("email"))
                    && "animal".equals(prof.get("avatarType"))
                    && "owl".equals(prof.get("avatarAnimal"))
                    && Boolean.TRUE.equals(prof.get("loggedIn"))
                    && Boolean.TRUE.equals(prof.get("onboardingCompleted")),
                    "Persistence remembers signed-in student profile, student number, and animal figure across restart");

            Map<String, Object> updatePayload = new LinkedHashMap<>();
            updatePayload.put("name", "Alex Rivera");
            updatePayload.put("studentNumber", "2026-00142");
            updatePayload.put("avatarType", "photo");
            updatePayload.put("avatarPhoto", "data:image/jpeg;base64,/9j/4AAQSkZJRg==");
            state2.updateProfile(updatePayload);

            PlannerState state3 = new PlannerState(tempFile);
            @SuppressWarnings("unchecked")
            Map<String, Object> prof3 = (Map<String, Object>) state3.buildFullSnapshot().get("profile");
            check("photo".equals(prof3.get("avatarType"))
                    && "data:image/jpeg;base64,/9j/4AAQSkZJRg==".equals(prof3.get("avatarPhoto")),
                    "Persistence remembers updated profile photo across restart");

            check(Integer.valueOf(1).equals(undoSnap.get("size")),
                    "Persistence preserves Undo Stack across restart");
        } finally {
            Files.deleteIfExists(tempFile);
        }

        System.out.println("=== ALL " + passed + " TESTS PASSED SUCCESSFULLY ===");
    }
}
