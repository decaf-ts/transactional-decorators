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
