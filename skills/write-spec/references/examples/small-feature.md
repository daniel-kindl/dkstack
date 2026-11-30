# Persist a note title

- Related area/domain: notes / editing
- Complexity: Low (one local persistence path)
- Specification version: 0.1
- Status: DRAFT - NOT AUTHORIZED FOR IMPLEMENTATION
- Author: example author
- Revision date: 2026-11-30
- Approval reference: none
- Independent review: none

## 1. Problem statement
Editing a note title currently changes the UI but loses the title after restart.

## 2. Goal and intended outcome
The owner sees the updated title after restarting the app.

## 3. Use cases
A user edits the title, saves, closes the app, and reopens the note. An invalid empty title is rejected.

## 4. Scope and boundaries
In scope: saving a note title to the existing store.
Out of scope: cross-device synchronization and note body editing.
Open questions: none
Blockers: none

## 5. Requirements and constraints
- R-001: Save valid title text to the durable note record. AC-001: Reopen the store and read the exact saved title. Trace: R-001 -> AC-001 -> follow-up work.
- R-002: Reject a blank title without changing the saved record. AC-002: Read the record after rejection and confirm it is unchanged. Trace: R-002 -> AC-002 -> follow-up work.
- C-001: Retain the current note identifier and storage format.

## 6. High-level architecture and codebase context
Use the existing editor and repository contract. Do not add a new storage service.

## 7. High-level implementation sequence
Validate title input, update the existing durable record, expose save failures to the caller.

## 8. Evidence-based definition of done
AC-001 proves durable data after restart. AC-002 proves no mutation on invalid input.
