import { Constructor, Metadata } from "@decaf-ts/decoration";
import { TransactionalKeys } from "./constants";

export function transactionals<T>(obj: Constructor<T>): (keyof T)[] {
  const meta = Metadata.get(obj, TransactionalKeys.TRANSACTIONAL);
  if (!meta) return [];
  return Object.keys(meta) as (keyof T)[];
}

export function isTransactional<T>(obj: Constructor<T>): boolean {
  return !!Metadata.get(obj, TransactionalKeys.TRANSACTIONAL);
}
