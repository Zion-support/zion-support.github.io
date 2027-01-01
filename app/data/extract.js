'use strict';

// This legacy extractor predates servicesData.ts becoming a reader of the JSON catalog.
process.stderr.write('Legacy catalog extractor retired. This command does not regenerate app/data/servicesData.json.\n');
process.exitCode = 1;
