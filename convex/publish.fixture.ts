import type { DocumentFinding } from './model/content/rules'

/**
 * A publish outcome with its warnings left out, for tests about what blocks:
 * warnings such as missing translations come with most test documents.
 */
export function keepBlockingFindings<
  Outcome extends { findings?: DocumentFinding[] },
>(outcome: Outcome): Outcome {
  return outcome.findings === undefined
    ? outcome
    : {
        ...outcome,
        findings: outcome.findings.filter(
          (finding) => finding.severity === 'block',
        ),
      }
}
