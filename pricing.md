# AppGuard Pricing Strategy

**Document status:** Proposed pricing hypothesis — not yet validated  
**Product:** AppGuard  
**Market:** Initial focus on Android developers, software agencies, and startup engineering teams, with later expansion into fintech, healthcare, education, and enterprise organisations.

---

## 1. Pricing objectives

AppGuard pricing should support a developer-first adoption path while reflecting the value of a complete security assurance workflow:

1. Upload an Android APK and run a security analysis.
2. Review findings with technical evidence and clear confidence indicators.
3. Assign and track remediation work.
4. Retest updated application versions.
5. Verify whether security issues were fixed, remain unresolved, or are inconclusive.
6. Share technical and executive reports with relevant stakeholders.

The product should not compete only on the number of scanner rules or scans. Its commercial value is the reduction of time spent interpreting scanner output and the ability to demonstrate verified remediation.

Pricing should therefore be based primarily on **applications, scan usage, team collaboration, and assurance workflow capabilities**, rather than charging for every individual finding.

### Pricing principles

- Make it possible for an individual developer to evaluate AppGuard without a sales call.
- Keep plan limits understandable and visible before a scan is started.
- Do not make critical security information inaccessible solely to encourage an upgrade.
- Charge more for collaboration, higher usage, governance, and organisational assurance.
- Avoid unlimited scanning in plans where infrastructure cost and abuse cannot be controlled.
- Provide a clear upgrade path from an individual developer to a multi-application team.
- Treat all prices in this document as hypotheses until validated with real customers.

---

## 2. Proposed pricing model

Use a hybrid subscription model:

- **Free:** product discovery and limited recurring use.
- **Developer:** individual developers and small projects.
- **Team:** agencies and engineering teams managing multiple applications.
- **Enterprise:** organisations requiring higher limits, governance, security reviews, and contractual support.

The primary billing unit should be an **application slot**: one registered Android application and its associated versions and scan history. A new version of the same application should not consume another application slot.

Scans should have plan-specific monthly allowances, with optional top-ups or an upgrade when customers need more capacity.

### Proposed monthly plans

| Feature | Free | Developer | Team | Enterprise |
|---|---:|---:|---:|---:|
| Indicative monthly price | ₦0 | ₦15,000–₦30,000 | ₦60,000–₦150,000 | Custom |
| Application slots | 1 | 2 | 10 | Negotiated |
| Monthly scans | 3 | 20 | 100 | Negotiated |
| Workspace members | 1 | 1 | 5 | Negotiated |
| APK static analysis | Yes | Yes | Yes | Yes |
| Findings and evidence review | Basic | Full | Full | Full |
| Taxonomy classification | Yes, with unknown status where needed | Yes | Yes | Yes |
| Remediation tracking | Basic | Yes | Yes | Yes |
| Retesting and version comparison | Limited | Yes | Yes | Yes |
| PDF reports | Basic | Yes | Yes | Yes |
| CSV/XLSX export | No | CSV | CSV/XLSX | CSV/XLSX |
| Scan history | Limited | 90 days | 12 months | Configurable |
| Team assignments and comments | No | No | Yes | Yes |
| Audit log | Basic activity | Basic activity | Workspace audit history | Advanced audit and retention options |
| Priority support | No | Standard | Priority | Contractual |
| Integrations | No | Planned/limited | Selected integrations | Custom/negotiated |

**Important:** These are initial packaging proposals, not implemented entitlements. Confirm actual scan infrastructure costs, report-generation costs, storage consumption, and customer demand before publishing them as final prices.

---

## 3. Plan definitions

### 3.1 Free — ₦0/month

**Target customer:** Students, independent developers, and teams evaluating AppGuard.

**Purpose:** Let a user experience the complete core workflow on a small scale and understand the quality of AppGuard's evidence and remediation process.

Included:

- One application slot.
- Up to three scans per month.
- APK static analysis.
- Basic findings dashboard.
- Finding classification, including `unknown` or `not_assessed` where evidence is insufficient.
- Basic evidence details.
- Basic remediation status tracking.
- Limited retest capability.
- Basic PDF report.
- Limited scan history.

