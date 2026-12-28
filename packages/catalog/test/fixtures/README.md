# Fixtures

Made with RuleLoom's `main` at `5de800b`, shortly before 0.10.0. Catalog documents are read and written the same way in
0.10.0: the sample's two catalogs were fetched again from it and are identical.

| File | Where it's from |
|---|---|
| `sample.json` | `GET /rules/catalog` of RuleLoom's ASP.NET Core sample |
| `sample-unknown-scope.json` | The same with `?scope=nope`, a scope without events |
| `validate-single.json`, `validate-array.json` | `POST /rules/validate` of the sample, with one rule and with an array whose second rule can't be parsed |
| `generated.json` | `CatalogDocument.ToJson()` on schemas written for this package: published, changed and removed events, deprecation, a collection context, enums, `$ref`, dates |
| `hand-written.json` | Written by hand: valid documents RuleLoom reads but doesn't generate |
| `*.expected.json` | What RuleLoom's `CatalogDocument.Parse` makes of each document, written in this package's shape. Don't edit them to make a test pass |
| `malformed.json` | Written by hand; `CatalogDocument.Parse` rejects every one |
