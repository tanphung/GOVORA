// Backward-compatible entry point. The current seeder is idempotent and resumes
// only the Bradbury state transitions that are still pending.
await import("./seed-bradbury.mjs");
