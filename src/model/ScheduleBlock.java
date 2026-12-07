package model;

/**
 * Represents a scheduled time interval (either a recurring Class or a Study Block)
 * stored in sorted order per day for O(log n) Binary Search conflict detection.
 */
public class ScheduleBlock {
    private String id;
    private String title;
    private String subject;
    private String dayOfWeek;   // Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday
    private int startMinutes;   // Minutes since 00:00 (e.g., 09:30 -> 570)
    private int endMinutes;     // Minutes since 00:00 (e.g., 11:00 -> 660)
    private String type;        // "CLASS" or "STUDY"
    private String roomOrNote;

    public ScheduleBlock(String id, String title, String subject, String dayOfWeek,
                         int startMinutes, int endMinutes, String type, String roomOrNote) {
        this.id = id;
        this.title = title == null ? "" : title.trim();
        this.subject = subject == null ? "" : subject.trim();
        this.dayOfWeek = normalizeDay(dayOfWeek);
        this.startMinutes = startMinutes;
        this.endMinutes = endMinutes;
        this.type = ("CLASS".equalsIgnoreCase(type)) ? "CLASS" : "STUDY";
        this.roomOrNote = roomOrNote == null ? "" : roomOrNote.trim();
    }

    public static String normalizeDay(String raw) {
        if (raw == null) return "Monday";
        String d = raw.trim().toLowerCase();
        if (d.startsWith("mon")) return "Monday";
        if (d.startsWith("tue")) return "Tuesday";
        if (d.startsWith("wed")) return "Wednesday";
        if (d.startsWith("thu")) return "Thursday";
        if (d.startsWith("fri")) return "Friday";
        if (d.startsWith("sat")) return "Saturday";
        if (d.startsWith("sun")) return "Sunday";
        return "Monday";
    }

    public static int parseTimeToMinutes(String hhmm) {
        if (hhmm == null || !hhmm.contains(":")) {
            throw new IllegalArgumentException("Invalid time format (expected HH:MM): " + hhmm);
        }
        String[] parts = hhmm.trim().split(":");
        int h = Integer.parseInt(parts[0].trim());
        int m = Integer.parseInt(parts[1].trim());
        if (h < 0 || h > 23 || m < 0 || m > 59) {
            throw new IllegalArgumentException("Time out of bounds: " + hhmm);
        }
        return h * 60 + m;
    }

    public static String formatMinutes(int mins) {
        int h = mins / 60;
        int m = mins % 60;
        return String.format("%02d:%02d", h, m);
    }

    public static String formatMinutes12Hour(int mins) {
        int h24 = mins / 60;
        int m = mins % 60;
        String suffix = (h24 >= 12) ? "PM" : "AM";
        int h12 = h24 % 12;
        if (h12 == 0) h12 = 12;
        return String.format("%d:%02d %s", h12, m, suffix);
    }

    public boolean overlapsWith(ScheduleBlock other) {
        if (!this.dayOfWeek.equalsIgnoreCase(other.dayOfWeek)) return false;
        return this.startMinutes < other.endMinutes && other.startMinutes < this.endMinutes;
    }

    public String getId() { return id; }
    public String getTitle() { return title; }
    public String getSubject() { return subject; }
    public String getDayOfWeek() { return dayOfWeek; }
    public int getStartMinutes() { return startMinutes; }
    public int getEndMinutes() { return endMinutes; }
    public String getStartTimeStr() { return formatMinutes(startMinutes); }
    public String getEndTimeStr() { return formatMinutes(endMinutes); }
    public String getTimeRangeLabel() {
        return formatMinutes12Hour(startMinutes) + " - " + formatMinutes12Hour(endMinutes);
    }
    public String getType() { return type; }
    public String getRoomOrNote() { return roomOrNote; }
}
