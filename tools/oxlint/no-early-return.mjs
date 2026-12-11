// Custom oxlint rule: a function may have a single `return`, as the last
// statement of its body. Any other `return` is an early return and is reported.

const FUNCTION_TYPES = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
]);

const isFinalStatementOfFunctionBody = (node) => {
  const block = node.parent;
  return (
    block?.type === 'BlockStatement' &&
    FUNCTION_TYPES.has(block.parent?.type) &&
    block.body.at(-1) === node
  );
};

const noEarlyReturnRule = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Disallow early returns. Only a final return is allowed.' },
    messages: {
      earlyReturn:
        'Early return is not allowed. Use one final return, and branch with if/else or a ternary.',
    },
    schema: [],
  },
  create(context) {
    return {
      ReturnStatement(node) {
        if (!isFinalStatementOfFunctionBody(node)) {
          context.report({ node, messageId: 'earlyReturn' });
        }
      },
    };
  },
};

export default {
  meta: { name: 'project' },
  rules: { 'no-early-return': noEarlyReturnRule },
};
