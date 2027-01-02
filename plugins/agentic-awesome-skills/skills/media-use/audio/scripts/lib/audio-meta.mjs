import { constants, lstatSync, fstatSync, closeSync, ftruncateSync, openSync, readFileSync, writeSync } from "node:fs";

// Keep the merge base and output on the same file even if its pathname changes
// while audio generation runs. The CLI owns this handle until write or exit.
export function openAudioMeta(path) {
  let fd;
  try {
    const st = lstatSync(path);
    if (!st.isFile() || st.nlink !== 1) throw new Error("Expected unlinked metadata");
    fd = openSync(path, constants.O_RDWR | (constants.O_NOFOLLOW ?? 0));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  let value = {};
  if (fd !== undefined) {
    try {
      const st = fstatSync(fd);
      if (!st.isFile() || st.nlink !== 1 || st.size > 8 * 1024 * 1024)
        throw new Error("Invalid audio metadata file");
      value = JSON.parse(readFileSync(fd, "utf8"));
    } catch (error) {
      closeSync(fd);
      throw error;
    }
  }
  return {
    value,
    write(meta) {
      const bytes = Buffer.from(JSON.stringify(meta, null, 2));
      // Defer new-file creation until generation succeeds. Never overwrite a
      // file (or follow a link) that appeared since the missing merge base.
      if (fd === undefined) fd = openSync(path, "wx", 0o600);
      try {
        if (fstatSync(fd).nlink !== 1) throw new Error("Metadata links changed");
        let offset = 0;
        while (offset < bytes.length) {
          offset += writeSync(fd, bytes, offset, bytes.length - offset, offset);
        }
        ftruncateSync(fd, bytes.length);
      } finally {
        closeSync(fd);
      }
    },
  };
}
