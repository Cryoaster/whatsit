package model;

/**
 * Represents a low-priority "Someday" backlog task stored in a FIFO Queue.
 */
public class BacklogItem {
    private String id;
    private String title;
    private String category;
    private long createdAt;

    public BacklogItem(String id, String title, String category, long createdAt) {
        this.id = id;
        this.title = title == null ? "" : title.trim();
        this.category = (category == null || category.isBlank()) ? "General" : category.trim();
        this.createdAt = createdAt > 0 ? createdAt : System.currentTimeMillis();
    }

    public String getId() { return id; }
    public String getTitle() { return title; }
    public String getCategory() { return category; }
    public long getCreatedAt() { return createdAt; }
}
