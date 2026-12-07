package dsa;

import model.ScheduleBlock;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * MODULE 3: SCHEDULE CONFLICT CHECKER — Sorted Arrays & Binary Search.
 *
 * Each day of the week maintains its ScheduleBlocks in strictly sorted ascending
 * order of startMinutes. When adding a new study session or class, Binary Search
 * locates the insertion index in O(log n) time and checks ONLY the immediate
 * predecessor (idx - 1) and successor (idx) intervals for overlap — avoiding an
 * O(n) scan across the entire semester's calendar!
 */
public class ScheduleConflictChecker {

    public static final String[] DAYS_ORDER = {
            "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"
    };

    public static class CheckResult {
        private final boolean conflict;
        private final ScheduleBlock conflictingBlock;
        private final int insertionIndex;
        private final List<String> trace;

        public CheckResult(boolean conflict, ScheduleBlock conflictingBlock, int insertionIndex, List<String> trace) {
            this.conflict = conflict;
            this.conflictingBlock = conflictingBlock;
            this.insertionIndex = insertionIndex;
            this.trace = trace;
        }

        public boolean hasConflict() { return conflict; }
        public ScheduleBlock getConflictingBlock() { return conflictingBlock; }
        public int getInsertionIndex() { return insertionIndex; }
        public List<String> getTrace() { return trace; }
    }

    private final Map<String, List<ScheduleBlock>> sortedByDay = new LinkedHashMap<>();
    private final List<String> lastTrace = new ArrayList<>();

    public ScheduleConflictChecker() {
        for (String day : DAYS_ORDER) {
            sortedByDay.put(day, new ArrayList<>());
        }
    }

    /**
     * Runs Binary Search on the target day's sorted schedule array in O(log n) time
     * to check whether candidate overlaps with any existing class or study block.
     */
    public CheckResult checkConflict(ScheduleBlock candidate) {
        List<String> trace = new ArrayList<>();
        String day = candidate.getDayOfWeek();
        List<ScheduleBlock> dayBlocks = sortedByDay.get(day);

        int n = dayBlocks.size();
        trace.add(String.format(
                "BINARY SEARCH on %s (%d sorted intervals) for [%s: %s]",
                day, n, candidate.getTitle(), candidate.getTimeRangeLabel()
        ));

        if (n == 0) {
            trace.add("Day schedule is empty -> Insertion index = 0. NO CONFLICT.");
            updateLastTrace(trace);
            return new CheckResult(false, null, 0, trace);
        }

        // Standard lower-bound Binary Search for first block with startMinutes >= candidate.startMinutes
        int low = 0;
        int high = n - 1;
        int insertIdx = n;
        int step = 1;

        while (low <= high) {
            int mid = low + (high - low) / 2;
            ScheduleBlock midBlock = dayBlocks.get(mid);
            trace.add(String.format(
                    "  Step %d: low=%d, mid=%d, high=%d | Comparing candidate start (%s) vs mid[%d] '%s' (%s)",
                    step++, low, mid, high,
                    candidate.getStartTimeStr(), mid, midBlock.getTitle(), midBlock.getTimeRangeLabel()
            ));

            if (midBlock.getStartMinutes() >= candidate.getStartMinutes()) {
                insertIdx = mid;
                high = mid - 1;
            } else {
                low = mid + 1;
            }
        }

        trace.add(String.format(
                "Binary Search converged at insertion index %d in %d step(s) (O(log n)). Checking neighbors...",
                insertIdx, step - 1
        ));

        // Because non-overlapping intervals are sorted by startMinutes, they are ALSO sorted by endMinutes.
        // Therefore, we only need to check the immediate predecessor (insertIdx - 1) and successor (insertIdx)!
        if (insertIdx > 0) {
            ScheduleBlock prev = dayBlocks.get(insertIdx - 1);
            trace.add(String.format(
                    "  Check predecessor [%d]: '%s' (%s) -> prev.end(%s) > candidate.start(%s)? %s",
                    insertIdx - 1, prev.getTitle(), prev.getTimeRangeLabel(),
                    prev.getEndTimeStr(), candidate.getStartTimeStr(),
                    prev.overlapsWith(candidate) ? "OVERLAP!" : "Safe"
            ));
            if (prev.overlapsWith(candidate)) {
                trace.add("CONFLICT DETECTED with predecessor block '" + prev.getTitle() + "'!");
                updateLastTrace(trace);
                return new CheckResult(true, prev, insertIdx, trace);
            }
        }

        if (insertIdx < n) {
            ScheduleBlock next = dayBlocks.get(insertIdx);
            trace.add(String.format(
                    "  Check successor [%d]: '%s' (%s) -> candidate.end(%s) > next.start(%s)? %s",
                    insertIdx, next.getTitle(), next.getTimeRangeLabel(),
                    candidate.getEndTimeStr(), next.getStartTimeStr(),
                    next.overlapsWith(candidate) ? "OVERLAP!" : "Safe"
            ));
            if (next.overlapsWith(candidate)) {
                trace.add("CONFLICT DETECTED with successor block '" + next.getTitle() + "'!");
                updateLastTrace(trace);
                return new CheckResult(true, next, insertIdx, trace);
            }
        }

        trace.add("NO CONFLICT! Slot is clear and ready for sorted insertion at index " + insertIdx + ".");
        updateLastTrace(trace);
        return new CheckResult(false, null, insertIdx, trace);
    }

    /**
     * Validates with Binary Search and inserts into the sorted day array if no conflict exists.
     */
    public CheckResult addBlock(ScheduleBlock block) {
        if (block.getEndMinutes() <= block.getStartMinutes()) {
            throw new IllegalArgumentException("End time must be after start time.");
        }
        CheckResult res = checkConflict(block);
        if (!res.hasConflict()) {
            sortedByDay.get(block.getDayOfWeek()).add(res.getInsertionIndex(), block);
        }
        return res;
    }

    public boolean removeBlock(String id) {
        for (List<ScheduleBlock> list : sortedByDay.values()) {
            for (int i = 0; i < list.size(); i++) {
                if (list.get(i).getId().equals(id)) {
                    list.remove(i);
                    return true;
                }
            }
        }
        return false;
    }

    public List<ScheduleBlock> getAllBlocks() {
        List<ScheduleBlock> all = new ArrayList<>();
        for (String day : DAYS_ORDER) {
            all.addAll(sortedByDay.get(day));
        }
        return all;
    }

    public List<ScheduleBlock> getBlocksByDay(String day) {
        String normalized = ScheduleBlock.normalizeDay(day);
        return new ArrayList<>(sortedByDay.get(normalized));
    }

    public List<String> getLastTrace() {
        return new ArrayList<>(lastTrace);
    }

    private void updateLastTrace(List<String> trace) {
        lastTrace.clear();
        lastTrace.addAll(trace);
    }

    public void clear() {
        for (List<ScheduleBlock> list : sortedByDay.values()) {
            list.clear();
        }
        lastTrace.clear();
    }
}
