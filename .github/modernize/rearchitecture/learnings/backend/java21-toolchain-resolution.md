# JDK 21 Toolchain Resolution

When Maven's PATH Java differs from a project's required JDK, check installed JDK directories and invoke Maven with an explicit `JAVA_HOME` and PATH.

## What Happened

In the Sodimac mermas system (task `java-20261207223333`), the shell default was JDK 23.0.2 while JDK 21.0.7 was already installed at `C:\Program Files\Java\jdk-21`. A clean build on 23 failed to discover Lombok annotation processors; using JDK 21 compiled all sources and passed tests without project build changes.

## Takeaway

Before changing Lombok/compiler configuration after a clean-build failure, verify the intended JDK is installed but not first on PATH. On Windows run Maven in one shell after setting:

```powershell
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21'
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
mvn -B -f backend/pom.xml clean test
```

## History
- 2026-12-07 (sodimac-mermas-system/java-20261207223333): initial
