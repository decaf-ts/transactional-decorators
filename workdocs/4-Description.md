### Description

The Transactional Decorators library is a standalone module that provides concurrency and transaction management primitives for TypeScript applications.

#### Core Components

- **`Transaction` class**: manages the lifecycle of transactions, including creation, execution, queuing, release, and binding to objects. It provides `Transaction.run(runnable)` / `Transaction.run(context, runnable, metadata?)`, `Transaction.push(issuer, method, ...args)`, `Transaction.submit(transaction)`, `Transaction.setLock(lock)`, `Transaction.getLock()`, `Transaction.release(err?)`, and a static `Transaction.globalTimeout` guard.
- **Lock system**:
  - `Lock`: base mutex with `acquire()`, `release()`, and `execute(func, ...args)`.
  - `TransactionLock`: interface defining the contract (`submit(transaction)`, `release(err?)`, optional `currentTransaction`) for lock implementations.
  - `SynchronousLock`: default `TransactionLock` implementation. It queues transactions and allows up to `counter` simultaneous transactions (default `1`) with an in-order queue. Constructor: `new SynchronousLock(counter?, onBegin?, onEnd?)`.
  - `MultiLock`: extends `Lock` to manage independent named locks through `execute(func, name)`, `acquire(name)`, and `release(name)`. Different names run independently; the same name serializes.
- **Decorators and helpers**:
  - `@transactional(...data)`: method decorator that wraps an async method in a transaction context, handling transaction creation, binding, and release. Optional `data` is stored as transaction metadata (`transaction.getMetadata()` returns a copy).
  - `transactionalSuperCall`, `@Transactional`, `@repository`, `FunctionType`, and the callback-based transaction API are **not** part of the current package; the current API is Promise/async based.
- **Error handling**:
  - `TimeoutError`: thrown when a transaction exceeds `Transaction.globalTimeout` (milliseconds; `<= 0` disables the timeout).
- **Import-time runtime behavior**:
  - Importing the entry point installs `Metadata.transactionals(obj)` (transactional method keys) and `Metadata.isTransactional(obj)` through `src/overrides/overrides.ts`, and registers the package version with `Metadata.registerLibrary(PACKAGE_NAME, VERSION)`.
  - `package.json#sideEffects` truthfully lists the root barrel and `overrides` modules that perform this import-time registration.
  - `src/introspection.ts` and `src/extensions.ts` were removed, and `installTransactionalDecorators`/`uninstallTransactionalDecorators` are not part of the API; the SAA-5410 explicit-install architecture was rejected and reverted.
  - The P2-4 cleanup (callback/super-call transaction APIs removed) and transaction internal metadata caching are preserved.

#### Key Features

- **Simple yet powerful locking**: `SynchronousLock` for serialized or capped concurrency, `MultiLock` for per-key locks, and a `TransactionLock` interface for custom implementations.
- **Method decoration with `@transactional()`**: add transactional behavior to async methods with a decorator.
- **Instance proxying**: `Transaction.bindToTransaction(obj)` returns a proxy that threads the active transaction into nested transactional method calls and transactional properties.
- **Transaction chaining**: transactional calls made while a transaction is active bind to the active transaction instead of submitting a new one.
- **Customizable Transaction Lock**: install any `TransactionLock` with `Transaction.setLock(...)`.
- **Error handling**: transactions are released even when the wrapped method throws; `@transactional()` rejects the returned Promise with the error.
- **Seamless integration with `db-decorators`**: used with repository methods in the module's tests.
