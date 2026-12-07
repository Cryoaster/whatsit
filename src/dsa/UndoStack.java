package dsa;

import model.Assignment;
import java.util.ArrayList;
import java.util.List;

/**
 * MODULE 2: THE "UNDO" ACTION — Custom LIFO Stack (Linked-Node Implementation).
 *
 * Every time an assignment is completed or deleted, it is pushed onto the top of
 * the stack in O(1) time. Clicking "Undo" pops the most recently removed task in
 * O(1) time (Last-In, First-Out) and restores it to the active planner.
 */
public class UndoStack {

    public static class UndoRecord {
        private final Assignment assignment;
        private final String actionType; // "COMPLETED" or "DELETED"
        private final long timestamp;

        public UndoRecord(Assignment assignment, String actionType, long timestamp) {
            this.assignment = assignment;
            this.actionType = actionType;
            this.timestamp = timestamp;
        }

        public Assignment getAssignment() { return assignment; }
        public String getActionType() { return actionType; }
        public long getTimestamp() { return timestamp; }
    }

    private static class Node {
        UndoRecord data;
        Node next;

        Node(UndoRecord data, Node next) {
            this.data = data;
            this.next = next;
        }
    }

    private Node top;
    private int size;
    private final List<String> lastTrace = new ArrayList<>();

    public UndoStack() {
        this.top = null;
        this.size = 0;
    }

    /**
     * O(1) LIFO push onto the top of the stack.
     */
    public List<String> push(Assignment assignment, String actionType) {
        lastTrace.clear();
        UndoRecord record = new UndoRecord(assignment, actionType, System.currentTimeMillis());
        top = new Node(record, top);
        size++;

        lastTrace.add(String.format(
                "STACK PUSH (O(1)): [%s] (%s) pushed onto TOP. Stack height = %d.",
                assignment.getCode(), actionType, size
        ));
        return new ArrayList<>(lastTrace);
    }

    /**
     * O(1) LIFO pop from the top of the stack to revert the most recent action.
     */
    public UndoRecord pop() {
        lastTrace.clear();
        if (top == null) {
            lastTrace.add("STACK POP: Stack is empty — nothing to undo.");
            return null;
        }

        UndoRecord popped = top.data;
        top = top.next;
        size--;

        lastTrace.add(String.format(
                "STACK POP (O(1) LIFO): Restored [%s] (previously %s). Remaining stack height = %d.",
                popped.getAssignment().getCode(), popped.getActionType(), size
        ));
        return popped;
    }

    public UndoRecord peek() {
        return top == null ? null : top.data;
    }

    public int size() { return size; }
    public boolean isEmpty() { return size == 0; }

    /**
     * Returns snapshot from TOP to BOTTOM for UI display.
     */
    public List<UndoRecord> getSnapshotTopToBottom() {
        List<UndoRecord> list = new ArrayList<>(size);
        Node curr = top;
        while (curr != null) {
            list.add(curr.data);
            curr = curr.next;
        }
        return list;
    }

    public List<String> getLastTrace() {
        return new ArrayList<>(lastTrace);
    }

    public void clear() {
        top = null;
        size = 0;
        lastTrace.clear();
    }
}
