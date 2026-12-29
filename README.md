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


![Licence](https://img.shields.io/github/license/decaf-ts/transactional-decorators.svg?style=plastic)
![GitHub language count](https://img.shields.io/github/languages/count/decaf-ts/transactional-decorators?style=plastic)
![GitHub top language](https://img.shields.io/github/languages/top/decaf-ts/transactional-decorators?style=plastic)

[![Build & Test](https://github.com/decaf-ts/transactional-decorators/actions/workflows/jest-coverage.yaml/badge.svg?event=pull_request)](https://github.com/decaf-ts/transactional-decorators/actions/workflows/jest-coverage.yaml)
[![CodeQL](https://github.com/decaf-ts/transactional-decorators/actions/workflows/codeql-analysis.yml/badge.svg)](https://github.com/decaf-ts/transactional-decorators/actions/workflows/codeql-analysis.yml)[![Snyk Analysis](https://github.com/decaf-ts/transactional-decorators/actions/workflows/snyk-analysis.yaml/badge.svg)](https://github.com/decaf-ts/transactional-decorators/actions/workflows/snyk-analysis.yaml)
[![Release](https://github.com/decaf-ts/transactional-decorators/actions/workflows/release-on-merge-pr.yml/badge.svg?event=pull_request)](https://github.com/decaf-ts/transactional-decorators/actions/workflows/release-on-merge-pr.yml)

![Open Issues](https://img.shields.io/github/issues/decaf-ts/transactional-decorators.svg)
![Closed Issues](https://img.shields.io/github/issues-closed/decaf-ts/transactional-decorators.svg)
![Pull Requests](https://img.shields.io/github/issues-pr-closed/decaf-ts/transactional-decorators.svg)
![Maintained](https://img.shields.io/badge/Maintained%3F-yes-green.svg)

![Forks](https://img.shields.io/github/forks/decaf-ts/transactional-decorators.svg)
![Stars](https://img.shields.io/github/stars/decaf-ts/transactional-decorators.svg)
![Watchers](https://img.shields.io/github/watchers/decaf-ts/transactional-decorators.svg)

![Node Version](https://img.shields.io/badge/dynamic/json.svg?url=https%3A%2F%2Fraw.githubusercontent.com%2Fdecaf-ts%2Ftransactional-decorators%2Fmaster%2Fpackage.json&label=Node&query=$.engines.node&colorB=blue)
![NPM Version](https://img.shields.io/badge/dynamic/json.svg?url=https%3A%2F%2Fraw.githubusercontent.com%2Fdecaf-ts%2Ftransactional-decorators%2Fmaster%2Fpackage.json&label=NPM&query=$.engines.npm&colorB=purple)

Documentation available [here](https://decaf-ts.github.io/transactional-decorators/)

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


# How to Use

This guide provides examples of the main features of `@decaf-ts/transactional-decorators`.

> Decorator examples require TypeScript `experimentalDecorators` and `emitDecoratorMetadata`, plus `import "reflect-metadata";`.

## Runtime behavior and metadata access

Importing `@decaf-ts/transactional-decorators` has deliberate, declared side
effects: `src/overrides/overrides.ts` installs the `Metadata.transactionals`
and `Metadata.isTransactional` statics and the entry point registers the package
version with `Metadata.registerLibrary(PACKAGE_NAME, VERSION)`. There is no
explicit install or uninstall step:

```typescript
import { Metadata } from "@decaf-ts/transactional-decorators";

// Installed on import; no installTransactionalDecorators() call is needed.
const transactionalMethods = Metadata.transactionals(AccountService); // ["transfer", ...]
const isAnyTransactional = Metadata.isTransactional(AccountService);
```

`package.json#sideEffects` truthfully lists the root barrel and `overrides`
modules that perform this import-time registration. The earlier SAA-5410
explicit-install design (`installTransactionalDecorators()` /
`uninstallTransactionalDecorators()`, `src/introspection.ts`, and
`src/extensions.ts`) was rejected and reverted; consumers read the `Metadata`
statics directly instead of calling an installer. The P2-4 cleanup (removed
legacy callback/super-call decorators and APIs) remains in place.

## Transactional Decorator

`@transactional(...data)` wraps an async method in a transaction. It returns a Promise that resolves with the method result or rejects with its error, releasing the transaction either way.

```typescript
import { transactional } from "@decaf-ts/transactional-decorators";

class MyService {
  @transactional()
  async myTransactionalMethod(input: string) {
    // This method is executed inside a transaction.
    return input.trim();
  }
}

const result = await new MyService().myTransactionalMethod(" hi ");
```

Nested transactional calls on the bound object join the active transaction instead of submitting a new one:

```typescript
class AccountService {
  @transactional()
  async transfer(fromId: string, toId: string, amount: number) {
    await this.debit(fromId, amount);
    return this.credit(toId, amount);
  }

  @transactional()
  async debit(id: string, amount: number) {
    // ... part of the same active transaction
  }

  @transactional()
  async credit(id: string, amount: number) {
    // ... part of the same active transaction
  }
}
```

Optional arguments to `@transactional(...)` are stored as metadata on the transaction:

```typescript
@transactional({ audit: true })
async process() {
  // ...
}
```

For Decaf core persistence work (repositories, model services, adapters), prefer importing `transactional` from `@decaf-ts/core`, which coordinates the adapter `ContextLock`; this package is the standalone transaction engine plus lock primitives.

## Locks

### SynchronousLock

`SynchronousLock` queues transactions and runs at most `counter` at a time (default `1`, so strictly one-at-a-time). `onBegin`/`onEnd` callbacks run around each transaction.

```typescript
import {
  SynchronousLock,
  Transaction,
} from "@decaf-ts/transactional-decorators";

// Serialize all transactions (default)
Transaction.setLock(new SynchronousLock());

// Allow up to 5 transactions concurrently and observe lifecycle
Transaction.setLock(
  new SynchronousLock(
    5,
    async () => console.log("begin"),
    async (err) => console.log("end", err)
  )
);
```

`SynchronousLock` is the default lock created lazily by `Transaction.getLock()`.

### MultiLock

`MultiLock` owns one independent `Lock` per name. Different names run concurrently; the same name serializes. Its constructor takes no arguments.

```typescript
import { MultiLock } from "@decaf-ts/transactional-decorators";

const locks = new MultiLock();

await Promise.all([
  locks.execute(async () => doUserWork(), "users"),
  locks.execute(async () => doAuditWork(), "audit"),
]); // users and audit run independently

await locks.execute(async () => first(), "users");
await locks.execute(async () => second(), "users"); // second waits for first

await locks.acquire("reports");
try {
  // exclusive access to the "reports" lock
} finally {
  locks.release("reports");
}
```

`MultiLock` is not a concurrency counter; use `new SynchronousLock(counter)` for that.

## Manual Transaction Management

Use `Transaction.run` to execute a function inside a transaction, optionally bound to a context object:

```typescript
import { Transaction } from "@decaf-ts/transactional-decorators";

const result = await Transaction.run(async () => {
  return doWork();
});

const service = new MyService();
const resultWithContext = await Transaction.run(
  service,
  async function (this: MyService) {
    return this.myTransactionalMethod("value");
  }
);
```

Use `Transaction.push` to run a function with a given `this` inside a transaction:

```typescript
const result = await Transaction.push(
  service,
  async function (this: MyService, value: string) {
    return this.myTransactionalMethod(value);
  },
  "value"
);
```

`Transaction.submit(transaction)` submits a `Transaction` instance to the configured lock and resolves with its result. If you construct a `Transaction` manually, its action must release the transaction (`await Transaction.release()`), otherwise the lock stays held; `Transaction.run` and `Transaction.push` handle release automatically:

```typescript
const tx = new Transaction("ManualSource", "manualAction", async () => {
  try {
    return await doWork();
  } finally {
    await Transaction.release();
  }
});

const result = await Transaction.submit(tx);
```

## Timeouts

Set `Transaction.globalTimeout` (milliseconds) to guard transactions; a positive value rejects slow transactions with `TimeoutError` and releases the lock.

```typescript
import { TimeoutError, Transaction } from "@decaf-ts/transactional-decorators";

Transaction.globalTimeout = 5000;
```

## FAQ / Known Issues

- **`transactionalSuperCall` is not exported**: the old callback/super-call helper is gone. The current `@transactional()` decorator is Promise based; call `super` methods normally from async overrides.
- **`@Transactional`, `@repository`, and `FunctionType` do not exist**: class-level transaction proxying and the callback (`FunctionType`) API were removed. Use `@transactional()` on async methods and `Transaction.run` / `Transaction.push` for manual boundaries.
- **Methods always return a Promise**: `@transactional()` wraps the method with an async proxy, so callers must `await` it even if the original method body is synchronous.
- **Nested calls submit only once**: transactional calls made from a bound transactional object reuse the active transaction; the test suite asserts one `submit`/`release` for nested create/update calls.
- **`MultiLock(5)` fails / does not limit concurrency**: `MultiLock` takes no constructor arguments and manages independent named locks. Use `new SynchronousLock(5)` to allow five concurrent transactions.
- **Class name is `SynchronousLock`**: the older spelling `SyncronousLock` is not an export.
- **Manual `Transaction` hangs the lock**: if you use `new Transaction(...)` + `Transaction.submit(...)`, your action must call `await Transaction.release()` (in a `finally` block) or use `Transaction.run`/`Transaction.push`.
- **Lock choice is global**: `Transaction.setLock(...)` changes the static lock for the whole process; reset it in tests (for example back to `new SynchronousLock()`).
- **Core persistence uses core transactions**: for repositories/adapters in `@decaf-ts/core`, import `transactional` from `@decaf-ts/core` so the active `ContextLock` is coordinated.


### Related

[![decaf-ts](https://github-readme-stats.vercel.app/api/pin/?username=decaf-ts&repo=decaf-ts)](https://github.com/decaf-ts/decaf-ts)
[![core](https://github-readme-stats.vercel.app/api/pin/?username=decaf-ts&repo=core)](https://github.com/decaf-ts/core)
[![decorator-validation](https://github-readme-stats.vercel.app/api/pin/?username=decaf-ts&repo=decorator-validation)](https://github.com/decaf-ts/decorator-validation)
[![db-decorators](https://github-readme-stats.vercel.app/api/pin/?username=decaf-ts&repo=db-decorators)](https://github.com/decaf-ts/db-decorators)


### Social

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/decaf-ts/)




#### Languages

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![NodeJS](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)
![ShellScript](https://img.shields.io/badge/Shell_Script-121011?style=for-the-badge&logo=gnu-bash&logoColor=white)

## Getting help

If you have bug reports, questions or suggestions please [create a new issue](https://github.com/decaf-ts/ts-workspace/issues/new/choose).

## Contributing

I am grateful for any contributions made to this project. Please read [this](./workdocs/tutorials/Contributing.md) to get started.

## Supporting

The first and easiest way you can support it is by [Contributing](./workdocs/tutorials/Contributing.md). Even just finding a typo in the documentation is important.

Financial support is always welcome and helps keep both me and the project alive and healthy.

So if you can, if this project in any way. either by learning something or simply by helping you save precious time, please consider donating.

## License

This project is released under the [Mozilla Public License 2.0](./LICENSE.md).

By developers, for developers...
