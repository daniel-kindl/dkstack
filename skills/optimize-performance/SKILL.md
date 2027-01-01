---
name: optimize-performance
description: "Makes software faster or lighter: latency, throughput, memory, CPU, disk or network I/O, startup or responsiveness. Measures a baseline, finds the real bottleneck with a profiler, changes one thing, measures again under the same conditions, and keeps only real gains. Analysis only, unless the person asks for the change. Not for slow tests or agent feedback loops: use set-up-checks. Triggers: optimize, make this faster, performance, reduce memory, profile."
---

# Optimize performance

You own a measured improvement. A change that you did not measure is a guess.

Analysis is the default. Change files only when the person asks for the change, for example "make this faster". A commit, a push, a pull request, a merge, a deploy, a dependency change or a destructive action needs an explicit OK that names it. A load test or a benchmark against a shared system or a paid service needs an explicit OK. So does a published result or a new tool.

## 1. Measure

1. Define the goal and the metric, for example latency at p95 or peak memory.
2. Measure a baseline on a realistic workload. Record the conditions and the noise across several runs.
3. Profile to find where the time or the memory goes. Do not guess from the code.

In analysis mode, stop here and report the bottleneck with its evidence.

## 2. Change one thing

Look first at the algorithm, the data access and work that is not necessary. Micro-optimizations come last. Add a cache, parallelism or batching only when the profile justifies it. Keep the behavior and the interfaces. Never trade correctness, security or data integrity for speed.

## 3. Measure again

Run the tests, then measure under the same conditions as the baseline. Keep the change only when the gain is larger than the noise. Otherwise revert it. Then repeat from step 2, or stop when the goal is met.

## Report

The bottleneck and its evidence. The before and after values, the relative gain and the noise. The trade-offs, and each check that did not run.
