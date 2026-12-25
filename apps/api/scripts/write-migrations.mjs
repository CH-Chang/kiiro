import { writeFileSync } from 'node:fs';
import { migrations } from '@kiiro/storage/sql';

writeFileSync(new URL('../migrations/0001_init.sql', import.meta.url), `${migrations.join(';\n')};\n`);
