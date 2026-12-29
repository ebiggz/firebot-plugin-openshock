// Jest transformer that replicates tsdown's "text" loader:
// importing an html file returns its contents as a string.
module.exports = {
  process(sourceText) {
    return {
      code: `module.exports = ${JSON.stringify(sourceText)};`,
    };
  },
};
