import { Metadata } from "@decaf-ts/decoration";
import { PACKAGE_NAME, VERSION } from "./version";

export * from "./interfaces";
export * from "./locks";
export * from "./overrides";
export * from "./constants";
export * from "./errors";
export * from "./decorators";
export * from "./Transaction";
export * from "./types";

/**
 * @description Transactional decorators for TypeScript
 * @summary A comprehensive module providing transaction management capabilities for TypeScript applications. This module exposes decorators, locks, and utilities for implementing transactional behavior in your code, allowing for atomic operations, concurrency control, and error handling. Importing this entry point deliberately installs the `Metadata.transactionals` and `Metadata.isTransactional` statics through `./overrides` and registers the package version with `Metadata.registerLibrary(PACKAGE_NAME, VERSION)`. `package.json#sideEffects` lists these modules. The SAA-5410 explicit-install facade architecture was rejected and reverted; there is no `installTransactionalDecorators()` call.
 * @module transactions
 */
export * from "./version";

Metadata.registerLibrary(PACKAGE_NAME, VERSION);
