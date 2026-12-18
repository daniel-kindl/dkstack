# Idempotent event delivery integration

- Related area/domain: event transport
- Complexity: High (external protocol and retry boundaries)
- Specification version: 0.1
- Status: DRAFT
- Author: example author
- Revision date: 2026-11-30
- Approval reference: none
- Independent review: none

## 1. Problem statement
Transient network failures can cause a caller to retry a delivery that a receiver already committed.

## 2. Goal and intended outcome
The integration processes each logical event once despite duplicate delivery attempts.

## 3. Use cases
First delivery succeeds, but its response is lost. The sender retries. The receiver may be unavailable or receive an invalid payload.

## 4. Scope and boundaries
In scope: request identity, duplicate handling, and explicit error behavior.
Out of scope: distributed exactly-once transport and changes to other producers.
Open questions: none
Blockers: none

## 5. Requirements and constraints
- R-001: Repeated delivery of a committed event identifier has no second business effect. AC-001: Send the same event twice and verify a single durable effect. Trace: R-001 -> AC-001 -> follow-up work.
- R-002: A transient failure before commit permits safe retry. AC-002: Inject a failure before commit, retry, and verify one effect. Trace: R-002 -> AC-002 -> follow-up work.
- R-003: Invalid payloads do not produce side effects. AC-003: Send an invalid message and confirm no durable record was created. Trace: R-003 -> AC-003 -> follow-up work.
- C-001: Retain the agreed event identifier across retries. Do not claim transport-level exactly-once delivery.

## 6. High-level architecture and codebase context
At the receiver boundary, atomically persist event identity and effect. Specify timeout and error contracts with the external system before approval.

## 7. High-level implementation sequence
Critical path first: one event from the external sandbox to one durable effect, with atomic deduplication and rejection of invalid payloads (AC-001, AC-003). Then the retry after a failure (AC-002).

## 8. Evidence-based definition of done
Prove effects in durable storage for AC-001, AC-002 and AC-003, not only HTTP status values.
