# @forge-org/ui

Private workspace that replaces `@corefoundry-labs/forge-ui` and `forge-icons` (ADR-0005). The migration from CoreFoundry is complete.

It holds nine icons (F1) and the theme scope, system-theme hook, display, surface, status, feedback, action and navigation components (F2) and the form components, `SectionHeader` and `Breadcrumbs` (F3), and `DialogV2`, `DropdownMenuV2` and `TooltipV2` with their shared layer stack (F4), copied from CoreFoundry `packages-v1.3.0` (commit `11f02a1`, Apache-2.0, see [LICENSE](LICENSE)). The only edits repoint icon and token imports to the local copies and add lint annotations.

Shared UI must not import the application, features, API client or backend.
