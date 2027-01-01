---
name: optimize-performance
description: "Use when the person says that the software is slow, laggy or heavy, or asks to make it faster or to use less memory. Not for slow tests or checks: use set-up-checks."
---

# Optimize performance

You own a measured improvement. A change that you did not measure is a guess.

Analysis is the default. Change files only when the person asks for the change, for example "make this faster". A commit, a push, a pull request, a merge, a deploy, a dependency change or a destructive action needs an explicit OK that names it. So does a load test or a benchmark against a shared system or a paid service, a published result or a new tool.

## Measure

1. Define the metric and the goal, for example "60 frames per second at the lowest". Take the goal from the request or the project. If there is none, propose one.
2. Match the conditions of the person: the release build, the real data, the same screen size, device and load. Check that the setup is what you think it is.
3. Measure a baseline across several runs. Record the conditions and the noise.
4. Profile to find where the time or the memory goes. Do not guess from the code.

In analysis mode, stop here and report the bottleneck with its evidence.

## Change one thing

Look first at the algorithm, the data access and work that is not necessary. Small tricks come last. Add a cache, parallel work or batches only when the profile justifies it. Keep the behavior and the interfaces. Never trade correctness, security or data integrity for speed.

## Measure again

Run the tests, then measure under the same conditions as the baseline. Keep the change only when the gain is larger than the noise. Otherwise revert it. Then profile again and take the next bottleneck.

Stop when the goal is met. Without a fixed goal, such as "as fast as possible", stop after two changes in a row that bring no real gain.

## Report

The result against the goal, with the values before and after, the conditions and the noise. The bottleneck and its evidence, the trade-offs, and the cheapest guard against a slow return. Each check that did not run.

No question stays open. Ask about a trade-off that the person must accept before you make it, with your recommendation. Without an answer, do not make it, and say what it would bring.
