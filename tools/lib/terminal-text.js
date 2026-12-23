"use strict";

// Paths, arguments and manifest fields are data. Keep each one on a single
// visible line, including on terminals that interpret C1 and bidi controls.
function terminalText(value) {
  return String(value).replace(
    /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/gu,
    (char) => "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0"),
  );
}

module.exports = { terminalText };
