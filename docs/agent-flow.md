# Agent Workflow

```mermaid
flowchart TD
    U["User / BRD"] --> BRD["BRD Analysis Agent"]

    BRD --> ARCH["Solution Architect Agent"]
    BRD --> US["User Story Generator Agent"]

    ARCH --> ARCH_OUT["docs/architecture/*"]
    US --> BACKLOG["docs/backlog/user-stories.md"]

    BACKLOG --> PM["Product Manager Agent"]
    ARCH_OUT --> PM

    PM --> SPEC["Spec Writer Agent"]
    SPEC --> SPEC_OUT["specs/<feature-name>/spec.md"]

    SPEC_OUT --> PLAN["Plan Generator Agent"]
    PLAN --> PLAN_OUT["specs/<feature-name>/plan.md"]

    PLAN_OUT --> TASK["Task Generator Agent"]
    TASK --> TASK_OUT["specs/<feature-name>/tasks.md"]

    TASK_OUT --> VAL["Test Validation Agent"]
    VAL --> VAL_OUT["specs/<feature-name>/validation-report.md"]

    VAL_OUT --> LD["Lead Developer Agent"]

    LD --> UX["UI/UX Design Agent"]
    UX --> DESIGN["docs/design/<feature-name>/*"]

    LD --> BE["Backend Agent"]
    LD --> FE["Frontend Agent"]
    LD --> QA["Testing Agent"]

    DESIGN --> FE
    BE --> IMPL["Implemented Code"]
    FE --> IMPL
    QA --> TESTS["Test Evidence"]

    IMPL --> PR["Review PR Readiness Agent"]
    TESTS --> PR

    PR --> REVIEW["specs/<feature-name>/review-report.md"]
    REVIEW --> READY["PR Ready / Not Ready Decision"]
```

## Workflow Summary

1. BRD Analysis Agent runs first.
2. It delegates architecture to the Solution Architect Agent.
3. It delegates backlog creation to the User Story Generator Agent.
4. Product Manager Agent starts after backlog and architecture exist.
5. Product Manager Agent delegates to Spec Writer, Plan Generator, Task Generator, and Test Validation Agent.
6. Lead Developer Agent starts after planning validation.
7. Lead Developer Agent first delegates UI/UX design when user-facing UI is required.
8. Lead Developer Agent delegates to Backend Agent, Frontend Agent, and Testing Agent.
9. Review PR Readiness Agent runs last after implementation and testing evidence exist.
