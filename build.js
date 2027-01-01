import esbuild from "esbuild";
import copyStaticFilesPlugin from "esbuild-copy-files-plugin";
import { readFileSync, writeFileSync } from "node:fs";

// Optional version for the extension manifest:
//   node build.js --version 1.1
//   npm run build -- --version 1.1
//   npm run build -- 1.1
const args = process.argv.slice(2);
const versionFlag = args.indexOf("--version");
const version =
  versionFlag !== -1 ? args[versionFlag + 1] : args.find((a) => !a.startsWith("--"));

if (versionFlag !== -1 && (version === undefined || version.startsWith("--"))) {
  console.error("--version requires a value, e.g. --version 1.1");
  process.exit(1);
}

if (version !== undefined) {
  if (!/^\d+(\.\d+){0,3}$/.test(version)) {
    console.error(
      `Invalid version "${version}" — expected 1-4 numeric parts, e.g. 1.0 or 1.2.3`,
    );
    process.exit(1);
  }

  const manifestUrl = new URL("./manifest.json", import.meta.url);
  const manifest = readFileSync(manifestUrl, "utf8");
  const updated = manifest.replace(/("version"\s*:\s*")[^"]*(")/, `$1${version}$2`);

  if (updated === manifest) {
    console.error('No "version" field found in manifest.json');
    process.exit(1);
  }

  JSON.parse(updated); // sanity check that the manifest is still valid JSON
  writeFileSync(manifestUrl, updated);
  console.log(`manifest.json: version set to ${version}`);
}

// Build background.ts

let buildDir = "dist";

esbuild.build({
  entryPoints: ["src/background.ts", "src/popup.ts", "src/blocked.ts"],
  bundle: true,
  outdir: buildDir,
  format: "iife",
  plugins: [
    copyStaticFilesPlugin({
      source: ["src/popup.html", "src/blocked.html"],
      target: buildDir,
      copyWithFolder: false,
    }),
  ],
});
