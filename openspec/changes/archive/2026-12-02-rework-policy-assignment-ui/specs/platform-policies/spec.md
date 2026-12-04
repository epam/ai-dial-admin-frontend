# Spec Delta

## REMOVED Requirements

### Requirement: POLICIES_ENABLED switches the policies feature on
**Reason**: Policy is no longer an admin surface; the switch now gates only the Policy Assignments pages.
**Migration**: The flag is removed; the `Policy Assignments` menu item is hidden through `DISABLE_MENU_ITEMS` like any other item.

### Requirement: Governance > Policies menu entry
**Reason**: The `Policies` page is removed; a policy exists only as part of an assignment.
**Migration**: Use `Policy Assignments`.

### Requirement: Policy list columns are metadata-only
**Reason**: The Policies list is removed.
**Migration**: Use the Policy Assignments list.

### Requirement: Policy create modal
**Reason**: A policy is created together with its assignment.
**Migration**: Use the Policy Assignment create modal.

### Requirement: Policy detail view tab set
**Reason**: The Policy detail view is removed.
**Migration**: Use the Policy Assignment detail view.

### Requirement: Policy Properties tab content
**Reason**: The Policy detail view is removed; quantity, kind, limits and deployments are edited on the assignment.
**Migration**: Use the Policy Assignment detail view.

### Requirement: Policy Subjects tab edits the subject rule list
**Reason**: The Policy detail view is removed, and the policy no longer pins a subject.
**Migration**: The subject is edited on the assignment.

### Requirement: Policy update, discard, and delete
**Reason**: The Policy detail view is removed.
**Migration**: Updating and deleting an assignment updates and deletes its policy.

### Requirement: Policy list offers duplicate and bulk delete
**Reason**: The Policies list is removed.
**Migration**: Use duplicate and bulk delete on the Policy Assignments list.

### Requirement: Core validates a write; the client adds only shape checks
**Reason**: The identical rule is kept in `platform-policy-assignments`, which now covers both records.
**Migration**: See `platform-policy-assignments`.

### Requirement: Policies need no admin-backend call
**Reason**: The Policies surface is removed; the same rule continues in `platform-policy-assignments` ("Assignments need no admin-backend call").
**Migration**: None.

### Requirement: Policy create modal presents Details and Subjects as steps
**Reason**: The Policy create modal is removed.
**Migration**: See "Assignment create modal presents Details and Subjects as steps" in `platform-policy-assignments`.

### Requirement: Policy list is a flat grid with a cost-object column
**Reason**: The Policies list is removed.
**Migration**: See "Assignment list is a flat grid with a cost-object column".
