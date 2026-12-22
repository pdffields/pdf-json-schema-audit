#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

function countMatches(str, regex) {
  let c = 0;
  while (regex.exec(str) !== null) c += 1;
  return c;
}

export function auditPdfForJson(buf, fileName = 'document.pdf') {
  if (!Buffer.isBuffer(buf) || buf.length < 12) {
    return { ok: false, fileName, error: 'File too small to be a valid PDF.' };
  }
  const head = buf.subarray(0, Math.min(1024, buf.length)).toString('latin1');
  const headerIdx = head.indexOf('%PDF-');
  if (headerIdx < 0) {
    return { ok: false, fileName, error: 'Missing %PDF- binary header signature.' };
  }
  const versionMatch = head.slice(headerIdx, headerIdx + 16).match(/^%PDF-(\d+\.\d+)/);
  const pdfVersion = versionMatch ? versionMatch[1] : 'unknown';

  const raw = buf.toString('latin1');
  const eofCount = countMatches(raw, /%%EOF/g);
  const pageTokens = countMatches(raw, /\/Type\s*\/Page\b/g);
  const fontCount = countMatches(raw, /\/Type\s*\/Font\b/g);
  const encrypted = /\/Encrypt\b/.test(raw);
  const hasStructTree = /\/StructTreeRoot\b/.test(raw);
  const hasAcroForm = /\/AcroForm\b/.test(raw);
  const hasXmpMetadata = /\/Subtype\s*\/XML\b/.test(raw) || /<x:xmpmeta/.test(raw);

  const warnings = [];
  if (encrypted) warnings.push('PDF is encrypted (/Encrypt present); unlock locally before JSON extraction.');
  if (fontCount === 0) warnings.push('No /Type /Font dictionaries detected; document may be image-only scan requiring OCR.');
  if (eofCount > 1) warnings.push(`${eofCount} %%EOF markers detected (incremental revisions present).`);

  return {
    ok: true,
    fileName: path.basename(fileName),
    bytes: buf.length,
    pdfVersion,
    leadingGarbageBytes: headerIdx,
    estimatedPages: pageTokens,
    fontDictionaries: fontCount,
    eofCount,
    encrypted,
    hasStructTree,
    hasAcroForm,
    hasXmpMetadata,
    warnings,
    jsonReady: !encrypted && fontCount > 0
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const target = args.find((a) => !a.startsWith('--'));
  if (!target) {
    console.error('Usage: node cli.mjs <file.pdf> [--json]');
    process.exit(1);
  }
  const report = auditPdfForJson(fs.readFileSync(target), target);
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else if (!report.ok) {
    console.error(`FAIL ${report.fileName}: ${report.error}`);
    process.exit(2);
  } else {
    console.log(`PDF-to-JSON Audit: ${report.fileName} (PDF ${report.pdfVersion}, ${report.bytes} B)`);
    console.log(`  Pages: ~${report.estimatedPages} | Fonts: ${report.fontDictionaries} | %%EOF: ${report.eofCount}`);
    console.log(`  Tagged: ${report.hasStructTree} | AcroForm: ${report.hasAcroForm} | Encrypted: ${report.encrypted}`);
    console.log(`  JSON Ready: ${report.jsonReady ? 'YES' : 'CHECK WARNINGS'}`);
    for (const w of report.warnings) console.log(`  Warning: ${w}`);
  }
}
