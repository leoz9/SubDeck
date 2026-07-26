import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function resolveWithExtensions(specifier, context, nextResolve) {
  const extensions = [".ts", ".tsx", ".js", ".jsx", "/index.ts", "/index.tsx"];

  for (const extension of extensions) {
    try {
      return await nextResolve(`${specifier}${extension}`, context);
    } catch (error) {
      if (error?.code !== "ERR_MODULE_NOT_FOUND") {
        throw error;
      }
    }
  }

  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const fileUrl = pathToFileURL(path.join(root, "src", specifier.slice(2))).href;
    const resolved = await resolveWithExtensions(fileUrl, context, nextResolve);

    if (resolved) {
      return resolved;
    }
  }

  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if (
      error?.code === "ERR_MODULE_NOT_FOUND" &&
      (specifier.startsWith("./") || specifier.startsWith("../"))
    ) {
      const resolved = await resolveWithExtensions(specifier, context, nextResolve);

      if (resolved) {
        return resolved;
      }
    }

    throw error;
  }
}
