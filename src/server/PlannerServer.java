package server;

import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import storage.JsonUtil;
import storage.PlannerState;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.Executors;

/**
 * Pure Java HTTP Server (jdk.httpserver) serving the HTML/CSS/JS frontend and
 * exposing JSON REST APIs backed 100% by our custom Java data structures.
 */
public class PlannerServer {

    private final int port;
    private final Path webRoot;
    private final PlannerState state;
    private HttpServer server;

    public PlannerServer(int port, Path webRoot, PlannerState state) {
        this.port = port;
        this.webRoot = webRoot;
        this.state = state;
    }

    public void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 0);
        server.setExecutor(Executors.newFixedThreadPool(6));

        // API routes
        server.createContext("/api/state", ex -> handleApi(ex, () -> {
            requireMethod(ex, "GET");
            return state.buildFullSnapshot();
        }));

        server.createContext("/api/auth/login", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            Map<String, Object> body = readJsonBody(ex);
            return state.signIn(body);
        }));

        server.createContext("/api/auth/profile", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            Map<String, Object> body = readJsonBody(ex);
            return state.updateProfile(body);
        }));

        server.createContext("/api/auth/schedule-step", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            Map<String, Object> body = readJsonBody(ex);
            return state.saveSemesterAndCompleteScheduleStep(
                    JsonUtil.getString(body, "semester", ""),
                    JsonUtil.getBoolean(body, "skipped", false)
            );
        }));

        server.createContext("/api/auth/complete-onboarding", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            return state.completeOnboarding();
        }));

        server.createContext("/api/auth/semester", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            Map<String, Object> body = readJsonBody(ex);
            return state.updateSemester(JsonUtil.getString(body, "semester", ""));
        }));

        server.createContext("/api/auth/logout", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            return state.logout();
        }));

        server.createContext("/api/reset-demo", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            return state.resetDemoData();
        }));

        // Module 1 & 2: Assignments (Min-Heap & Undo Stack)
        server.createContext("/api/assignments/add", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            Map<String, Object> body = readJsonBody(ex);
            return state.addAssignment(
                    JsonUtil.getString(body, "code", ""),
                    JsonUtil.getString(body, "title", ""),
                    JsonUtil.getString(body, "subject", ""),
                    JsonUtil.getString(body, "instructions", ""),
                    JsonUtil.getInt(body, "daysUntilDue", 1),
                    JsonUtil.getInt(body, "weight", 5),
                    JsonUtil.getString(body, "dueDateLabel", "")
            );
        }));

        server.createContext("/api/assignments/remove", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            Map<String, Object> body = readJsonBody(ex);
            return state.removeAssignment(
                    JsonUtil.getString(body, "code", ""),
                    JsonUtil.getString(body, "actionType", "DELETED")
            );
        }));

        server.createContext("/api/assignments/extract-top", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            return state.extractMostUrgent();
        }));

        server.createContext("/api/assignments/undo", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            return state.undoLastAssignmentAction();
        }));

        // Module 4: Custom Hash Table Lookup
        server.createContext("/api/assignments/lookup", ex -> handleApi(ex, () -> {
            requireMethod(ex, "GET");
            String code = getQueryParam(ex, "code");
            return state.lookupAssignmentByCode(code);
        }));

        // Module 3: Schedule Conflict Checker (Binary Search)
        server.createContext("/api/schedule/add", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            Map<String, Object> body = readJsonBody(ex);
            return state.addScheduleBlock(
                    JsonUtil.getString(body, "title", ""),
                    JsonUtil.getString(body, "subject", ""),
                    JsonUtil.getString(body, "dayOfWeek", "Monday"),
                    JsonUtil.getString(body, "startTime", "09:00"),
                    JsonUtil.getString(body, "endTime", "10:00"),
                    JsonUtil.getString(body, "type", "STUDY"),
                    JsonUtil.getString(body, "roomOrNote", "")
            );
        }));

        server.createContext("/api/schedule/remove", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            Map<String, Object> body = readJsonBody(ex);
            return state.removeScheduleBlock(JsonUtil.getString(body, "id", ""));
        }));

        server.createContext("/api/schedule/load-samples", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            return state.loadSampleClasses();
        }));

        // Module 5: Curriculum DAG & DFS Topological Sort
        server.createContext("/api/curriculum/add-course", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            Map<String, Object> body = readJsonBody(ex);
            return state.addCourse(
                    JsonUtil.getString(body, "code", ""),
                    JsonUtil.getString(body, "name", ""),
                    JsonUtil.getBoolean(body, "passed", false)
            );
        }));

        server.createContext("/api/curriculum/add-edge", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            Map<String, Object> body = readJsonBody(ex);
            return state.addPrerequisite(
                    JsonUtil.getString(body, "from", ""),
                    JsonUtil.getString(body, "to", "")
            );
        }));

        server.createContext("/api/curriculum/toggle-passed", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            Map<String, Object> body = readJsonBody(ex);
            return state.toggleCoursePassed(JsonUtil.getString(body, "code", ""));
        }));

        server.createContext("/api/curriculum/remove-course", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            Map<String, Object> body = readJsonBody(ex);
            return state.removeCourse(JsonUtil.getString(body, "code", ""));
        }));

        server.createContext("/api/curriculum/run-topo", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            return state.runTopologicalSortTrace();
        }));

        // Module 6: Someday Backlog (FIFO Queue)
        server.createContext("/api/backlog/enqueue", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            Map<String, Object> body = readJsonBody(ex);
            return state.enqueueBacklog(
                    JsonUtil.getString(body, "title", ""),
                    JsonUtil.getString(body, "category", "General")
            );
        }));

        server.createContext("/api/backlog/dequeue", ex -> handleApi(ex, () -> {
            requireMethod(ex, "POST");
            return state.dequeueBacklog();
        }));

        // Static frontend files
        server.createContext("/", this::handleStaticFile);
        server.start();
    }

    public void stop() {
        if (server != null) {
            server.stop(0);
        }
    }

    @FunctionalInterface
    private interface ApiAction {
        Map<String, Object> execute() throws Exception;
    }

    private void handleApi(HttpExchange ex, ApiAction action) throws IOException {
        try {
            if ("OPTIONS".equalsIgnoreCase(ex.getRequestMethod())) {
                addCorsHeaders(ex.getResponseHeaders());
                ex.sendResponseHeaders(204, -1);
                return;
            }
            Map<String, Object> data = action.execute();
            Map<String, Object> envelope = new LinkedHashMap<>();
            envelope.put("ok", true);
            envelope.put("data", data);
            sendJson(ex, 200, envelope);
        } catch (IllegalArgumentException e) {
            Map<String, Object> err = new LinkedHashMap<>();
            err.put("ok", false);
            err.put("error", e.getMessage());
            sendJson(ex, 400, err);
        } catch (Exception e) {
            Map<String, Object> err = new LinkedHashMap<>();
            err.put("ok", false);
            err.put("error", "Server error: " + e.getMessage());
            sendJson(ex, 500, err);
        }
    }

    private void handleStaticFile(HttpExchange ex) throws IOException {
        String rawPath = ex.getRequestURI().getPath();
        if (rawPath == null || rawPath.equals("/") || rawPath.isBlank()) {
            rawPath = "/index.html";
        }

        // Prevent directory traversal
        Path resolved = webRoot.resolve(rawPath.substring(1)).normalize();
        if (!resolved.startsWith(webRoot) || !Files.exists(resolved) || Files.isDirectory(resolved)) {
            resolved = webRoot.resolve("index.html");
        }

        byte[] bytes = Files.readAllBytes(resolved);
        Headers headers = ex.getResponseHeaders();
        headers.set("Content-Type", detectContentType(resolved.getFileName().toString()));
        headers.set("Cache-Control", "no-store");
        ex.sendResponseHeaders(200, bytes.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(bytes);
        }
    }

    private String detectContentType(String filename) {
        String lower = filename.toLowerCase();
        if (lower.endsWith(".html")) return "text/html; charset=UTF-8";
        if (lower.endsWith(".css")) return "text/css; charset=UTF-8";
        if (lower.endsWith(".js")) return "application/javascript; charset=UTF-8";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".json")) return "application/json; charset=UTF-8";
        return "application/octet-stream";
    }

    private void requireMethod(HttpExchange ex, String method) {
        if (!method.equalsIgnoreCase(ex.getRequestMethod())) {
            throw new IllegalArgumentException("Method " + ex.getRequestMethod() + " not allowed; expected " + method);
        }
    }

    private Map<String, Object> readJsonBody(HttpExchange ex) throws IOException {
        try (InputStream is = ex.getRequestBody()) {
            String body = new String(is.readAllBytes(), StandardCharsets.UTF_8);
            return JsonUtil.parseObject(body);
        }
    }

    private String getQueryParam(HttpExchange ex, String key) {
        String query = ex.getRequestURI().getRawQuery();
        if (query == null || query.isBlank()) return "";
        for (String pair : query.split("&")) {
            String[] kv = pair.split("=", 2);
            if (kv.length == 2 && kv[0].equals(key)) {
                return URLDecoder.decode(kv[1], StandardCharsets.UTF_8);
            }
        }
        return "";
    }

    private void sendJson(HttpExchange ex, int status, Map<String, Object> body) throws IOException {
        byte[] bytes = JsonUtil.toJson(body).getBytes(StandardCharsets.UTF_8);
        Headers h = ex.getResponseHeaders();
        addCorsHeaders(h);
        h.set("Content-Type", "application/json; charset=UTF-8");
        h.set("Cache-Control", "no-store");
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(bytes);
        }
    }

    private void addCorsHeaders(Headers h) {
        h.set("Access-Control-Allow-Origin", "*");
        h.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        h.set("Access-Control-Allow-Headers", "Content-Type");
    }
}
