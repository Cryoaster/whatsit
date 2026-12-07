package dsa;

import model.Assignment;
import java.util.ArrayList;
import java.util.List;

/**
 * MODULE 1: DEADLINE TRIAGE — Custom Array-Based Binary Min-Heap (Priority Queue).
 *
 * Core Operations & Time Complexities:
 *   - peek()       : O(1)     -> Always serves the most urgent assignment at root index 0.
 *   - insert()     : O(log n) -> Appends to bottom of tree and runs Bubble-Up (Sift-Up).
 *   - extractMin() : O(log n) -> Removes root, moves last leaf to root, runs Trickle-Down (Heapify).
 *   - removeByCode : O(n) lookup + O(log n) re-heapify.
 *
 * Priority Score = max(0.25, daysUntilDue) / weight. Lower score = higher urgency.
 */
public class MinHeap {
    private Assignment[] heap;
    private int size;
    private final List<String> lastTrace = new ArrayList<>();

    public MinHeap() {
        this(16);
    }

    public MinHeap(int initialCapacity) {
        this.heap = new Assignment[Math.max(4, initialCapacity)];
        this.size = 0;
    }

    public int size() { return size; }
    public boolean isEmpty() { return size == 0; }

    /**
     * O(1) constant-time access to the most critical task at index 0.
     */
    public Assignment peek() {
        return size == 0 ? null : heap[0];
    }

    /**
     * Inserts a task at the bottom leaf of the binary tree and restores the
     * Min-Heap invariant via Bubble-Up in O(log n) time.
     */
    public List<String> insert(Assignment task) {
        lastTrace.clear();
        ensureCapacity();

        int currentIndex = size;
        heap[currentIndex] = task;
        size++;

        lastTrace.add(String.format(
                "INSERT [%s] (Score=%.3f, Days=%d, Weight=%d) placed at leaf index %d.",
                task.getCode(), task.getPriorityScore(), task.getDaysUntilDue(), task.getWeight(), currentIndex
        ));

        bubbleUp(currentIndex);
        lastTrace.add(String.format(
                "HEAP INVARIANT RESTORED: Root [0] is now [%s] (Score=%.3f) | Complexity: O(log %d).",
                heap[0].getCode(), heap[0].getPriorityScore(), size
        ));
        return new ArrayList<>(lastTrace);
    }

    /**
     * Removes and returns the root (highest-urgency task), then runs Trickle-Down
     * (Heapify) in O(log n) time.
     */
    public Assignment extractMin() {
        lastTrace.clear();
        if (size == 0) {
            lastTrace.add("EXTRACT_MIN: Heap is empty.");
            return null;
        }

        Assignment root = heap[0];
        lastTrace.add(String.format(
                "EXTRACT_MIN: Popped root [0] -> [%s] (Score=%.3f).",
                root.getCode(), root.getPriorityScore()
        ));

        size--;
        if (size > 0) {
            heap[0] = heap[size];
            heap[size] = null;
            lastTrace.add(String.format(
                    "Moved last leaf [%s] (Score=%.3f) to root index 0. Running Trickle-Down (Heapify)...",
                    heap[0].getCode(), heap[0].getPriorityScore()
            ));
            trickleDown(0);
        } else {
            heap[0] = null;
            lastTrace.add("Heap is now empty.");
        }
        return root;
    }

    /**
     * Removes a specific assignment by its unique code and restores the heap property
     * by running either Bubble-Up or Trickle-Down from the replaced index.
     */
    public Assignment removeByCode(String code) {
        lastTrace.clear();
        if (code == null || size == 0) return null;

        int targetIdx = -1;
        for (int i = 0; i < size; i++) {
            if (heap[i].getCode().equalsIgnoreCase(code.trim())) {
                targetIdx = i;
                break;
            }
        }
        if (targetIdx == -1) return null;

        Assignment removed = heap[targetIdx];
        lastTrace.add(String.format(
                "REMOVE [%s] (Score=%.3f) from heap index %d.",
                removed.getCode(), removed.getPriorityScore(), targetIdx
        ));

        size--;
        if (targetIdx == size) {
            heap[size] = null;
            lastTrace.add("Removed node was the last leaf; heap invariant remains intact.");
            return removed;
        }

        heap[targetIdx] = heap[size];
        heap[size] = null;
        lastTrace.add(String.format(
                "Moved last leaf [%s] (Score=%.3f) into index %d and re-heapifying...",
                heap[targetIdx].getCode(), heap[targetIdx].getPriorityScore(), targetIdx
        ));

        int parentIdx = (targetIdx - 1) / 2;
        if (targetIdx > 0 && isHigherPriority(heap[targetIdx], heap[parentIdx])) {
            bubbleUp(targetIdx);
        } else {
            trickleDown(targetIdx);
        }
        return removed;
    }

