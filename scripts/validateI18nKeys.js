/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");

function getKeys(obj, prefix = "") {
  const keys = new Set();
  for (const key of Object.keys(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    const value = obj[key];
    if (value && typeof value === "object" && !Array.isArray(value)) {
      for (const nested of getKeys(value, fullKey)) {
        keys.add(nested);
      }
    } else {
      keys.add(fullKey);
    }
  }
  return keys;
}

function validateI18nKeys() {
  const messagesDir = path.resolve(__dirname, "../messages");
  const files = fs.readdirSync(messagesDir).filter((file) => file.endsWith(".json"));

  if (files.length < 2) {
    return;
  }

  const reference = "en.json";
  const referencePath = path.join(messagesDir, reference);
  const referenceKeys = getKeys(JSON.parse(fs.readFileSync(referencePath, "utf-8")));
  const errors = [];

  for (const file of files) {
    if (file === reference) {
      continue;
    }

    const filePath = path.join(messagesDir, file);
    const fileKeys = getKeys(JSON.parse(fs.readFileSync(filePath, "utf-8")));
    const missingInFile = [...referenceKeys].filter((key) => !fileKeys.has(key));
    const extraInFile = [...fileKeys].filter((key) => !referenceKeys.has(key));

    if (missingInFile.length > 0 || extraInFile.length > 0) {
      const parts = [];

      if (missingInFile.length > 0) {
        parts.push(
          `  Keys in ${reference} but missing in ${file}:\n` +
            missingInFile.map((key) => `    - ${key}`).join("\n")
        );
      }

      if (extraInFile.length > 0) {
        parts.push(
          `  Keys in ${file} but missing in ${reference}:\n` +
            extraInFile.map((key) => `    - ${key}`).join("\n")
        );
      }

      errors.push(parts.join("\n\n"));
    }
  }

  if (errors.length > 0) {
    throw new Error(`i18n key mismatch:\n\n${errors.join("\n\n")}`);
  }
}

try {
  validateI18nKeys();
  console.log("i18n keys are valid");
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
