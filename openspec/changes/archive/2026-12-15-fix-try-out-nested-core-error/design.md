# Design

## Context

See `proposal.md` for motivation. The proxy forwards Core's response body unchanged; `use-deployment-try-out.ts` parses the response once, keeps it for the response pane, and passes it to `getCoreFailureMessage` only for non-proxy failures. `TryOutFailureMessage` already renders the extracted text and status as React text.

## Goals / Non-Goals

**Goals:** Recognize Core's error envelope while preserving existing observable behavior for other responses.

**Non-Goals:** Change proxy classification, parse arbitrary nested structures, or display `error.message` in place of a missing display message.

## Decisions

- Extend the existing pure `getCoreFailureMessage` helper to inspect `error.display_message` first, using it only if it is a non-blank string. If unusable, inspect the already-supported top-level field under the same rule. Guard unknown and malformed body and error values; return `undefined` if neither is usable. Nested precedence favors Core's documented envelope while retaining compatibility with the previous top-level behavior. Arbitrary recursive search was rejected as ambiguous and unnecessary.
- Leave the proxy marker check, body parsing, status classification, and banner rendering unchanged. The existing pipeline already connects the helper to the banner and excludes proxy errors; modifying the route or duplicating parsing would widen the fix unnecessarily.
- Replace or supplement the existing mocked 403 fixture with `{ "error": { "code": "no_budget", "display_message": "You have no budget for this model" } }` and assert both banner and response body. Utility tests cover precedence, top-level compatibility, malformed objects and blank/non-string values; a proxy test verifies nested messages remain suppressed.

## Risks / Trade-offs

- [Core may return other error shapes] → Support only the known envelope and the existing top-level field; retain current fallback for all other shapes.
- [The exact reproduced environment is not available in this planning step] → Base the fixture on Core's documented error envelope and cover the full client path with tests; the user declined the optional browser-verification task.
