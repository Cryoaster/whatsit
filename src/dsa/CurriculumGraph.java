package dsa;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * MODULE 5: CURRICULUM / PREREQUISITE ROADMAP — Directed Acyclic Graph (DAG) & DFS Topological Sort.
 *
 * Models subjects as vertices and prerequisite relationships as directed edges:
 *   Prerequisite (u) ---> Unlocked Subject (v)
 *   Example: Algebra -> Calculus 1 -> Calculus 2 -> Differential Equations
 *
 * Uses Depth-First Search (DFS) with a custom post-order Stack to produce the exact
 * chronological order in which subjects must be taken in O(V + E) time, while also
 * performing 3-color cycle detection to guarantee the graph remains a valid DAG.
 */
public class CurriculumGraph {

    public static class CourseNode {
        private final String code;
        private final String name;
        private boolean passed;

        public CourseNode(String code, String name, boolean passed) {
            this.code = code.trim().toUpperCase();
            this.name = name.trim();
            this.passed = passed;
        }

        public String getCode() { return code; }
        public String getName() { return name; }
        public boolean isPassed() { return passed; }
        public void setPassed(boolean passed) { this.passed = passed; }
    }

    public static class Edge {
        private final String from; // prerequisite course code
        private final String to;   // unlocked course code

        public Edge(String from, String to) {
            this.from = from;
            this.to = to;
        }

        public String getFrom() { return from; }
        public String getTo() { return to; }
    }

    public static class TopoResult {
        private final boolean hasCycle;
        private final List<String> orderedCodes;
        private final Map<String, Integer> semesterTier; // longest-path depth (1-based term)
        private final List<String> trace;

        public TopoResult(boolean hasCycle, List<String> orderedCodes,
                          Map<String, Integer> semesterTier, List<String> trace) {
            this.hasCycle = hasCycle;
            this.orderedCodes = orderedCodes;
            this.semesterTier = semesterTier;
            this.trace = trace;
        }

        public boolean hasCycle() { return hasCycle; }
        public List<String> getOrderedCodes() { return orderedCodes; }
        public Map<String, Integer> getSemesterTier() { return semesterTier; }
        public List<String> getTrace() { return trace; }
    }

    private final Map<String, CourseNode> nodes = new LinkedHashMap<>();
    private final Map<String, Set<String>> adjList = new LinkedHashMap<>(); // prereq -> set of unlocked courses
    private final List<String> lastTrace = new ArrayList<>();

    public void addCourse(String code, String name, boolean passed) {
        String norm = code.trim().toUpperCase();
        if (norm.isEmpty()) throw new IllegalArgumentException("Course code cannot be empty.");
        nodes.put(norm, new CourseNode(norm, name == null || name.isBlank() ? norm : name, passed));
        adjList.putIfAbsent(norm, new LinkedHashSet<>());
    }

    /**
     * Adds directed prerequisite edge: prereqCode -> unlockedCode.
     * Rejects the edge if it would create a cycle (preserving DAG property).
     */
    public boolean addPrerequisite(String prereqCode, String unlockedCode) {
        String from = prereqCode.trim().toUpperCase();
        String to = unlockedCode.trim().toUpperCase();
        if (from.equals(to)) return false;
        if (!nodes.containsKey(from) || !nodes.containsKey(to)) {
            throw new IllegalArgumentException("Both courses must exist before linking prerequisite.");
        }

        Set<String> neighbors = adjList.get(from);
        if (neighbors.contains(to)) return true;

        neighbors.add(to);
        if (detectCycle()) {
            neighbors.remove(to);
            return false; // Cycle prevented!
        }
        return true;
    }

    public boolean removePrerequisite(String prereqCode, String unlockedCode) {
        String from = prereqCode.trim().toUpperCase();
        String to = unlockedCode.trim().toUpperCase();
        if (!adjList.containsKey(from)) return false;
        return adjList.get(from).remove(to);
    }

    public boolean removeCourse(String code) {
        String norm = code.trim().toUpperCase();
        if (!nodes.containsKey(norm)) return false;
        nodes.remove(norm);
        adjList.remove(norm);
        for (Set<String> neighbors : adjList.values()) {
            neighbors.remove(norm);
        }
        return true;
    }

    public boolean togglePassed(String code) {
        String norm = code.trim().toUpperCase();
        CourseNode node = nodes.get(norm);
        if (node == null) return false;
        node.setPassed(!node.isPassed());
        return true;
    }

    /**
     * Checks if all direct prerequisites of a course have been marked as passed.
     */
    public boolean isUnlocked(String code) {
        String norm = code.trim().toUpperCase();
        for (Map.Entry<String, Set<String>> entry : adjList.entrySet()) {
            if (entry.getValue().contains(norm)) {
                CourseNode prereq = nodes.get(entry.getKey());
                if (prereq != null && !prereq.isPassed()) {
                    return false;
                }
            }
        }
        return true;
    }

    public List<String> getPrerequisitesOf(String code) {
        String norm = code.trim().toUpperCase();
        List<String> prereqs = new ArrayList<>();
        for (Map.Entry<String, Set<String>> entry : adjList.entrySet()) {
            if (entry.getValue().contains(norm)) {
                prereqs.add(entry.getKey());
            }
        }
        return prereqs;
    }

    public List<String> getUnlockedBy(String code) {
        String norm = code.trim().toUpperCase();
        Set<String> unlocked = adjList.get(norm);
        return unlocked == null ? Collections.emptyList() : new ArrayList<>(unlocked);
    }

