import { crc32, deflateRawSync } from "node:zlib";

/** Builds a zip from `{ name: content }`. `flags` and `method` override the header, to make bad ones. */
export function makeZip(files, { flags = 0, method = 8, declaredSize } = {}) {
    const local = [];
    const directory = [];
    let offset = 0;
    for (const [ name, content ] of Object.entries(files)) {
        const nameBytes = Buffer.from(name);
        const raw = Buffer.from(content);
        const data = method === 8 ? deflateRawSync(raw) : raw;
        const fields = Buffer.alloc(26);
        fields.writeUInt16LE(20, 0);
        fields.writeUInt16LE(flags, 2);
        fields.writeUInt16LE(method, 4);
        fields.writeUInt32LE(crc32(raw), 10);
        fields.writeUInt32LE(data.length, 14);
        fields.writeUInt32LE(declaredSize ?? raw.length, 18);
        fields.writeUInt16LE(nameBytes.length, 22);
        local.push(Buffer.from("PK\x03\x04"), fields, nameBytes, data);
        const tail = Buffer.alloc(14);
        tail.writeUInt32LE(offset, 10);
        directory.push(Buffer.from("PK\x01\x02\x14\x00"), fields, tail, nameBytes);
        offset += 30 + nameBytes.length + data.length;
    }
    const directoryBytes = Buffer.concat(directory);
    const end = Buffer.alloc(22);
    end.write("PK\x05\x06", "latin1");
    const count = Object.keys(files).length;
    end.writeUInt16LE(count, 8);
    end.writeUInt16LE(count, 10);
    end.writeUInt32LE(directoryBytes.length, 12);
    end.writeUInt32LE(offset, 16);
    return Buffer.concat([ ...local, directoryBytes, end ]);
}

/** A TriliumPlus export with one note, changed by `note`. */
export function makeExport(note = {}, files = {}) {
    return makeZip({
        "!!!meta.json": JSON.stringify({ formatVersion: 2, files: [ { title: "App", type: "text", attributes: [], ...note } ] }),
        ...files
    });
}

export function makeForm({
    name = "Peptide Calculator", description = "Works out how much liquid to draw.",
    scripts = "Yes", contact = "_No response_",
    file = "[app.zip](https://github.com/user-attachments/files/123/app.zip)"
} = {}) {
    return [
        "### Name of Application", name, "### Describe Application", description,
        "### Does this application require JavaScript to be enabled on TriliumPlus?", scripts,
        "### Contact email for questions or comments", contact,
        "### Application zip file", file,
        "### Before you share", "- [x] I made this application"
    ].join("\n\n");
}
