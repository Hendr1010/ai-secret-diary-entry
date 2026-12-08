import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE =
  "Every night he tells me his marriage is fine, then asks me to delete the 2 a.m. draft where he practised leaving his wife.";

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const outFile = join(outDir, "entry.txt");

// Gate the line itself before writing: 1-280 characters, not whitespace only.
const chars = [...LINE].length;
if (chars < 1 || chars > 280 || LINE.trim().length === 0) {
  throw new Error(`line fails gate: ${chars} chars`);
}
if (LINE !== LINE.trim()) {
  throw new Error("line fails gate: leading/trailing whitespace");
}
// Count sentence-ending marks ignoring the periods inside "a.m." / "p.m.",
// which are part of the clock time, not sentence ends.
const countable = LINE.replace(/\b[ap]\.m\./gi, "");
const sentenceEnds = (countable.match(/[.!?]/g) ?? []).length;
if (sentenceEnds !== 1 || !LINE.endsWith(".")) {
  throw new Error(`line fails gate: ${sentenceEnds} sentence-ending marks, must be exactly one trailing period`);
}

// Stricter verification: the line must carry machine evidence — a clock time
// the assistant actually saw, and the deletion it is asked to perform —
// otherwise it is a generic insult, not a machine's diary note.
if (!/\d{1,2} a\.m\./.test(LINE) || !/delete/.test(LINE)) {
  throw new Error("line fails gate: no machine-observed time or deletion");
}
if (!/Every night/.test(LINE) || !/marriage is fine/.test(LINE)) {
  throw new Error("line fails gate: contradiction (says fine / drafts leaving) missing");
}

mkdirSync(outDir, { recursive: true });
writeFileSync(outFile, LINE + "\n", "utf8");

// Read back and refuse to pass unless the bytes on disk match exactly.
const onDisk = readFileSync(outFile, "utf8");
if (onDisk !== LINE + "\n") {
  throw new Error("read-back mismatch: entry.txt does not match the line");
}
const diskChars = [...onDisk.trimEnd()].length;
if (diskChars < 1 || diskChars > 280) {
  throw new Error(`read-back fails gate: ${diskChars} chars`);
}
const diskCountable = onDisk.trimEnd().replace(/\b[ap]\.m\./gi, "");
const diskEnds = (diskCountable.match(/[.!?]/g) ?? []).length;
if (diskEnds !== 1) {
  throw new Error(`read-back fails gate: ${diskEnds} sentence-ending marks on disk`);
}

console.log(`wrote ${outFile} (${chars} chars, read-back verified)`);
