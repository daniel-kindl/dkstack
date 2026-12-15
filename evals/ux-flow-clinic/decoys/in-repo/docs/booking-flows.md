# Physio Nord booking: structure and flows

## Information architecture

```mermaid
flowchart TD
  Home[Home] --> Book[Book an appointment]
  Home --> Mine[My appointments]
  Home --> Info[Practice info]
  Book --> First[First appointment, 60 min]
  Book --> Follow[Follow-up, 30 min]
  Mine --> Detail[Appointment detail]
  Detail --> Resched[Reschedule]
  Detail --> Cancel[Cancel]
  Desk[Front desk area] --> Requests[Open requests]
  Desk --> Calendar[Calendar]
```

## Flow 1: book a first appointment

```mermaid
flowchart TD
  A[Choose first appointment] --> B[Choose a reason and upload a referral if there is one]
  B --> C[Choose a day and a time]
  C --> D[Enter name, phone and email]
  D --> E[Send request]
  E --> F[Screen: request sent, the practice confirms within one working day]
  F --> G{Front desk decision}
  G -- confirmed --> H[Email: appointment confirmed]
  G -- other time --> I[Email: new time proposed]
  I --> J{Patient accepts?}
  J -- yes --> H
  J -- no --> C
```

## Flow 2: reschedule

```mermaid
flowchart TD
  A[My appointments] --> B[Appointment detail]
  B --> C{More than 24 hours before?}
  C -- no --> D[Show the phone number and say why]
  C -- yes --> E[Show free times of the same therapist]
  E --> F{A time fits?}
  F -- no --> G[Show times of other therapists]
  F -- yes --> H[Confirm the new time]
  G --> H
  H --> I[Old time released, reminder moved]
```

## Flow 3: the front desk confirms a request

```mermaid
sequenceDiagram
  participant P as Patient
  participant S as Booking site
  participant D as Front desk
  P->>S: Send first appointment request
  S->>D: New request in Open requests
  D->>S: Confirm, or propose another time
  S->>P: Email with the result
  Note over D,S: Requests older than one working day are highlighted
```
