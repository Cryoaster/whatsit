package model;

/**
 * Persisted student account state. Once signed in, the app remembers the user
 * across restarts until they explicitly log out.
 */
public class UserProfile {
    private String name;
    private String studentNumber;
    private String program;
    private String yearLevel;
    private String email;
    private String bio;
    private String avatarType;   // "animal" or "photo"
    private String avatarAnimal; // e.g., "fox", "owl", "cat", "bear", "rabbit", "frog", "dog", "panda"
    private String avatarPhoto;  // Base64 data URL when avatarType is "photo"
    private String semester;
    private boolean loggedIn;
    private boolean scheduleStepCompleted;
    private boolean onboardingCompleted;

    public UserProfile() {
        this.name = "";
        this.studentNumber = "";
        this.program = "";
        this.yearLevel = "";
        this.email = "";
        this.bio = "";
        this.avatarType = "animal";
        this.avatarAnimal = "fox";
        this.avatarPhoto = "";
        this.semester = "";
        this.loggedIn = false;
        this.scheduleStepCompleted = false;
        this.onboardingCompleted = false;
    }

    public UserProfile(String name, String semester, boolean loggedIn,
                       boolean scheduleStepCompleted, boolean onboardingCompleted) {
        this(name, "", "", "", "", "", "animal", "fox", "",
                semester, loggedIn, scheduleStepCompleted, onboardingCompleted);
    }

    public UserProfile(String name, String studentNumber, String program, String yearLevel,
                       String email, String bio, String avatarType, String avatarAnimal, String avatarPhoto,
                       String semester, boolean loggedIn,
                       boolean scheduleStepCompleted, boolean onboardingCompleted) {
        this.name = clean(name);
        this.studentNumber = clean(studentNumber);
        this.program = clean(program);
        this.yearLevel = clean(yearLevel);
        this.email = clean(email);
        this.bio = clean(bio);
        this.avatarType = normalizeAvatarType(avatarType, avatarPhoto);
        this.avatarAnimal = clean(avatarAnimal).isEmpty() ? "fox" : clean(avatarAnimal);
        this.avatarPhoto = avatarPhoto == null ? "" : avatarPhoto.trim();
        this.semester = clean(semester);
        this.loggedIn = loggedIn;
        this.scheduleStepCompleted = scheduleStepCompleted;
        this.onboardingCompleted = onboardingCompleted;
    }

    private static String clean(String value) {
        return value == null ? "" : value.trim();
    }

    private static String normalizeAvatarType(String type, String photo) {
        if ("photo".equalsIgnoreCase(clean(type)) && photo != null && !photo.trim().isEmpty()) {
            return "photo";
        }
        return "animal";
    }

    public String getName() { return name; }
    public void setName(String name) { this.name = clean(name); }

    public String getStudentNumber() { return studentNumber; }
    public void setStudentNumber(String studentNumber) { this.studentNumber = clean(studentNumber); }

    public String getProgram() { return program; }
    public void setProgram(String program) { this.program = clean(program); }

    public String getYearLevel() { return yearLevel; }
    public void setYearLevel(String yearLevel) { this.yearLevel = clean(yearLevel); }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = clean(email); }

    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = clean(bio); }

    public String getAvatarType() { return avatarType; }
    public void setAvatarType(String avatarType) {
        this.avatarType = normalizeAvatarType(avatarType, this.avatarPhoto);
    }

    public String getAvatarAnimal() { return avatarAnimal; }
    public void setAvatarAnimal(String avatarAnimal) {
        String cleaned = clean(avatarAnimal);
        this.avatarAnimal = cleaned.isEmpty() ? "fox" : cleaned;
    }

    public String getAvatarPhoto() { return avatarPhoto; }
    public void setAvatarPhoto(String avatarPhoto) {
        this.avatarPhoto = avatarPhoto == null ? "" : avatarPhoto.trim();
        if (this.avatarPhoto.isEmpty() && "photo".equals(this.avatarType)) {
            this.avatarType = "animal";
        }
    }

    public String getSemester() { return semester; }
    public void setSemester(String semester) { this.semester = clean(semester); }

    public boolean isLoggedIn() { return loggedIn; }
    public void setLoggedIn(boolean loggedIn) { this.loggedIn = loggedIn; }

    public boolean isScheduleStepCompleted() { return scheduleStepCompleted; }
    public void setScheduleStepCompleted(boolean scheduleStepCompleted) {
        this.scheduleStepCompleted = scheduleStepCompleted;
    }

    public boolean isOnboardingCompleted() { return onboardingCompleted; }
    public void setOnboardingCompleted(boolean onboardingCompleted) {
        this.onboardingCompleted = onboardingCompleted;
    }
}
