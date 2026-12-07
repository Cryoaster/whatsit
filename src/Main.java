import server.PlannerServer;
import storage.PlannerState;

import java.awt.Desktop;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

/**
 * Entry point for the Java-based Student Planner Application.
 * Compiles and runs with pure OpenJDK (zero external dependencies).
 */
public class Main {
    public static void main(String[] args) throws Exception {
        int port = 8080;
        boolean autoOpenBrowser = true;

        for (String arg : args) {
            if (arg.startsWith("--port=")) {
                port = Integer.parseInt(arg.substring("--port=".length()));
            } else if (arg.equals("--no-browser")) {
                autoOpenBrowser = false;
            }
        }

        // Resolve project base directory cleanly whether run from student-planner/ or workspace root
        Path baseDir = Paths.get("").toAbsolutePath();
        if (!Files.exists(baseDir.resolve("web")) && Files.exists(baseDir.resolve("student-planner").resolve("web"))) {
            baseDir = baseDir.resolve("student-planner");
        }

        Path webRoot = baseDir.resolve("web").normalize();
        Path dataFile = baseDir.resolve("data").resolve("planner-data.json").normalize();

        if (!Files.exists(webRoot.resolve("index.html"))) {
            System.err.println("ERROR: Could not find web/index.html at " + webRoot);
            System.exit(1);
        }

        PlannerState state = new PlannerState(dataFile);
        PlannerServer server = new PlannerServer(port, webRoot, state);
        server.start();

        String url = "http://localhost:" + port;
        System.out.println("==========================================================");
        System.out.println("  ClassMate — Java DSA Student Planner");
        System.out.println("  Server running at : " + url);
        System.out.println("  Data persisted to : " + dataFile);
        System.out.println("  Press Ctrl+C to stop.");
        System.out.println("==========================================================");

        if (autoOpenBrowser && Desktop.isDesktopSupported()) {
            try {
                Desktop.getDesktop().browse(new URI(url));
            } catch (Exception ignored) {
                // Headless or browser launch unavailable; user can open URL manually
            }
        }
    }
}
