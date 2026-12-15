# Simmer: screens and navigation

```mermaid
flowchart LR
  home[Home] --> search[Search]
  home --> recipe[Recipe]
  search --> recipe
  home --> shopping[Shopping list]
  recipe --> shopping
  recipe -->|Start cooking| cook[Cook step]
  cook -->|Next| cook
  cook -->|Last step| done[Done]
  cook -->|Exit| recipe
  done -->|Home| home
```

The fastest path to cooking is Home, then Recipe, then Start cooking: two taps.
