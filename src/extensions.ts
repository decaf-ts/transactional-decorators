import {
  ExtensionInstallation,
  Metadata,
  registerExtensionPack,
} from "@decaf-ts/decoration";
import { isTransactional, transactionals } from "./introspection";

export const TRANSACTIONAL_DECORATORS_EXTENSION =
  "@decaf-ts/transactional-decorators";

let registration: ReturnType<typeof registerExtensionPack> | undefined;

export function installTransactionalDecorators(): ExtensionInstallation {
  if (!registration) {
    registration = registerExtensionPack({
      name: TRANSACTIONAL_DECORATORS_EXTENSION,
      statics: {
        Metadata: {
          transactionals,
          isTransactional,
        },
      },
    });
  }
  return registration.install({ Metadata });
}

export function uninstallTransactionalDecorators(): void {
  registration?.dispose();
  registration = undefined;
}
