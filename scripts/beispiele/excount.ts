// The example sentences the game has per word id (src/core/cloze.ts EXAMPLES), for scripts/beispiele/cands.py.
import { writeFileSync } from 'fs';
import { EXAMPLES } from '../../src/core/cloze';

writeFileSync(process.argv[2] ?? '/tmp/excount.json', JSON.stringify(EXAMPLES));
