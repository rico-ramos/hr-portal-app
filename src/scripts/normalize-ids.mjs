import fs from 'fs';
import path from 'path';
import url from 'url';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const dbPath = path.resolve(__dirname, '../db.json');
const backupPath = path.resolve(__dirname, '../db.backup.json');

function isNumericId(x) {
    return Number.isInteger(x) || (typeof x === 'string' && /^\d+$/.test(x));
}

function nextIdFrom(list) {
    const maxNum = list
        .map(x => (isNumericId(x.id) ? Number(x.id) : NaN))
        .filter(n => Number.isFinite(n))
        .reduce((a, b) => Math.max(a, b), 0);
    return maxNum + 1;
}

function normalizeCollection(coll) {
    // returns {items, idMap} where idMap: oldId -> newNumericId
    const idMap = new Map();
    let counter = nextIdFrom(coll);

    // First pass: assign numeric ids for any non-numeric ids
    for (const item of coll) {
        const oldId = item.id;
        if (isNumericId(oldId)) {
            const n = Number(oldId);
            idMap.set(oldId, n);
            item.id = n;
        } else {
            const newId = counter++;
            idMap.set(oldId, newId);
            item.id = newId;
        }
    }
    return { items: coll, idMap };
}

function remap(value, map) {
    if (value == null) return value;
    const key = value;
    return map.has(key) ? map.get(key) : (isNumericId(key) ? Number(key) : value);
}

function main() {
    if (!fs.existsSync(dbPath)) {
        console.error('db.json not found at', dbPath);
        process.exit(1);
    }
    const raw = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    fs.writeFileSync(backupPath, JSON.stringify(raw, null, 2));
    console.log('Backup written to', backupPath);

    const users = Array.isArray(raw.users) ? raw.users : [];
    const employees = Array.isArray(raw.employees) ? raw.employees : [];
    const leaves = Array.isArray(raw.leaves) ? raw.leaves : [];

    const { items: normUsers, idMap: userMap } = normalizeCollection(users);
    const { items: normEmployees, idMap: empMap } = normalizeCollection(employees);

    // Remap foreign keys
    for (const e of normEmployees) {
        if (e.userId != null) e.userId = remap(e.userId, userMap);
    }
    for (const l of leaves) {
        if (l.employeeId != null) l.employeeId = remap(l.employeeId, empMap);
    }

    const newDb = { ...raw, users: normUsers, employees: normEmployees, leaves };
    fs.writeFileSync(dbPath, JSON.stringify(newDb, null, 2));
    console.log('db.json normalized: all ids now numeric, references updated.');
}

main();
// Run with: node src/scripts/normalize-ids.mjs