Suggested limitations:

- One workspace member.
- No team assignments or collaboration.
- No bulk exports.
- No advanced audit history.
- No priority support.

The Free plan should not hide the evidence needed to understand a reported security issue. Its limits should primarily concern volume, history, and collaboration.

### 3.2 Developer — ₦15,000–₦30,000/month

**Target customer:** Independent Android developers, consultants, and small product teams with one primary developer.

**Purpose:** Support regular security checks during application development and release preparation.

Included:

- Two application slots.
- Up to 20 scans per month.
- Full static-analysis findings and evidence review.
- Taxonomy classification and evidence grades.
- Remediation tracking.
- Retesting and version comparisons.
- PDF reports.
- CSV export.
- 90-day scan history.
- Standard support.

This plan should make AppGuard useful throughout an individual developer's release cycle, not only for a one-time assessment.

### 3.3 Team — ₦60,000–₦150,000/month

**Target customer:** Software agencies, startups, and engineering teams responsible for multiple Android applications.

**Purpose:** Make AppGuard a shared security workflow for developers, reviewers, and engineering leads.

Included:

- Ten application slots.
- Up to 100 scans per month.
- Five workspace members.
- Role-based workspace access.
- Finding assignments and ownership.
- Remediation comments and activity history.
- Retesting and version comparisons.
- PDF, CSV, and XLSX exports.
- 12-month scan history.
- Workspace audit history.
- Priority support.
- Selected integrations as they become available.

The Team plan should emphasise coordination and visibility. A team should be able to see who owns a finding, what action was taken, and whether the fix was verified.

### 3.4 Enterprise — Custom pricing

**Target customer:** Larger organisations and regulated or security-conscious businesses managing multiple applications and teams.

**Purpose:** Support organisational scale, governance, procurement, and assurance requirements.

Potential capabilities, subject to implementation and commercial validation:

- Negotiated application and scan allowances.
- Multiple workspaces or business units.
- Custom member and role limits.
- Advanced audit and retention controls.
- Custom report requirements.
- Security and procurement documentation.
- Contractual support and service expectations.
- Custom onboarding.
- Integration requirements assessed individually.
- Deployment and data-residency discussions where supported.

Do not advertise capabilities such as SSO, private deployment, dedicated infrastructure, compliance certification, or guaranteed SLAs until they are actually available and operationally supported.

Enterprise pricing should be based on usage, operational requirements, support expectations, and contractual obligations rather than an arbitrary fixed amount.

---

## 4. Billing and usage rules

Clear usage rules are essential to avoid customer confusion.

### Application slots

- An application slot represents one logical Android application.
- Different versions of the same application belong to the same application record.
- A package-name change or a distinct application should be treated as a separate application, subject to a documented rule.
- Deleting an application should not silently erase records that must be retained for billing, audit, or security purposes.
- Reusing a slot should follow the workspace's retention and deletion policy.

### Scan counting

A scan should count against the monthly allowance when the scan job has passed intake validation and analysis has started.

Recommended rules:

- Invalid uploads rejected before analysis should not consume a scan.
- A platform or scanner infrastructure failure should not consume a scan.
- A user-cancelled scan should follow a clearly documented policy; preferably do not charge if analysis did not meaningfully begin.
- A successfully completed scan consumes one scan.
- A retest consumes one scan because it uses analysis infrastructure.
- Retrying a failed infrastructure job should not double-charge the customer.
- Duplicate requests protected by an idempotency key should not create duplicate billable scans.

Show users their remaining scan allowance before they start a scan.

### Monthly reset

- Monthly allowances reset on the subscription renewal date.
- Unused scans do not roll over by default.
- If rollover is later introduced, define a cap and expiration period.
- Downgrades should take effect at the next renewal unless a customer explicitly chooses an immediate change and the billing system supports it.
- If a workspace exceeds a plan's application or member limit after downgrading, existing data should remain readable; prevent new additions until the workspace is within the new limits.

