// Lets `node --test` load the app's TypeScript modules directly (Node 24 strips
// types natively): resolves the "@/..." alias and extensionless relative imports.
import { register } from "node:module";
register("./resolve-hook.mjs", import.meta.url);
