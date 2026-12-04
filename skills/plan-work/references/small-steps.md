# Small steps

This rule comes from the topic "Don't Outrun Your Headlights" (Topic 27) in The Pragmatic Programmer.

Take small steps. Get feedback after each step.

Reason: feedback shows you where you are. A large step goes past what you can check, so errors grow before you see them.

## Rules

- Make each step small enough that one check can show if it is correct.
- Get feedback after each step: a test result, a check or a review.
- Do the next step only when the feedback is good.

## Related rules

- The TDD loop of the `implement` skill gives feedback after each small step.
- Small commits and short-lived branches give feedback through review.
- Select the smallest design that works.
- Do not build for future requirements (YAGNI).

## Good example

You add a feature. You write one failing test, make it pass and run the checks. You open a small pull request and get a review. Then you start the next part.

## Bad example

You add a plugin system and three options for cases that nobody asked for. You write all the code before you run a test. The first review finds a wrong assumption in the base design.