### Overage handling

For the MVP, prefer a hard limit with an upgrade prompt over automatic overage billing.

Possible future options:

- Purchase a scan top-up.
- Upgrade to the next plan.
- Request a temporary usage increase.
- Move to a negotiated Enterprise allowance.

Never charge an overage without clearly presenting the price and obtaining the required customer consent.

---

## 5. Annual billing

Annual billing can be introduced after monthly pricing and willingness to pay have been validated.

Potential approach:

- Offer an annual payment equivalent to 10 months of the monthly subscription.
- Present the effective monthly price alongside the annual total.
- Make renewal date, cancellation terms, and refund policy clear.
- Do not introduce annual-only features that make monthly plans misleading.

The proposed discount is a hypothesis and should be reviewed against cash-flow needs and payment-provider fees.

---

## 6. Add-ons and future monetisation

Avoid launching too many add-ons in the MVP. First validate the core subscription tiers.

Potential future add-ons:

| Add-on | Potential billing basis | Notes |
|---|---|---|
| Additional application slots | Per application/month | For customers who exceed their plan's application allowance |
| Additional scan packs | Fixed scan bundle | Useful for temporary release or audit peaks |
| Extended scan retention | Storage and retention tier | Price according to actual storage and operational cost |
| Additional team seats | Per seat/month | Only after collaboration features are mature |
| Assisted security review | Per engagement | Human-led review must be clearly distinguished from automated analysis |
| Custom reporting | Per engagement or Enterprise | Only where the report requirements create meaningful additional work |

Do not sell dynamic testing, penetration testing, source-code analysis, continuous CI/CD scanning, or AI-generated remediation as available add-ons until those capabilities have been built and validated.

---

## 7. Pricing page requirements

The public pricing page should help a visitor choose a plan without requiring them to understand the internal architecture.

### Page structure

1. **Headline:** Security assurance that fits the way your team builds Android apps.
2. **Supporting text:** Analyse APKs, review evidence, track remediation, and verify fixes.
3. Monthly/annual billing toggle, when annual billing is supported.
4. Four plan cards: Free, Developer, Team, Enterprise.
5. Clear application and scan allowances.
6. Feature comparison table.
7. Explanation of what counts as a scan.
8. FAQ.
9. Clear calls to action.

### Recommended calls to action

- Free: **Get started free**
- Developer: **Choose Developer**
- Team: **Choose Team**
- Enterprise: **Talk to sales**

Do not use fake scarcity, fabricated customer logos, unsupported security claims, or misleading “unlimited” labels.

### Pricing FAQ

**What counts as an application?**  
An application is one logical Android product registered in a workspace. Its versions and scan history remain associated with that application.

**What counts as a scan?**  
A scan is an analysis job that begins processing a valid APK. Retests also count because they use analysis resources. Platform failures and uploads rejected before analysis should not consume an allowance.

**Do failed scans use my allowance?**  
A scan rejected during validation or stopped by a platform infrastructure failure should not consume an allowance. The exact treatment of user-cancelled scans should be stated in the billing policy.

**Can I scan multiple versions of the same application?**  
Yes. Versions belong to the same application record, and the plan's scan allowance applies to each analysis.

**Can I change my plan?**  
Customers should be able to upgrade when needed. Downgrades should take effect at the next renewal and should not delete existing security records.

**Does AppGuard guarantee that my application is secure?**  
No. Automated analysis can identify indicators and evidence of potential security weaknesses, but it cannot prove the absence of vulnerabilities. Results depend on the analysis methods, artefacts, configuration, and testing conditions. AppGuard should communicate uncertainty and evidence limitations clearly.

**Can I cancel?**  
The billing interface and terms should clearly state how cancellation works, when access changes, and how customer data is retained or deleted.

---

## 8. Unit economics and pricing validation

Do not finalise prices based only on competitor pricing or assumed customer budgets. AppGuard's cost structure must be measured.

Track the following cost drivers:

