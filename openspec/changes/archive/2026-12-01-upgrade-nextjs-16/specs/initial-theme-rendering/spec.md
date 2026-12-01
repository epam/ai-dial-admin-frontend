## ADDED Requirements

### Requirement: Invalid theme service configuration falls back without blocking rendering

When the optional themes service URL is missing or is not an absolute HTTP or HTTPS URL, the server SHALL skip theme service requests and use the existing theme fallback without blocking page rendering.

#### Scenario: No theme service URL
- **WHEN** a page is requested with `THEMES_CONFIG_URL` unset
- **THEN** the server renders the page using the existing theme fallback without requesting the themes service

#### Scenario: Malformed theme service URL
- **WHEN** a page is requested with `THEMES_CONFIG_URL` set to a malformed or unsupported URL
- **THEN** the server renders the page using the existing theme fallback without requesting the themes service
