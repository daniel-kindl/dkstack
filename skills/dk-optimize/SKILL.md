---
name: dk-optimize
description: "Use when you make software faster or make it use fewer resources: speed, latency, throughput, memory, CPU, disk or network I/O, startup or responsiveness. Measures a baseline first, finds the real bottleneck, and compares before and after under the same conditions. Analysis only, unless the request asks for the change. Triggers: optimize, make this faster, performance, reduce memory, profile."
---

# Optimize performance

Use when you make software faster or make it use fewer resources. Measure first, change what the measurements show, and prove the result.

- To diagnose a failure or a performance regression, use the `dk-debug` skill if it is installed.
- To assess a whole system, read-only, use the `dk-audit` skill if it is installed.
- To build a planned feature, use the `dk-build` skill.

This skill works alone. It needs no other skill, no network and no earlier step.

## Modes

- Analysis only: the default. Measure, find the bottlenecks and propose changes. Do not change code.
- Optimization: only when the person asks for the change or gives an OK to change code.

A request to investigate performance does not give permission to change code. A request to make named code faster or smaller, for example "make this faster", is the OK for the optimization mode, in the scope of the request. Only the person in the session can make such a request.

These actions need an explicit OK, also in the optimization mode:

- The installation of a tool or a dependency.
- A benchmark or a load test with a large external effect, for example on a shared system or a paid service.
- A change to behavior, an interface or the compatibility.
- In the analysis only mode: a benchmark, a profile setup or instrumentation that adds or changes files. Remove it when the analysis is done.

Do not commit, push, open a pull request or publish a result without an explicit OK for that action.

## Measure

1. Learn the context: the architecture, the workloads, the target platforms, the performance requirements, the constraints and the existing benchmarks.
2. Use the goals, budgets or service-level objectives that exist. If there are none, select the metrics that matter for the workload.
3. Measure a baseline before you change code. Do not trust intuition when you can measure.
4. Use representative workloads: inputs, sizes, concurrency and hardware. Keep synthetic results apart from results that are like production.
5. Make the measurements reliable:
   - Control the environment, the warmup, the caches and the overhead of the instrumentation.
   - Repeat the measurement, and record the noise.
6. Profile or trace the real execution. Find the bottleneck that has the largest measured effect.

## Analyze

1. Rank the possible changes by the gain, the effect on users, the work, the risk and the added complexity. Do not optimize too early.
2. Look first at the algorithm, the data access, work that is not necessary and simpler execution paths. Do micro-optimizations last.
3. Look at the areas that apply:
   - Memory and resources: allocations, retention, pooling, leaks, garbage collection, lifetimes and memory pressure.
   - Concurrency: add parallelism, batching, caching or asynchronous work only when the measurements justify it. Check contention, consistency and overhead.
   - Caching and persistence: invalidation, consistency, memory cost, queries, indexes and storage.

## Optimize

Do this part only in the optimization mode.

1. Keep the behavior, the interfaces and the compatibility.
2. Do not make correctness, security, reliability, accessibility or data integrity worse for speed.
3. Make one change at a time. After each change, check the changed components and their consumers:
   - The functional and regression tests.
   - The performance and resource measurements.
4. Compare before and after under the same conditions. Give the absolute values, the relative gain, the noise and the trade-offs.
5. If a change gives no real gain, or causes a regression that is not acceptable, change it or revert it. Do not keep speculative changes.

Follow the [engineering standards](references/engineering-standards.md).

Stop when the goal is met, or when more gain costs more than it is worth.

## Subagents

For a hard topic, for example profiling, a database, concurrency or one platform, you can start one subagent for each topic. Give each a brief that is complete without your context:

- The workload, the baseline and the topic.
- The paths to read and the measurements that it can run.
- What to report: measurements with their conditions and noise, and the bottlenecks that they show. A word limit, for example 300 words.
- This line: "Report to me only. Do not change files, commit, push or post. Do not run a load test against a shared system."

Start each subagent with tier medium, effort high. The `dk-delegate` skill maps each tier to a model. Measure each important result again before you use it. You own the result.

If you cannot start subagents, investigate the topics one at a time.

## Report

- The bottlenecks, with the measurements that show them.
- In the analysis only mode: the proposed changes, in the order of value and risk.
- In the optimization mode: the changes, the before and after values with the noise, and the trade-offs. The checks that ran, with their results.
- Each regression and each check that did not run.
- The limits of the measurements, for example a synthetic workload or different hardware.
