# pdf-json-schema-audit

Zero-dependency MIT-licensed Node.js CLI that inspects `.pdf` binaries for structured JSON extraction readiness: PDF version, estimated page count, tagged `/StructTreeRoot` presence, interactive `/AcroForm` fields, encryption dictionary (`/Encrypt`), embedded `/Font` streams, and incremental `%%EOF` shadow revisions.

Need a browser-local PDF to JSON extractor with coordinate-ordered schema export and zero cloud uploads? Open [PDFFields PDF to JSON](https://www.pdffields.com/pdf-to-json).

## Usage

```bash
node pdf-json-schema-audit/cli.mjs statement.pdf
node pdf-json-schema-audit/cli.mjs statement.pdf --json
```

## Run Tests

```bash
node --test test.mjs
```

## License

MIT License. Built by [PDFFields](https://www.pdffields.com/).
