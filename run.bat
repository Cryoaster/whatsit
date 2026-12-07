@echo off
setlocal
cd /d "%~dp0"

if not exist out mkdir out

echo [ClassMate] Compiling pure Java sources...
javac -d out src\model\*.java src\dsa\*.java src\storage\*.java src\server\*.java src\Main.java
if errorlevel 1 (
    echo [ERROR] Compilation failed.
    pause
    exit /b 1
)

echo [ClassMate] Launching Java Student Planner on http://localhost:8080 ...
java -cp out Main
endlocal