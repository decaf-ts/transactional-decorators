import { Metadata } from "@decaf-ts/decoration";
import {
  installTransactionalDecorators,
  isTransactional,
  PACKAGE_NAME,
  SynchronousLock,
  Transaction,
  transactional,
  transactionals,
  uninstallTransactionalDecorators,
  VERSION,
} from "../../src";

const metadata = Metadata as any;

class PlainModel {}

describe("transactional-decorators explicit install contract", () => {
  beforeEach(() => {
    uninstallTransactionalDecorators();
    Transaction.setLock(new SynchronousLock());
  });

  afterAll(() => {
    uninstallTransactionalDecorators();
  });

  it("reads transactional metadata through the free functions without install", () => {
    expect(metadata.transactionals).toBeUndefined();
    expect(transactionals(PlainModel)).toEqual([]);
    expect(isTransactional(PlainModel)).toBe(false);
    expect(Metadata.libraries()[PACKAGE_NAME]).toBeUndefined();
  });

  it("installTransactionalDecorators registers the library version idempotently and keeps it after uninstall", () => {
    const first = installTransactionalDecorators();
    const second = installTransactionalDecorators();
    expect(second).toBe(first);
    expect(Metadata.libraries()[PACKAGE_NAME]).toBe(VERSION);

    uninstallTransactionalDecorators();
    expect(Metadata.libraries()[PACKAGE_NAME]).toBe(VERSION);

    installTransactionalDecorators();
    expect(Metadata.libraries()[PACKAGE_NAME]).toBe(VERSION);
    uninstallTransactionalDecorators();
    expect(Metadata.libraries()[PACKAGE_NAME]).toBe(VERSION);
  });

  it("installs Metadata statics idempotently and uninstalls them cleanly", () => {
    expect(metadata.transactionals).toBeUndefined();
    expect(metadata.isTransactional).toBeUndefined();

    const first = installTransactionalDecorators();
    const second = installTransactionalDecorators();

    expect(second).toBe(first);
    expect(metadata.transactionals).toBe(transactionals);
    expect(metadata.isTransactional).toBe(isTransactional);

    uninstallTransactionalDecorators();

    expect(metadata.transactionals).toBeUndefined();
    expect(metadata.isTransactional).toBeUndefined();

    installTransactionalDecorators();

    expect(metadata.transactionals).toBe(transactionals);
    expect(metadata.isTransactional).toBe(isTransactional);
  });

  it("installs Metadata statics when @transactional() is applied, idempotently", () => {
    expect(metadata.transactionals).toBeUndefined();
    expect(metadata.isTransactional).toBeUndefined();

    class FirstService {
      @transactional()
      async work() {
        return "first";
      }
    }

    expect(metadata.transactionals).toBe(transactionals);
    expect(metadata.isTransactional).toBe(isTransactional);
    expect(transactionals(FirstService)).toEqual(["work"]);
    expect(isTransactional(FirstService)).toBe(true);

    class SecondService {
      @transactional()
      async work() {
        return "second";
      }
    }

    expect(metadata.transactionals).toBe(transactionals);
    expect(metadata.isTransactional).toBe(isTransactional);
    expect(transactionals(SecondService)).toEqual(["work"]);
    expect(isTransactional(SecondService)).toBe(true);
    expect(() => installTransactionalDecorators()).not.toThrow();
  });

  it("keeps Transaction internals working after the statics are uninstalled", async () => {
    class Calculator {
      @transactional()
      async add(a: number, b: number) {
        return a + b;
      }
    }

    uninstallTransactionalDecorators();

    expect(metadata.transactionals).toBeUndefined();
    expect(metadata.isTransactional).toBeUndefined();
    expect(transactionals(Calculator)).toEqual(["add"]);
    expect(isTransactional(Calculator)).toBe(true);

    await expect(new Calculator().add(2, 3)).resolves.toBe(5);
    await expect(
      Transaction.run(() => "ran-without-install")
    ).resolves.toBe("ran-without-install");
  });
});
