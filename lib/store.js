import fs from 'node:fs';
import path from 'node:path';
import { levels } from './levels.js';
import { createGuard } from './guard.js';

function stampOf(file) {
  try {
    const s = fs.statSync(file);
    return [s.size, s.mtimeMs, s.ctimeMs, s.ino].join(':');
  } catch (err) {
    return err?.code === 'ENOENT' ? 'missing' : `error:${err?.code}`;
  }
}

// A folder with one main data file and any number of box files. Beside each lies the copy made by its last save.
export function createStore(dir, log = console.error) {
  const main = path.join(dir, 'data.json');
  const fileOf = (box) => (box ? path.join(dir, `box.${box}.json`) : main);
  const guard = createGuard(stampOf);

  // A file that cannot be read is not overwritten until it has been read well again (see lib/guard.js).
  function load(file = main) {
    return guard.read(file, () => {
      if (!fs.existsSync(file)) return {};
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      levels(data, file, save);
      return data;
    }, (err) => {
      log(`Read error on ${file}:`, err);
      try { return JSON.parse(fs.readFileSync(`${file}.copy`, 'utf8')); } catch { return {}; }
    });
  }

  // Returns true when stored. opts.replace: the caller replaces the whole file on purpose (a restore).
  function save(data, file = main, opts = {}) {
    if (!guard.mayWrite(file, Boolean(opts.replace))) {
      log(`Not stored: ${file} could not be read, nothing is written until it is repaired or restored`);
      return false;
    }
    try {
      fs.writeFileSync(`${file}.tmp`, JSON.stringify(data, null, 2));
      fs.renameSync(`${file}.tmp`, file);
      try { fs.copyFileSync(file, `${file}.copy`); } catch {}
      if (opts.replace) guard.replaced(file);
      return true;
    } catch (err) {
      log(`Write error on ${file}:`, err);
      return false;
    }
  }

  // null, or the ISO time since when the file cannot be read; reads the file again when it may have changed.
  function failedSince(file = main) {
    return guard.check(file, load);
  }

  return { main, fileOf, load, save, failedSince };
}