    /**
     * Executes DFS-based Topological Sort in O(V + E) time using an explicit custom stack.
     *
     * How it works:
     *   1. Dive deep via DFS along directed edges (prereq -> unlocked course).
     *   2. Once a vertex has no unvisited outgoing neighbors, PUSH it onto the stack.
     *   3. After visiting all vertices, POP the stack from top to bottom to produce
     *      the exact valid prerequisite ordering (foundations first, advanced courses last).
     */
    public TopoResult topologicalSortDFS() {
        List<String> trace = new ArrayList<>();
        trace.add(String.format("DFS TOPOLOGICAL SORT on Curriculum DAG (V=%d subjects, E=%d prerequisites) — O(V + E)",
                nodes.size(), countEdges()));

        // 0 = UNVISITED (White), 1 = VISITING (Gray / on recursion stack), 2 = VISITED (Black)
        Map<String, Integer> color = new LinkedHashMap<>();
        for (String code : nodes.keySet()) {
            color.put(code, 0);
        }

        // Custom array-backed stack for post-order DFS finishing times
        String[] dfsStack = new String[Math.max(1, nodes.size())];
        int[] stackTop = { 0 };
        boolean[] cycleFound = { false };

        for (String code : nodes.keySet()) {
            if (color.get(code) == 0) {
                trace.add("  DFS Root Start: " + code + " (" + nodes.get(code).getName() + ")");
                dfsVisit(code, color, dfsStack, stackTop, cycleFound, trace, 1);
                if (cycleFound[0]) break;
            }
        }

        List<String> ordered = new ArrayList<>();
        Map<String, Integer> tiers = new LinkedHashMap<>();

        if (cycleFound[0]) {
            trace.add("CYCLE DETECTED! Cannot topologically sort a cyclic graph.");
            updateLastTrace(trace);
            return new TopoResult(true, ordered, tiers, trace);
        }

        trace.add("POPPING DFS POST-ORDER STACK -> Exact Curriculum Roadmap:");
        StringBuilder orderSummary = new StringBuilder();
        while (stackTop[0] > 0) {
            String popped = dfsStack[--stackTop[0]];
            ordered.add(popped);
            if (orderSummary.length() > 0) orderSummary.append(" -> ");
            orderSummary.append(popped);
        }
        trace.add("  Roadmap Order: " + orderSummary);

        // Compute Semester Tier (longest prerequisite chain length + 1) using topological order
        for (String code : ordered) {
            tiers.putIfAbsent(code, 1);
            int currentTier = tiers.get(code);
            for (String next : adjList.getOrDefault(code, Collections.emptySet())) {
                int candidateTier = currentTier + 1;
                if (candidateTier > tiers.getOrDefault(next, 1)) {
                    tiers.put(next, candidateTier);
                }
            }
        }

        updateLastTrace(trace);
        return new TopoResult(false, ordered, tiers, trace);
    }

    private void dfsVisit(String u, Map<String, Integer> color, String[] stack, int[] stackTop,
                          boolean[] cycleFound, List<String> trace, int depth) {
        color.put(u, 1); // Gray (active path)
        String indent = "  ".repeat(Math.min(depth + 1, 6));

        for (String v : adjList.getOrDefault(u, Collections.emptySet())) {
            int state = color.getOrDefault(v, 0);
            if (state == 1) {
                cycleFound[0] = true;
                trace.add(indent + "BACK-EDGE DETECTED: " + u + " -> " + v + " (Cycle!)");
                return;
            }
            if (state == 0) {
                trace.add(indent + "Dive edge: " + u + " -> " + v);
                dfsVisit(v, color, stack, stackTop, cycleFound, trace, depth + 1);
                if (cycleFound[0]) return;
            }
        }

        color.put(u, 2); // Black (finished)
        stack[stackTop[0]++] = u;
        trace.add(indent + "Finished [" + u + "] -> PUSH onto DFS Stack (size=" + stackTop[0] + ")");
    }

    private boolean detectCycle() {
        Map<String, Integer> color = new LinkedHashMap<>();
        for (String code : nodes.keySet()) color.put(code, 0);
        for (String code : nodes.keySet()) {
            if (color.get(code) == 0 && hasCycleDfs(code, color)) {
                return true;
            }
        }
        return false;
    }

    private boolean hasCycleDfs(String u, Map<String, Integer> color) {
        color.put(u, 1);
        for (String v : adjList.getOrDefault(u, Collections.emptySet())) {
            int c = color.getOrDefault(v, 0);
            if (c == 1) return true;
            if (c == 0 && hasCycleDfs(v, color)) return true;
        }
        color.put(u, 2);
        return false;
    }

    public int countEdges() {
        int total = 0;
        for (Set<String> s : adjList.values()) total += s.size();
        return total;
    }

    public List<CourseNode> getAllCourses() {
        return new ArrayList<>(nodes.values());
    }

    public CourseNode getCourse(String code) {
        return nodes.get(code.trim().toUpperCase());
    }

    public List<Edge> getAllEdges() {
        List<Edge> edges = new ArrayList<>();
        for (Map.Entry<String, Set<String>> entry : adjList.entrySet()) {
            for (String target : entry.getValue()) {
                edges.add(new Edge(entry.getKey(), target));
            }
        }
        return edges;
    }

    public List<String> getLastTrace() {
        return new ArrayList<>(lastTrace);
    }

    private void updateLastTrace(List<String> trace) {
        lastTrace.clear();
        lastTrace.addAll(trace);
    }

    public void clear() {
        nodes.clear();
        adjList.clear();
        lastTrace.clear();
    }
}
