module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  transform: {
    "^.+\\.tsx?$": ["ts-jest", { tsconfig: "tsconfig.test.json" }],
    // Import html files as string like the tsdown text loader.
    "^.+\\.html$": "<rootDir>/scripts/jest-html-transform.js",
  },
};
