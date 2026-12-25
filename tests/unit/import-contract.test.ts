import { Metadata } from "@decaf-ts/decoration";
import * as transactionalDecorators from "../../src";

const metadata = Metadata as any;

describe("transactional-decorators import contract", () => {
  it("does not install Metadata statics merely by importing the package entry", () => {
    expect(metadata.transactionals).toBeUndefined();
    expect(metadata.isTransactional).toBeUndefined();
  });

  it("exposes introspection and extension controls on the package entry", () => {
    expect(typeof transactionalDecorators.transactionals).toBe("function");
    expect(typeof transactionalDecorators.isTransactional).toBe("function");
    expect(typeof transactionalDecorators.installTransactionalDecorators).toBe(
      "function"
    );
    expect(typeof transactionalDecorators.uninstallTransactionalDecorators).toBe(
      "function"
    );
    expect(transactionalDecorators.TRANSACTIONAL_DECORATORS_EXTENSION).toBe(
      "@decaf-ts/transactional-decorators"
    );
  });
});
