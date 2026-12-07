package dsa;

import model.BacklogItem;
import java.util.ArrayList;
import java.util.List;

/**
 * MODULE 6: THE "SOMEDAY" BACKLOG — Custom FIFO Queue (Linked-Node Implementation).
 *
 * Stores low-priority tasks ("Organize desk", "Clean up Google Drive folders") in
 * strict First-In, First-Out order. Both enqueue (rear) and dequeue (front) execute
 * in O(1) constant time via dedicated head and tail pointers.
 */
public class BacklogQueue {

    private static class Node {
        BacklogItem data;
        Node next;

        Node(BacklogItem data) {
            this.data = data;
        }
    }

    private Node front; // Head: next item to be dequeued
    private Node rear;  // Tail: newest item enqueued here
    private int size;
    private final List<String> lastTrace = new ArrayList<>();

    public BacklogQueue() {
        this.front = null;
        this.rear = null;
        this.size = 0;
    }

    /**
     * O(1) FIFO Enqueue at the rear of the queue.
     */
    public List<String> enqueue(BacklogItem item) {
        lastTrace.clear();
        Node newNode = new Node(item);
        if (rear == null) {
            front = newNode;
            rear = newNode;
        } else {
            rear.next = newNode;
            rear = newNode;
        }
        size++;

        lastTrace.add(String.format(
                "QUEUE ENQUEUE (O(1) FIFO): Added \"%s\" to REAR of line. Front is \"%s\" | Queue length = %d.",
                item.getTitle(), front.data.getTitle(), size
        ));
        return new ArrayList<>(lastTrace);
    }

    /**
     * O(1) FIFO Dequeue from the front of the queue.
     */
    public BacklogItem dequeue() {
        lastTrace.clear();
        if (front == null) {
            lastTrace.add("QUEUE DEQUEUE: Someday Backlog is empty.");
            return null;
        }

        BacklogItem served = front.data;
        front = front.next;
        if (front == null) {
            rear = null;
        }
        size--;

        lastTrace.add(String.format(
                "QUEUE DEQUEUE (O(1) FIFO): Pulled \"%s\" from FRONT of line. Next up: %s | Remaining = %d.",
                served.getTitle(),
                (front != null ? "\"" + front.data.getTitle() + "\"" : "(none)"),
                size
        ));
        return served;
    }

    public BacklogItem peek() {
        return front == null ? null : front.data;
    }

    public int size() { return size; }
    public boolean isEmpty() { return size == 0; }

    public List<BacklogItem> getSnapshotFrontToRear() {
        List<BacklogItem> items = new ArrayList<>(size);
        Node curr = front;
        while (curr != null) {
            items.add(curr.data);
            curr = curr.next;
        }
        return items;
    }

    public List<String> getLastTrace() {
        return new ArrayList<>(lastTrace);
    }

    public void clear() {
        front = null;
        rear = null;
        size = 0;
        lastTrace.clear();
    }
}
