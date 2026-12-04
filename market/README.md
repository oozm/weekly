# Plugin market index

DSH discovers third-party bundles through **plugin index JSON** documents. This repository ships a generator for format 1 of that format.

## Publish a version

1. Push the repository to a public HTTPS Git host.
2. From the repository root, generate the index pinned to the current commit:

   ```bash
   node scripts/build-index.mjs --repo https://github.com/<you>/dsh-weekly-report
   ```

   If the DSH plugin package lives below the repository root, add `--path some/subdirectory`.

3. Commit `market/index.json` and push.
4. Use the raw HTTPS URL of `market/index.json` as the index source in DSH:
   **Plugins → Discover → Add index source**.

Example raw URL:

```text
https://raw.githubusercontent.com/<you>/dsh-weekly-report/main/market/index.json
```

The index pins an exact commit. Re-run the generator and commit the result for every release so the market installs the intended code.

## Format notes

- `source.type` is `git`; `source.url` must be a canonical HTTPS repository URL.
- `source.commit` is a lowercase 40-hex commit SHA.
- `source.path` is optional and points at the package directory inside the repository.
- `engines.dsh` is copied from `package.json`.
- `icon: "../icon.svg"` resolves relative to the index URL, so the repository's root `icon.svg` is served beside the index.
