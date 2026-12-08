# safety

`internal-data.ts`: `findInternalData(raw)` scans user text before sending it to AI (IPs, AWS ARNs, account ids, access keys, internal hostnames, emails, Luhn-valid card numbers, long account numbers, phone numbers).

Pure TypeScript with no dependencies; usable in both `"modules"` (`src/shared/safety/`) and `"functions"` (`functions/src/shared/safety/`).
