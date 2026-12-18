const search = require("../../tools/lib/aas-v1/search");

module.exports = {
  ...require("../../tools/lib/aas-v1/versions"),
  ...search,
  searchSkills(catalog, input, topicPostings) {
    return search.searchSkills(catalog, input, topicPostings, catalog.prepared);
  },
  ...require("../../tools/lib/aas-v1/selection"),
  ...require("../../tools/lib/aas-v1/canonical-json"),
  ...require("../../tools/lib/aas-v1/evidence"),
};
