# @forge-org/ui

Private workspace that replaces `@corefoundry-labs/forge-ui` and `forge-icons` (ADR-0005). It grows one migration phase at a time.

Today it holds nine icons, copied without changes from CoreFoundry `packages-v1.3.0` (commit `11f02a1`, Apache-2.0).

Shared UI must not import the application, features, API client or backend.
