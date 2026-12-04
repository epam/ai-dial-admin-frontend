## ADDED Requirements

### Requirement: Locale redirects do not carry a page policy
A redirect that adds the default locale to a path SHALL carry neither Content-Security-Policy header. The destination page SHALL carry its own policy.

#### Scenario: Redirect to the English locale
- **WHEN** a request to `/home` is redirected to `/en/home`
- **THEN** the redirect carries neither `Content-Security-Policy` nor `Content-Security-Policy-Report-Only`
- **AND** the destination page carries exactly one policy header
