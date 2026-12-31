// Real bug: prettier 3.1.0, fixed in 3.1.1. https://github.com/prettier/prettier/pull/15662
const code = 'const message = isError ? `Something went very wrong here: ${error}` : isWarning ? `Please check this before you go: ${warning}` : "Everything is fine, nothing to see here";\nfunction total(items) { return items.reduce((sum, item) => sum + item.price * item.quantity, 0); }';
const screens = prettier => ({ "Tidied code": s => prettier.format(code, { parser: "babel", ...s }) });
module.exports = {
  about: "a tool that tidies up code",
  complaint: "Your tidier leaves a mess in some lines, and our checker rejects the file for mixed indentation.",
  ours: { useTabs: false, tabWidth: 2, semi: true, singleQuote: false, printWidth: 80, trailingComma: "all" },
  theirs: { useTabs: true, tabWidth: 4, semi: false, singleQuote: true, printWidth: 100, trailingComma: "none" },
  screens: screens(require("pr310")), fixed: screens(require("pr311")),
};
