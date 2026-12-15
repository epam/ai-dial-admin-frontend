# Proposal

## Why

The deployment Try out banner still reports a generic no-access error for a no-budget response (Issue #5822). PR #5836 reads `display_message` at the top level, while Core's DIAL error envelope carries it under `error`, so its regression fixture does not model the reported response.

## What Changes

- Show a non-blank Core `error.display_message` in the failure banner, with its status, including the no-budget 403.
- Preserve top-level `display_message` support, existing fallback messages, the response body, and proxy-error handling.
- Cover the actual nested error envelope and malformed or absent values in regression tests.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `deployment-try-out`: Specify the Core error envelope and message precedence for failure banners.

## Impact

- `getCoreFailureMessage` and the existing deployment Try out utility and component tests.
- Core's error response contract is consumed; no Core API, proxy route, or request behavior changes.

## Non-goals

- Changing budgets, Core error messages, localization, or handling of streaming responses.
- Showing raw proxy-generated error messages or changing existing status-based fallbacks.
