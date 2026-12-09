import type { Config } from "jest";
import nextJest from "next/jest.js";

const createJestConfig = nextJest({ dir: "./" });

const config: Config = {
  testEnvironment: "jest-environment-jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  testMatch: ["<rootDir>/src/**/*.test.ts", "<rootDir>/src/**/*.test.tsx"],
  // src/lib/labFilter.test.ts навмисно виконується окремим раннером node:test
  // (npm run test) - виключаємо його тут, щоб уникнути подвійного запуску.
  testPathIgnorePatterns: [
    "<rootDir>/node_modules/",
    "<rootDir>/.next/",
    "<rootDir>/src/lib/labFilter.test.ts",
  ],
};

export default createJestConfig(config);
