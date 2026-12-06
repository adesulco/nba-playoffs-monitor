#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listingFields, renderListings } from '../src/release/storeListing.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dir = resolve(__dirname, '..', 'store-listing');
const listing = JSON.parse(readFileSync(resolve(dir, 'listing.json'), 'utf8'));

for (const field of listingFields(listing)) {
  const len = [...field.text].length;
  if (len > field.limit) {
    throw new Error(`${field.where} is ${len} characters; store limit is ${field.limit}`);
  }
}

const outPath = resolve(dir, 'LISTINGS.md');
writeFileSync(outPath, renderListings(listing));
console.log(`✓ Wrote ${outPath} (${listingFields(listing).length} validated fields)`);
