import "@decaf-ts/decoration";
import { Constructor } from "@decaf-ts/decoration";

declare module "@decaf-ts/decoration" {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  export namespace Metadata {
    /**
     * @description Lists the transactional method keys of a class
     * @summary Reads the class's `@transactional` metadata and returns the
     * decorated method names, or an empty array when no transactional metadata is
     * present. Installed at import time by `src/overrides/overrides.ts`.
     * @template T - The class type being inspected
     * @param {Constructor<T>} obj - The class constructor
     * @return {string[]} The transactional method keys
     * @function transactionals
     * @memberOf module:transactional-decorators
     * @example
     * const methods = Metadata.transactionals(AccountService);
     */
    function transactionals<T>(obj: Constructor<T>): (keyof T)[];

    /**
     * @description Checks whether a class has transactional methods
     * @summary Returns `true` when the class carries `@transactional` metadata.
     * Installed at import time by `src/overrides/overrides.ts`.
     * @template T - The class type being inspected
     * @param {Constructor<T>} obj - The class constructor
     * @return {boolean} `true` when the class has transactional metadata
     * @function isTransactional
     * @memberOf module:transactional-decorators
     * @example
     * const hasTransactions = Metadata.isTransactional(AccountService);
     */
    function isTransactional<T>(obj: Constructor<T>): boolean;
  }
}