    /**
     * Bubble-Up (Sift-Up): compares node with its parent at (i - 1) / 2 and swaps
     * upward until the parent is more urgent or the root is reached.
     */
    private void bubbleUp(int index) {
        while (index > 0) {
            int parentIndex = (index - 1) / 2;
            Assignment current = heap[index];
            Assignment parent = heap[parentIndex];

            if (isHigherPriority(current, parent)) {
                lastTrace.add(String.format(
                        "  BUBBLE-UP SWAP: child[%d] %s (%.3f) < parent[%d] %s (%.3f) -> SWAPPED!",
                        index, current.getCode(), current.getPriorityScore(),
                        parentIndex, parent.getCode(), parent.getPriorityScore()
                ));
                swap(index, parentIndex);
                index = parentIndex;
            } else {
                lastTrace.add(String.format(
                        "  BUBBLE-UP STOP: child[%d] %s (%.3f) >= parent[%d] %s (%.3f).",
                        index, current.getCode(), current.getPriorityScore(),
                        parentIndex, parent.getCode(), parent.getPriorityScore()
                ));
                break;
            }
        }
    }

    /**
     * Trickle-Down (Heapify): compares node with left (2i+1) and right (2i+2) children,
     * swapping with the smallest child until the Min-Heap property is satisfied.
     */
    private void trickleDown(int index) {
        while (true) {
            int left = 2 * index + 1;
            int right = 2 * index + 2;
            int smallest = index;

            if (left < size && isHigherPriority(heap[left], heap[smallest])) {
                smallest = left;
            }
            if (right < size && isHigherPriority(heap[right], heap[smallest])) {
                smallest = right;
            }

            if (smallest != index) {
                lastTrace.add(String.format(
                        "  TRICKLE-DOWN SWAP: parent[%d] %s (%.3f) > child[%d] %s (%.3f) -> SWAPPED!",
                        index, heap[index].getCode(), heap[index].getPriorityScore(),
                        smallest, heap[smallest].getCode(), heap[smallest].getPriorityScore()
                ));
                swap(index, smallest);
                index = smallest;
            } else {
                lastTrace.add(String.format(
                        "  TRICKLE-DOWN STOP: node[%d] %s (%.3f) satisfies Min-Heap invariant.",
                        index, heap[index].getCode(), heap[index].getPriorityScore()
                ));
                break;
            }
        }
    }

    private boolean isHigherPriority(Assignment a, Assignment b) {
        double scoreA = a.getPriorityScore();
        double scoreB = b.getPriorityScore();
        if (Math.abs(scoreA - scoreB) > 1e-9) {
            return scoreA < scoreB;
        }
        // Tie-breaker: heavier task floats higher, then fewer days until due
        if (a.getWeight() != b.getWeight()) {
            return a.getWeight() > b.getWeight();
        }
        return a.getDaysUntilDue() < b.getDaysUntilDue();
    }

    private void swap(int i, int j) {
        Assignment temp = heap[i];
        heap[i] = heap[j];
        heap[j] = temp;
    }

    private void ensureCapacity() {
        if (size >= heap.length) {
            Assignment[] expanded = new Assignment[heap.length * 2];
            System.arraycopy(heap, 0, expanded, 0, size);
            heap = expanded;
        }
    }

    /**
     * Returns raw internal heap array (level-order tree layout) for Defense Mode visualization.
     */
    public List<Assignment> getHeapArraySnapshot() {
        List<Assignment> snapshot = new ArrayList<>(size);
        for (int i = 0; i < size; i++) {
            snapshot.add(heap[i]);
        }
        return snapshot;
    }

    /**
     * Returns tasks in exact urgency order (non-destructive copy extract) for the "Up Next" list.
     */
    public List<Assignment> getSortedTasks() {
        MinHeap copy = new MinHeap(Math.max(4, size));
        for (int i = 0; i < size; i++) {
            copy.heap[i] = this.heap[i];
        }
        copy.size = this.size;

        List<Assignment> ordered = new ArrayList<>(size);
        while (!copy.isEmpty()) {
            ordered.add(copy.extractMin());
        }
        return ordered;
    }

    public List<String> getLastTrace() {
        return new ArrayList<>(lastTrace);
    }

    public void clear() {
        for (int i = 0; i < size; i++) heap[i] = null;
        size = 0;
        lastTrace.clear();
    }
}
