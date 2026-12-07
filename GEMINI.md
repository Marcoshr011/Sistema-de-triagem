# PROJECT RULES: MEDFLOW TRIAGE
- **Stack:** HTML5, CSS3 (Flex/Grid, high-contrast variables), Vanilla JS (ES Modules). No frameworks.
- **Architecture:** Strict separation: `src/models/` (data schemas), `src/services/` (logic & localStorage), `src/ui/` (DOM rendering), `src/utils/` (helpers). Max 200 lines per file.
- **Domain Logic (Manchester Protocol):**
  - Levels: `RED` (0m), `ORANGE` (10m), `YELLOW` (60m), `GREEN` (120m), `BLUE` (240m).
  - Critical triggers: SpO2 < 90%, SBP < 90 or > 180, HR < 50 or > 130, Temp > 39.5 or < 35.
- **Audit:** Every triage/status update must append an immutable log `{timestamp, role, action, patientId}`.
- **Coding Style:** English camelCase for code; PT-BR for UI strings.
- **Agent Protocol (CRITICAL):**
  1. Never rewrite full files for small changes; output only targeted edits/diffs.
  2. Never repeat existing code or explain obvious steps. Be concise.
  3. Only read files strictly needed for the current task.
