const search = require("../../tools/lib/aas-v1/search");

function plainCatalog(catalog) {
  return { ...catalog, skills: catalog.skills.map(skill => skill.record?.() ?? skill) };
}

module.exports = {
  ...require("../../tools/lib/aas-v1/versions"),
  ...search,
  diffCatalogs(left, right) {
    // The hosted resolver returns the same verified instance for both
    // digests or refuses the request. An identity diff needs no row reads.
    if (left === right) {
      const metadata = { ...left, skills: [] };
      return search.diffCatalogs(metadata, metadata);
    }
    return search.diffCatalogs(plainCatalog(left), plainCatalog(right));
  },
  searchSkills(catalog, input, topicPostings) {
    return search.searchSkills(catalog, input, topicPostings, catalog.prepared);
  },
  ...require("../../tools/lib/aas-v1/selection"),
  ...require("../../tools/lib/aas-v1/canonical-json"),
  ...require("../../tools/lib/aas-v1/evidence"),
};
