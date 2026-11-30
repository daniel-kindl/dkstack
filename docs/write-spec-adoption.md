# Using the write-spec skill

Follow the [skill](../skills/write-spec/SKILL.md) and its single [template](../skills/write-spec/references/spec-template.md). The design authority is [issue #396](https://github.com/daniel-kindl/dkstack/issues/396).

## Start

Use `write-spec` for a new product, technical integration or bounded feature that needs a written specification. The agent chooses project-level or tactical scope. Clarification precedes authoring. independent review precedes owner approval. planning follows **explicit approval**.

Store the current approved text in the issue body when GitHub Issues is available. Preserve each approved full version in a distinct issue comment and link approval to that exact snapshot. In local repositories use an identified canonical file and a versioned Git commit. Isolate substantive drafts from approved baselines.

## Local checks

Check an example or authored document:

```bash
node skills/write-spec/scripts/check-spec.mjs skills/write-spec/references/examples/integration.md
node --test test/write-spec.test.mjs
npm run check:skills
npm run check:skill-evals
```

The structural checker validates mandatory headings and fields, ID uniqueness and basic R-to-AC links. It rejects approved or review-ready states lacking review evidence or unresolved-field declarations. It does **not** prove feasibility, truth of citations, completeness, actual independence or the authenticity of approvals. Those checks require research, independent review and owner evidence. Draft checks can PASS for structure while readiness remains false.

The [evaluation suite](../evals/skill-cases.json) includes positive, negative and ambiguous-need scenarios. Run it with a real agent adapter and an independent grader as the [evaluation guide](skill-evaluation-cases.md) describes. Label every unexecuted live scenario **NOT RUN**.

## Compatibility and upkeep

The [Agent Skills interoperability guide](agent-skills-compatibility.md) defines client hints, the reference validator and offline packaging. Install from the released `v1` branch, not from an unreviewed PR. After a release, installed clients need an explicit update. When triggers or requirements change, update skill metadata, template, examples, evaluation cases, cross-skill handoffs and automated tests together. Preserve previous approved specs and their exact approval records.

## Examples

- [Small tactical feature](../skills/write-spec/references/examples/small-feature.md)
- [New product](../skills/write-spec/references/examples/new-product.md)
- [External integration and failures](../skills/write-spec/references/examples/integration.md)

Examples are draft demonstrations. none is owner-approved for implementation.
