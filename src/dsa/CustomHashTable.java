package dsa;

import model.Assignment;
import java.util.ArrayList;
import java.util.List;

/**
 * MODULE 4: SUBJECT & ASSIGNMENT LOOKUP — Custom Hash Table with ASCII + Modulo Hashing.
 *
 * Implements a Hash Table from scratch using:
 *   1. Custom Polynomial Rolling ASCII Hash Function:
 *      hash = (hash * 31 + ascii(char)) % capacity
 *   2. Separate Chaining (LinkedList buckets) for collision resolution.
 *   3. O(1) average-case lookup, insertion, and deletion by assignment code (e.g. "DSA-Project").
 */
public class CustomHashTable {

    public static class HashComputation {
        private final String normalizedKey;
        private final int bucketIndex;
        private final int capacity;
        private final long rawHash;
        private final String formulaBreakdown;

        public HashComputation(String normalizedKey, int bucketIndex, int capacity,
                               long rawHash, String formulaBreakdown) {
            this.normalizedKey = normalizedKey;
            this.bucketIndex = bucketIndex;
            this.capacity = capacity;
            this.rawHash = rawHash;
            this.formulaBreakdown = formulaBreakdown;
        }

        public String getNormalizedKey() { return normalizedKey; }
        public int getBucketIndex() { return bucketIndex; }
        public int getCapacity() { return capacity; }
        public long getRawHash() { return rawHash; }
        public String getFormulaBreakdown() { return formulaBreakdown; }
    }

    public static class LookupResult {
        private final Assignment assignment;
        private final HashComputation hashInfo;
        private final int probesInBucket;
        private final List<String> trace;

        public LookupResult(Assignment assignment, HashComputation hashInfo,
                            int probesInBucket, List<String> trace) {
            this.assignment = assignment;
            this.hashInfo = hashInfo;
            this.probesInBucket = probesInBucket;
            this.trace = trace;
        }

        public Assignment getAssignment() { return assignment; }
        public HashComputation getHashInfo() { return hashInfo; }
        public int getProbesInBucket() { return probesInBucket; }
        public List<String> getTrace() { return trace; }
    }

    private static class Entry {
        final String key; // normalized uppercase code
        Assignment value;
        Entry next;

        Entry(String key, Assignment value, Entry next) {
            this.key = key;
            this.value = value;
            this.next = next;
        }
    }

    public static class BucketView {
        private final int index;
        private final List<String> codes;

        public BucketView(int index, List<String> codes) {
            this.index = index;
            this.codes = codes;
        }

        public int getIndex() { return index; }
        public List<String> getCodes() { return codes; }
    }

    private final Entry[] buckets;
    private final int capacity;
    private int size;
    private final List<String> lastTrace = new ArrayList<>();

    /**
     * Prime bucket capacity (101) minimizes modulo clustering collisions.
     */
    public CustomHashTable() {
        this(101);
    }

    public CustomHashTable(int capacity) {
        this.capacity = Math.max(7, capacity);
        this.buckets = new Entry[this.capacity];
        this.size = 0;
    }

    /**
     * Custom ASCII + Polynomial Modulo Hash Function.
     * Converts each character into its ASCII integer value, applies base-31
     * polynomial accumulation, and maps to [0, capacity - 1] via modulo arithmetic.
     */
    public HashComputation computeHash(String rawKey) {
        String key = normalizeKey(rawKey);
        long rawHash = 0;
        StringBuilder breakdown = new StringBuilder();

        for (int i = 0; i < key.length(); i++) {
            char c = key.charAt(i);
            int ascii = (int) c;
            rawHash = rawHash * 31L + ascii;
            if (i > 0) breakdown.append(" -> ");
            breakdown.append("'").append(c).append("'(").append(ascii).append(")");
        }

        int bucketIndex = (int) (Math.abs(rawHash) % capacity);
        String summary = String.format(
                "ASCII Chain: [%s] | Raw Hash = %d | %d mod %d = Bucket Index %d",
                breakdown, rawHash, Math.abs(rawHash), capacity, bucketIndex
        );
        return new HashComputation(key, bucketIndex, capacity, rawHash, summary);
    }

    public HashComputation put(Assignment assignment) {
        lastTrace.clear();
        HashComputation hc = computeHash(assignment.getCode());
        int idx = hc.getBucketIndex();

        Entry curr = buckets[idx];
        while (curr != null) {
            if (curr.key.equals(hc.getNormalizedKey())) {
                curr.value = assignment;
                lastTrace.add("HASH PUT (Update): " + hc.getFormulaBreakdown());
                return hc;
            }
            curr = curr.next;
        }

        buckets[idx] = new Entry(hc.getNormalizedKey(), assignment, buckets[idx]);
        size++;
        lastTrace.add("HASH PUT (O(1) Insert): " + hc.getFormulaBreakdown());
        return hc;
    }

    public LookupResult get(String code) {
        List<String> trace = new ArrayList<>();
        HashComputation hc = computeHash(code);
        trace.add("CUSTOM HASH LOOKUP for \"" + code + "\" (Normalized: \"" + hc.getNormalizedKey() + "\")");
        trace.add("  " + hc.getFormulaBreakdown());

        int idx = hc.getBucketIndex();
        Entry curr = buckets[idx];
        int probes = 0;

        while (curr != null) {
            probes++;
            if (curr.key.equals(hc.getNormalizedKey())) {
                trace.add(String.format(
                        "  HIT at Bucket[%d] in %d probe(s) -> Found \"%s\" (O(1) Constant Time!).",
                        idx, probes, curr.value.getTitle()
                ));
                updateLastTrace(trace);
                return new LookupResult(curr.value, hc, probes, trace);
            }
            curr = curr.next;
        }

        trace.add(String.format("  MISS at Bucket[%d] after %d probe(s) -> No assignment matches \"%s\".",
                idx, probes, code));
        updateLastTrace(trace);
        return new LookupResult(null, hc, probes, trace);
    }

    public Assignment remove(String code) {
        HashComputation hc = computeHash(code);
        int idx = hc.getBucketIndex();

        Entry curr = buckets[idx];
        Entry prev = null;
        while (curr != null) {
            if (curr.key.equals(hc.getNormalizedKey())) {
                if (prev == null) {
                    buckets[idx] = curr.next;
                } else {
                    prev.next = curr.next;
                }
                size--;
                return curr.value;
            }
            prev = curr;
            curr = curr.next;
        }
        return null;
    }

    public boolean containsKey(String code) {
        return get(code).getAssignment() != null;
    }

    public int size() { return size; }
    public int capacity() { return capacity; }

    /**
     * Returns all non-empty buckets so Defense Mode can visualize exact array indices.
     */
    public List<BucketView> getOccupiedBuckets() {
        List<BucketView> views = new ArrayList<>();
        for (int i = 0; i < capacity; i++) {
            if (buckets[i] != null) {
                List<String> codes = new ArrayList<>();
                Entry curr = buckets[i];
                while (curr != null) {
                    codes.add(curr.value.getCode());
                    curr = curr.next;
                }
                views.add(new BucketView(i, codes));
            }
        }
        return views;
    }

    public List<String> getLastTrace() {
        return new ArrayList<>(lastTrace);
    }

    private void updateLastTrace(List<String> trace) {
        lastTrace.clear();
        lastTrace.addAll(trace);
    }

    public static String normalizeKey(String rawKey) {
        return rawKey == null ? "" : rawKey.trim().toUpperCase();
    }

    public void clear() {
        for (int i = 0; i < capacity; i++) buckets[i] = null;
        size = 0;
        lastTrace.clear();
    }
}
