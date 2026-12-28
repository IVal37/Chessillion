import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { scheduledQuestions } from "@/lib/questions/schedule";
import { LocalRepository, type LocalStore } from "./local";

function fileStore(file: string): LocalStore {
  return {
    read() {
      try {
        return readFileSync(/* turbopackIgnore: true */ file, "utf8");
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    },
    write(data) {
      mkdirSync(path.dirname(file), { recursive: true });
      const temporary = `${file}.tmp`;
      writeFileSync(temporary, data);
      renameSync(temporary, file);
    },
    setAside() {
      const backup = `${file}.unreadable-${Date.now()}`;
      renameSync(file, backup);
      console.warn(`Local demo data could not be read. It was kept at ${backup}.`);
    },
  };
}

/** The local demo: the whole question bank, with games in a file so they survive a restart. */
export const fileRepository = (file: string | null = null) =>
  new LocalRepository(scheduledQuestions, file ? fileStore(file) : null);
