import assert from 'node:assert/strict';
import test from 'node:test';
import { auditPdfForJson } from './cli.mjs';

test('Test 1: clean tagged PDF with fonts reports jsonReady=true', () => {
  const sample = Buffer.from(
    '%PDF-1.7\n1 0 obj << /Type /Catalog /StructTreeRoot 2 0 R /AcroForm 3 0 R >> endobj\n' +
    '4 0 obj << /Type /Page >> endobj\n5 0 obj << /Type /Font /Subtype /Type1 >> endobj\n%%EOF\n',
    'latin1'
  );
  const res = auditPdfForJson(sample, 'invoice.pdf');
  assert.equal(res.ok, true);
  assert.equal(res.pdfVersion, '1.7');
  assert.equal(res.estimatedPages, 1);
  assert.equal(res.fontDictionaries, 1);
  assert.equal(res.hasStructTree, true);
  assert.equal(res.hasAcroForm, true);
  assert.equal(res.jsonReady, true);
});

test('Test 2: encrypted scanned multi-revision PDF flags all 3 warnings', () => {
  const sample = Buffer.from(
    '%PDF-1.5\n1 0 obj << /Type /Page >> endobj\ntrailer << /Encrypt 9 0 R >>\n%%EOF\n%%EOF\n',
    'latin1'
  );
  const res = auditPdfForJson(sample, 'locked-scan.pdf');
  assert.equal(res.ok, true);
  assert.equal(res.encrypted, true);
  assert.equal(res.eofCount, 2);
  assert.equal(res.jsonReady, false);
  assert.equal(res.warnings.length, 3);
});

test('Test 3: non-PDF buffer fails cleanly', () => {
  const res = auditPdfForJson(Buffer.from('<html>not a pdf</html>'), 'wrong.pdf');
  assert.equal(res.ok, false);
});
