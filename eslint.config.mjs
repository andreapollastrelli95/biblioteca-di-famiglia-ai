import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";
const rules = [
  ...next,
  ...ts,
  {
    rules: {
      "@next/next/no-img-element": "off",
      "react-hooks/set-state-in-effect": "off",
    },
  },
];
export default rules;
