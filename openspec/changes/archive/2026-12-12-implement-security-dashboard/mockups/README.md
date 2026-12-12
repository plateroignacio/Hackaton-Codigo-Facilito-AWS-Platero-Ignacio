# C-04 · Visual review
Approval: approved (2026-12-12, by user)

Open [Security Overview](security-overview.html) directly in a browser. Use the scenario selector to review partial coverage, a clean scan, failure, loading, empty and request error states. Search for SSH in Findings, open the result and press Escape to return. Expand a control to inspect evidence.

For judges and cloud teams, lead with score and coverage, then severity, control outcomes and actionable evidence. Mobile stacks the summary and opens details full screen. History and AI Assistant are reserved. The provisional mark uses [revision 1](../../../../../design-system/README.md). All examples are synthetic [Scan objects](../../../../../contracts/openapi.json) with fixed scores. Affected references do not measure inventory size. No private client or network data.

| HTML | Desktop 1440×900 | Mobile 390×844 |
|---|---|---|
| [security-overview](security-overview.html) | [Desktop](previews/security-overview-desktop.png) | [Mobile](previews/security-overview-mobile.png) |
| [security-findings](security-findings.html) | [Desktop](previews/security-findings-desktop.png) | [Mobile](previews/security-findings-mobile.png) |
| [finding-details](finding-details.html) | [Desktop](previews/finding-details-desktop.png) | [Mobile](previews/finding-details-mobile.png) |
| [security-controls](security-controls.html) | [Desktop](previews/security-controls-desktop.png) | [Mobile](previews/security-controls-mobile.png) |

Playwright captures use full page height except for the modal viewport. See [design](../design.md) and [requirements](../specs/security-dashboard/spec.md).
