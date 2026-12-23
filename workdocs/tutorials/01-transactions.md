### Transactions

The repository provides a solution to synchronize transactions, which is useful when concurrency is not handled well.

#### Used Decorators and APIs

- Method decorator
  - `@transactional(...data)`: tags an async method as transactional. It creates a transaction when none is active and binds nested transactional calls to the same transaction. Optional arguments are stored as transaction metadata.
- Classes
  - `Transaction`: manages transaction lifecycle, queuing, release, and helpers (`Transaction.run`, `Transaction.push`, `Transaction.submit`, `Transaction.setLock`).
  - `SynchronousLock`, `MultiLock`, `Lock`: lock primitives implementing `TransactionLock` or providing mutex behavior.

#### How it works

When a method is decorated with `@transactional()`:

- If there is no active transaction, a new `Transaction` is created and submitted to the configured lock.
- If a transaction is active for the bound object/context, the call is attached to that transaction and executed within it.
- The decorator invokes the original method with `this` bound to a transaction-aware proxy (`Transaction.bindToTransaction`). Transactional methods and transactional properties on that proxy carry the active transaction into nested calls.
- When the outermost call finishes, the transaction is released; errors are propagated and the lock is released too.

#### How to Use

Transactional methods must be async:

```ts
import {
  transactional,
  Transaction,
} from "@decaf-ts/transactional-decorators";

export class AccountsRepository {
  @transactional()
  async create(account: { id: string; balance: number }) {
    // persist account
    return account;
  }

  @transactional()
  async update(account: { id: string; balance: number }) {
    // persist account
    return account;
  }
}

export class TransferService {
  constructor(private readonly accounts: AccountsRepository) {}

  @transactional()
  async transfer(fromId: string, toId: string, amount: number) {
    // nested transactional calls join this same transaction
    await this.accounts.update({ id: fromId, balance: amount });
    return this.accounts.update({ id: toId, balance: amount });
  }
}
```

When `transfer` runs, the two nested `update` calls do not submit new transactions; the outer call owns the single transaction lifecycle.

For manual boundaries, use `Transaction.run` or `Transaction.push`:

```ts
const result = await Transaction.run(async () => {
  return doCriticalWork();
});

const service = new TransferService(accounts);
await Transaction.push(service, async function (this: TransferService) {
  return this.transfer("a", "b", 10);
});
```

If you construct a `Transaction` directly, its action must release the transaction itself (for example with `await Transaction.release()` in a `finally` block); `Transaction.run` and `Transaction.push` handle release for you.

#### Locks

```ts
import {
  MultiLock,
  SynchronousLock,
  Transaction,
} from "@decaf-ts/transactional-decorators";

// Serialize transactions (default counter is 1)
Transaction.setLock(new SynchronousLock());

// Allow up to five transactions concurrently
Transaction.setLock(new SynchronousLock(5));

// Independent named locks: different names run concurrently
const locks = new MultiLock();
await Promise.all([
  locks.execute(async () => workA(), "accounts"),
  locks.execute(async () => workB(), "audit"),
]);
```

`MultiLock` is for per-key lock separation; `SynchronousLock(counter)` is for limiting concurrent transactions.
