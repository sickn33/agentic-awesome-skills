const { Buffer } = require("node:buffer");

// Keep the verified release order. Group similar fields for gzip, but retain
// byte lengths so a lookup only decodes the requested row in each column.
function packCatalog({ skills, ...catalog }, payloads) {
  const summaries = [], inventories = [], cards = [];
  function append(column, value) {
    const bytes = Buffer.from(JSON.stringify(value));
    column.push(bytes);
    return bytes.length;
  }
  const seen = new Set();
  const rows = skills.map(({ id, category, tags, name, description, triggers, formerCategory, ...inventory }) => {
    if (seen.has(id) || !Object.hasOwn(payloads, id)) throw Error("Invalid catalog row");
    seen.add(id);
    return [id, category, tags,
      append(summaries, { ...(name !== id && { name }), description, triggers }),
      append(inventories, inventory),
      append(cards, payloads[id]), ...(formerCategory ? [formerCategory] : [])];
  });
  const size = column => column.reduce((n, bytes) => n + bytes.length, 0);
  const header = { format: 1, catalog, rows, summaries: size(summaries), inventories: size(inventories) };
  return Buffer.concat([Buffer.from(JSON.stringify(header) + "\n"), ...summaries, ...inventories, ...cards]);
}

function openCatalog(data) {
  const bytes = Buffer.from(data);
  const end = bytes.indexOf(10);
  const read = (start, stop) => JSON.parse(bytes.toString("utf8", start, stop));
  if (end < 0) throw Error("Missing catalog header");
  const header = read(0, end);
  if (header.format !== 1) throw Error("Invalid catalog format");
  const inventoryStart = end + 1 + header.summaries;
  const cardStart = inventoryStart + header.inventories;
  let summary = end + 1, inventory = inventoryStart, card = cardStart;

  // Only release data is cached. Keep offsets and decoded records out of the
  // public metadata, including when a skill is spread or serialized.
  class Skill {
    #formerCategory;
    #summaryStart; #summaryEnd; #summary;
    #inventoryStart; #inventoryEnd; #inventory;
    #cardStart; #cardEnd; #card;

    constructor([id, category, tags, textSize, inventorySize, cardSize, formerCategory]) {
      if (!(textSize > 0 && inventorySize > 0 && cardSize > 0)) throw Error("Invalid catalog row length");
      this.id = id;
      this.category = category;
      this.#formerCategory = formerCategory;
      this.tags = tags;
      this.#summaryStart = summary;
      summary += textSize;
      this.#summaryEnd = summary;
      this.#inventoryStart = inventory;
      inventory += inventorySize;
      this.#inventoryEnd = inventory;
      this.#cardStart = card;
      card += cardSize;
      this.#cardEnd = card;
    }

    get #text() { return this.#summary ??= read(this.#summaryStart, this.#summaryEnd); }
    get #files() { return this.#inventory ??= read(this.#inventoryStart, this.#inventoryEnd); }
    get name() { return this.#text.name ?? this.id; }
    get formerCategory() { return this.#formerCategory; }
    get description() { return this.#text.description; }
    get triggers() { return this.#text.triggers; }
    get untrustedContentPath() { return this.#files.untrustedContentPath; }
    get untrustedContentRef() { return this.#files.untrustedContentRef; }
    get untrustedFiles() { return this.#files.untrustedFiles; }
    get card() { return this.#card ??= read(this.#cardStart, this.#cardEnd); }

    record() {
      return { id: this.id, name: this.name, category: this.category,
        ...(this.#formerCategory && { formerCategory: this.#formerCategory }),
        tags: this.tags, ...this.#text, ...this.#files };
    }
  }

  const skills = header.rows.map(row => new Skill(row));
  if (summary !== inventoryStart || inventory !== cardStart || card !== bytes.length) {
    throw Error("Invalid catalog column lengths");
  }
  return { ...header.catalog, skills };
}

module.exports = { packCatalog, openCatalog };
