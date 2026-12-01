## ADDED Requirements

### Requirement: Server-action request-body allowance
Asset imports submitted through server actions SHALL retain a 66 MiB total request-body allowance, including multipart framing and import configuration.

#### Scenario: Boundary-size import with framing
- **WHEN** a valid 64 MiB import and its configuration and framing fit within the 66 MiB request-body allowance
- **THEN** the request-body limit does not prevent it from reaching the existing importer

#### Scenario: Request exceeds the allowance
- **WHEN** an asset import server-action request body exceeds 66 MiB
- **THEN** request handling rejects it rather than passing it to the importer
