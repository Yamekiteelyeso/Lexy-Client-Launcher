import os from "node:os";
import path from "node:path";
import fs from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export class JavaRuntime {
  constructor() {
    this.cached = null;
  }

  async #isJava21(candidate) {
    try {
      await fs.access(candidate);
      const { stdout = "", stderr = "" } = await execFileAsync(candidate, ["-version"], { timeout: 6000 });
      const text = stdout + stderr;
      const match = text.match(/version "(?:1\.)?(\d+)/i) || text.match(/openjdk (\d+)/i);
      const major = match ? Number(match[1]) : 0;
      return major >= 21 ? { path: candidate, version: major, output: text.trim() } : null;
    } catch { return null; }
  }

  async detect() {
    if (this.cached) return this.cached;
    const candidates = new Set();
    const exe = process.platform === "win32" ? "java.exe" : "java";
    if (process.env.JAVA_HOME) candidates.add(path.join(process.env.JAVA_HOME, "bin", exe));
    if (process.env.JDK_HOME) candidates.add(path.join(process.env.JDK_HOME, "bin", exe));
    candidates.add(exe);
    if (process.platform === "win32") {
      for (const root of [
        process.env.ProgramFiles,
        process.env["ProgramFiles(x86)"],
        process.env.LOCALAPPDATA
      ].filter(Boolean)) {
        for (const folder of ["Eclipse Adoptium", "Microsoft", "Java", "Zulu", "Amazon Corretto"]) {
          const base = path.join(root, folder);
          try {
            const entries = await fs.readdir(base, { withFileTypes: true });
            for (const entry of entries) if (entry.isDirectory()) {
              candidates.add(path.join(base, entry.name, "bin", exe));
            }
          } catch {}
        }
      }
    }
    if (process.platform === "darwin") {
      candidates.add("/Library/Java/JavaVirtualMachines/temurin-21.jdk/Contents/Home/bin/java");
      candidates.add("/usr/bin/java");
    }
    for (const candidate of candidates) {
      const found = await this.#isJava21(candidate);
      if (found) {
        this.cached = found;
        return found;
      }
    }
    return null;
  }
}
