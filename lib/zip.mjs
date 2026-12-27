import { inflateRawSync } from "node:zlib";

const END_OF_DIRECTORY = 0x06054b50;
const DIRECTORY_ENTRY = 0x02014b50;
const LOCAL_ENTRY = 0x04034b50;

/** The archive can't be accepted. The message is shown to the person who sent it. */
export class ZipError extends Error {}

/**
 * Lists the entries of a zip without extracting it to disk.
 * Rejects what a Trilium export never contains: encryption, ZIP64, or paths outside the archive.
 */
export function openZip(buffer, { maxEntries = 5000, maxTotalBytes = 100 * 1024 * 1024 } = {}) {
    const end = findEndOfDirectory(buffer);
    const count = buffer.readUInt16LE(end + 10);
    const directorySize = buffer.readUInt32LE(end + 12);
    let offset = buffer.readUInt32LE(end + 16);
    if (count === 0xffff || offset === 0xffffffff) {
        throw new ZipError("The zip uses the ZIP64 format, which the library doesn't accept.");
    }
    if (count > maxEntries) {
        throw new ZipError(`The zip has more than ${maxEntries} files.`);
    }
    if (offset + directorySize > end) {
        throw new ZipError("The zip is damaged.");
    }

    const entries = new Map();
    let total = 0;
    for (let i = 0; i < count; i++) {
        if (offset + 46 > end || buffer.readUInt32LE(offset) !== DIRECTORY_ENTRY) {
            throw new ZipError("The zip is damaged.");
        }
        const nameLength = buffer.readUInt16LE(offset + 28);
        const entry = {
            encrypted: (buffer.readUInt16LE(offset + 8) & 1) === 1,
            method: buffer.readUInt16LE(offset + 10),
            compressedSize: buffer.readUInt32LE(offset + 20),
            size: buffer.readUInt32LE(offset + 24),
            localOffset: buffer.readUInt32LE(offset + 42),
            name: buffer.toString("utf8", offset + 46, offset + 46 + nameLength)
        };
        offset += 46 + nameLength + buffer.readUInt16LE(offset + 30) + buffer.readUInt16LE(offset + 32);

        if (entry.encrypted) {
            throw new ZipError("The zip is password-protected.");
        }
        if (isUnsafePath(entry.name)) {
            throw new ZipError("The zip contains a file path that points outside the archive.");
        }
        if (entries.has(entry.name)) {
            throw new ZipError("The zip contains the same file twice.");
        }
        total += entry.size;
        if (total > maxTotalBytes) {
            throw new ZipError(`The zip unpacks to more than ${maxTotalBytes / 1024 / 1024} MB.`);
        }
        entries.set(entry.name, entry);
    }

    return {
        names: [ ...entries.keys() ],
        /** Returns the content of a file, or `null` when the archive doesn't have it. */
        read(name) {
            const entry = entries.get(name);
            return entry ? readEntry(buffer, entry) : null;
        }
    };
}

function findEndOfDirectory(buffer) {
    const lowest = Math.max(0, buffer.length - 22 - 0xffff);
    for (let i = buffer.length - 22; i >= lowest; i--) {
        if (buffer.readUInt32LE(i) === END_OF_DIRECTORY && i + 22 + buffer.readUInt16LE(i + 20) === buffer.length) {
            return i;
        }
    }
    throw new ZipError("The file isn't a zip archive.");
}

function isUnsafePath(name) {
    return name.startsWith("/") || name.includes("\\") || name.includes("\0")
        || /^[a-z]:/i.test(name) || name.split("/").includes("..");
}

function readEntry(buffer, entry) {
    const at = entry.localOffset;
    if (at + 30 > buffer.length || buffer.readUInt32LE(at) !== LOCAL_ENTRY) {
        throw new ZipError("The zip is damaged.");
    }
    const start = at + 30 + buffer.readUInt16LE(at + 26) + buffer.readUInt16LE(at + 28);
    const data = buffer.subarray(start, start + entry.compressedSize);
    if (entry.method === 0) {
        return data;
    }
    if (entry.method !== 8) {
        throw new ZipError("The zip uses a compression method Trilium can't read.");
    }
    try {
        // The declared size was counted against the limit, so a larger result is refused here.
        return inflateRawSync(data, { maxOutputLength: Math.max(entry.size, 1) });
    } catch {
        throw new ZipError("The zip is damaged.");
    }
}
