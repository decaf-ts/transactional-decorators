![Banner](./workdocs/assets/decaf-logo.svg)

## Transactional Decorators

A TypeScript library providing transaction management capabilities through decorators, locks, and utilities. It enables atomic operations, concurrency control, and error handling in TypeScript applications.

> Release docs refreshed on 2025-11-26. See [workdocs/reports/RELEASE_NOTES.md](./workdocs/reports/RELEASE_NOTES.md) for ticket summaries.

### Core Concepts

*   **`@transactional(...data)`**: A method decorator that wraps an async method in a transaction context, handling transaction creation, binding, and release.
*   **`Transaction` Class**: The core class for managing transaction lifecycle, including creation, execution, queuing, release, and manual `run`/`push` helpers.
*   **Locks**: Implementations of `TransactionLock` that control concurrency.
    *   **`Lock`**: A base mutex supporting `acquire()`, `release()`, and `execute(fn)`.
    *   **`SynchronousLock`**: Queues transactions and allows up to a configurable number to run at once (default `1`), with optional `onBegin`/`onEnd` hooks.
    *   **`MultiLock`**: Provides independent named locks (`execute(fn, name)`, `acquire(name)`, `release(name)`) so work on different names runs concurrently while the same name serializes.
*   **`TimeoutError`**: Error raised when `Transaction.globalTimeout` is exceeded.

For Decaf core persistence flows (repositories, model services, adapters), the core package exposes its own `@transactional()` that coordinates the active `ContextLock`. This package provides the standalone transaction wrapper and the lock primitives.
