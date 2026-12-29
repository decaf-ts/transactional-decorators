/**
 * @module transactional-decorators/overrides/overrides
 * @description Import-time installation of the `Metadata.transactionals` and
 * `Metadata.isTransactional` statics. The package entry point imports this
 * module and lists it in `package.json#sideEffects`; the SAA-5410 explicit-install
 * facades were rejected and reverted.
 */
import { Constructor, Metadata } from "@decaf-ts/decoration";
import { TransactionalKeys } from "../constants";

/**
 * @description Lists the transactional method keys of a class
 * @summary Reads the class's `@transactional` metadata and returns the
 * decorated method names, or an empty array when no transactional metadata is
 * present.
 * @template T - The class type being inspected
 * @param {Constructor<T>} obj - The class constructor
 * @return {string[]} The transactional method keys
 * @function transactionals
 * @memberOf module:transactional-decorators
 */
(Metadata as any).transactionals = function <T>(
  obj: Constructor<T>
): (keyof T)[] {
  const meta = Metadata.get(obj, TransactionalKeys.TRANSACTIONAL);
  if (!meta) return [];
  return Object.keys(meta) as (keyof T)[];
};

/**
 * @description Checks whether a class has transactional methods
 * @summary Returns `true` when the class carries `@transactional` metadata.
 * @template T - The class type being inspected
 * @param {Constructor<T>} obj - The class constructor
 * @return {boolean} `true` when the class has transactional metadata
 * @function isTransactional
 * @memberOf module:transactional-decorators
 */
(Metadata as any).isTransactional = function <T>(
  obj: Constructor<T>
): boolean {
  return !!Metadata.get(obj, TransactionalKeys.TRANSACTIONAL);
};
