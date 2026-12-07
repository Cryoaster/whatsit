package model;

/**
 * Represents a student assignment or academic task managed by the Min-Heap
 * (Deadline Triage), Custom Hash Table (O(1) lookup), and Undo Stack (LIFO restore).
 */
public class Assignment {
    private String code;          // Unique assignment code, e.g. "DSA-Project"
    private String title;         // Descriptive title
    private String subject;       // Course/subject name
    private String instructions;  // Full instructions / notes
    private int daysUntilDue;     // Days remaining until deadline (0 = today)
    private int weight;           // Importance / effort weight (1 to 10; 10 = heaviest)
    private String dueDateLabel;  // Optional friendly due date text
    private long createdAt;

    public Assignment(String code, String title, String subject, String instructions,
                      int daysUntilDue, int weight, String dueDateLabel, long createdAt) {
        this.code = code.trim();
        this.title = title.trim();
        this.subject = subject == null ? "" : subject.trim();
        this.instructions = instructions == null ? "" : instructions.trim();
        this.daysUntilDue = Math.max(0, daysUntilDue);
        this.weight = Math.max(1, Math.min(10, weight));
        this.dueDateLabel = (dueDateLabel == null || dueDateLabel.isBlank())
                ? computeDueLabel(this.daysUntilDue)
                : dueDateLabel.trim();
        this.createdAt = createdAt > 0 ? createdAt : System.currentTimeMillis();
    }

    private static String computeDueLabel(int days) {
        if (days <= 0) return "Due Today";
        if (days == 1) return "Due Tomorrow";
        return "In " + days + " days";
    }

    /**
     * Min-Heap priority score: lower score = higher urgency (floats to root).
     * Formula: max(0.25, daysUntilDue) / weight
     * Example:
     *   - 60-page research paper (weight 10, due in 7 days) -> 7.0 / 10 = 0.70
     *   - Quick discussion post  (weight 1,  due in 1 day)  -> 1.0 / 1  = 1.00
     * Since 0.70 < 1.00, the research paper floats above the discussion post!
     */
    public double getPriorityScore() {
        double effectiveDays = (daysUntilDue == 0) ? 0.25 : (double) daysUntilDue;
        return Math.round((effectiveDays / (double) weight) * 1000.0) / 1000.0;
    }

    public String getUrgencyLevel() {
        double score = getPriorityScore();
        if (score <= 0.5) return "CRITICAL";
        if (score <= 1.0) return "HIGH";
        if (score <= 2.5) return "MEDIUM";
        return "LOW";
    }

    public String getCode() { return code; }
    public String getTitle() { return title; }
    public String getSubject() { return subject; }
    public String getInstructions() { return instructions; }
    public int getDaysUntilDue() { return daysUntilDue; }
    public int getWeight() { return weight; }
    public String getDueDateLabel() { return dueDateLabel; }
    public long getCreatedAt() { return createdAt; }
}