- CPU and memory consumed by APK analysis.
- Average scan duration and worker utilisation.
- Storage used by uploaded APKs and extracted evidence.
- Report-generation and export costs.
- Database and queue infrastructure.
- Support time per workspace.
- Payment processing fees.
- Security operations, monitoring, and abuse prevention.

### Internal metrics

| Metric | Why it matters |
|---|---|
| Average infrastructure cost per completed scan | Establishes the variable cost of usage |
| Average storage per application | Helps model retention cost |
| Scans per active workspace/month | Informs plan allowances |
| Scan completion rate | Measures platform reliability |
| Gross margin by plan | Shows whether pricing is sustainable |
| Support hours per paying workspace | Identifies high-touch plans |
| Free-to-paid conversion | Tests the acquisition funnel |
| Paid retention and churn | Tests recurring value |
| Verified remediation rate | Measures the product's central customer outcome |

Set plan limits only after observing real usage. Avoid an allowance that makes normal customer workflows unprofitable or discourages the retesting behaviour that differentiates AppGuard.

---

## 9. Customer discovery and validation

The proposed prices are not validated market facts. Before committing to them:

1. Interview 15–20 Android developers, consultants, and agency teams.
2. Ask how they currently assess APK security and what happens after a scanner reports an issue.
3. Identify how often they scan, how many applications they manage, and who reviews findings.
4. Demonstrate AppGuard's evidence, remediation, and retesting workflow.
5. Ask what they currently spend in money and engineering time on comparable work.
6. Test the Free, Developer, and Team packaging with real usage.
7. Offer paid pilots rather than relying only on hypothetical willingness-to-pay answers.
8. Record objections, requested limits, and reasons for upgrading or declining.

### Initial founder-led validation

Start with 30–50 Android developers and software agencies.

Suggested process:

- Identify teams that actively maintain Android applications.
- Offer an authorised assessment using an APK they are permitted to share.
- Present the findings and explain the evidence limitations.
- Help the team select a small number of remediation priorities.
- Retest the updated APK.
- Ask whether the verified workflow saves enough time or creates enough assurance to justify a recurring subscription.
- Invite qualified teams into a paid pilot.

Never scan an application without permission from someone authorised to provide the APK for analysis.

### Key validation question

**Would a development team pay for evidence-backed findings, remediation tracking, and verified retesting—not merely another automated scanner report?**

This question should guide pricing experiments and product prioritisation.

---

## 10. Launch recommendation

For the first controlled release:

- Keep Free available to reduce evaluation friction.
- Test Developer within the ₦15,000–₦30,000/month range.
- Test Team within the ₦60,000–₦150,000/month range.
- Quote Enterprise individually.
- Avoid complex add-ons and automatic overages.
- Review actual scan consumption and infrastructure cost every month.
- Revisit allowances after the first five to ten active pilot teams have completed a remediation cycle.

The first commercial milestone is not maximising subscription revenue. It is proving that teams repeatedly use AppGuard to identify, prioritise, remediate, and verify security issues—and are willing to pay to keep doing so.

---

## 11. Pricing decisions still requiring validation

| Decision | Current proposal | Validation required |
|---|---|---|
| Primary billing unit | Application slot | Confirm that customers understand and accept it |
| Usage unit | Monthly scans | Validate typical scan and retest frequency |
| Free allowance | 1 app, 3 scans/month | Measure whether it enables meaningful evaluation without excessive cost |
| Developer price | ₦15k–₦30k/month | Test willingness to pay |
| Team price | ₦60k–₦150k/month | Test agency and team budgets |
| Annual discount | 2 months free | Validate cash-flow and retention impact |
| Scan rollover | None initially | Assess customer feedback |
| Overage billing | Disabled initially | Prefer predictable billing until usage is understood |
| Enterprise pricing | Custom | Validate procurement and support requirements |

**Final status:** Treat all figures, limits, and packaging in this document as proposed experiments. Publish final prices only after validating customer demand, actual infrastructure costs, and the capabilities available in the released product.
