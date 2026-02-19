import fs from "fs";
import path from "path";

interface MessageObject {
  [key: string]: string | MessageObject;
}

function getKeys(obj: MessageObject, prefix = ""): Set<string> {
  const keys = new Set<string>();
  for (const key of Object.keys(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    const value = obj[key];
    if (typeof value === "object" && value !== null) {
      for (const nested of getKeys(value as MessageObject, fullKey)) {
        keys.add(nested);
      }
    } else {
      keys.add(fullKey);
    }
  }
  return keys;
}

export function validateI18nKeys() {
  const messagesDir = path.resolve(__dirname, "../messages");
  const files = fs
    .readdirSync(messagesDir)
    .filter((f) => f.endsWith(".json"));

  if (files.length < 2) return;

  const reference = "en.json";
  const referenceKeys = getKeys(
    JSON.parse(fs.readFileSync(path.join(messagesDir, reference), "utf-8"))
  );

  const errors: string[] = [];

  for (const file of files) {
    if (file === reference) continue;

    const fileKeys = getKeys(
      JSON.parse(fs.readFileSync(path.join(messagesDir, file), "utf-8"))
    );

    const missingInFile = [...referenceKeys].filter((k) => !fileKeys.has(k));
    const extraInFile = [...fileKeys].filter((k) => !referenceKeys.has(k));

    if (missingInFile.length > 0 || extraInFile.length > 0) {
      const parts: string[] = [];

      if (missingInFile.length > 0) {
        parts.push(
          `  Keys in ${reference} but missing in ${file}:\n` +
            missingInFile.map((k) => `    - ${k}`).join("\n")
        );
      }

      if (extraInFile.length > 0) {
        parts.push(
          `  Keys in ${file} but missing in ${reference}:\n` +
            extraInFile.map((k) => `    - ${k}`).join("\n")
        );
      }

      errors.push(parts.join("\n\n"));
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `i18n key mismatch:\n\n${errors.join("\n\n")}`
    );
  }
}
