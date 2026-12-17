"use strict";

module.exports = {
  ...require("./archive"),
  ...require("./identity"),
  ...require("./limits"),
  ...require("./promote"),
  ...require("./resolver"),
  ...require("./runtime"),
  ...require("./scan"),
  ...require("./status"),
  ...require("./update"),
  ...require("./catalog-release"),
};
