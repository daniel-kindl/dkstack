---
name: dk-optimize
description: "Use when you make software faster or make it use fewer resources: speed, latency, throughput, memory, CPU, disk or network I/O, startup or responsiveness. Measures a baseline first, finds the real bottleneck, and compares before and after under the same conditions. Analysis only, unless the request asks for the change. Triggers: optimize, make this faster, performance, reduce memory, profile."
---

# Optimize performance

## Mode

- Analysis only is the default. Do not change files.
- Optimization only when the person in the session asks for the change, for example "make this faster". A request to find, assess or explain is not an OK to change code.
- A destructive action, a dependency change, a deploy or a merge needs an explicit OK that names it. Do not commit, push or open a pull request without an explicit OK.

## Measure

1. Define the goal and the metric, for example latency at p95 or peak memory.
2. Never run a load test or a benchmark against a shared system or a paid service without an explicit OK. Publishing a result or installing a tool also needs an OK.
3. Measure a baseline on a realistic workload before you change anything. Record the conditions and the noise.
4. Profile to find the real bottleneck. Do not guess.

## Optimize

1. Look first at the algorithm, the data access and work that is not necessary. Do micro-optimizations last.
2. Add caching, parallelism or batching only when the measurement justifies it.
3. Keep the behavior and the interfaces. Do not trade correctness, security or data integrity for speed.
4. Make one change at a time. Run the tests, then measure again under the same conditions.
5. Revert a change that gives no real gain.

## Report

The bottleneck and its evidence, the before and after values with the relative gain and the noise, and the trade-offs. Name each check that did not run.
