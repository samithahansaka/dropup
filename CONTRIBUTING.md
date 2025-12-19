# Contributing to dropup

First off, thank you for considering contributing to dropup! It's people like you that make dropup such a great tool.

## Code of Conduct

By participating in this project, you are expected to uphold our [Code of Conduct](CODE_OF_CONDUCT.md).

## How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check the existing issues as you might find out that you don't need to create one. When you are creating a bug report, please include as many details as possible:

- **Use a clear and descriptive title** for the issue to identify the problem.
- **Describe the exact steps which reproduce the problem** in as many details as possible.
- **Provide specific examples to demonstrate the steps**.
- **Describe the behavior you observed after following the steps** and point out what exactly is the problem with that behavior.
- **Explain which behavior you expected to see instead and why.**
- **Include screenshots and animated GIFs** if possible.
- **Include your environment details** (OS, Node.js version, React version, etc.)

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion, please include:

- **Use a clear and descriptive title** for the issue.
- **Provide a step-by-step description of the suggested enhancement** in as many details as possible.
- **Provide specific examples to demonstrate the steps**.
- **Describe the current behavior** and **explain which behavior you expected to see instead** and why.
- **Explain why this enhancement would be useful** to most dropup users.

### Pull Requests

1. Fork the repo and create your branch from `main`.
2. If you've added code that should be tested, add tests.
3. If you've changed APIs, update the documentation.
4. Ensure the test suite passes.
5. Make sure your code lints.
6. Issue that pull request!

## Development Setup

### Prerequisites

- Node.js 18+
- pnpm (recommended) or npm

### Getting Started

```bash
# Clone your fork
git clone https://github.com/your-username/dropup.git
cd dropup

# Install dependencies
pnpm install

# Run tests
pnpm test

# Build the library
pnpm build

# Run tests in watch mode during development
pnpm test:watch
```

### Project Structure

```
dropup/
├── core/               # Core logic (platform-agnostic)
│   ├── types.ts        # TypeScript types
│   ├── state.ts        # State management
│   ├── validation.ts   # File validation
│   ├── upload/         # Upload implementations
│   ├── platform/       # Platform adapters
│   └── utils/          # Utility functions
├── hooks/              # React hooks
│   └── useDropup.ts    # Main hook
├── src/                # Entry points
│   ├── index.ts        # Main entry
│   ├── tus/            # tus protocol support
│   ├── image/          # Image processing
│   ├── cloud/          # Cloud storage helpers
│   └── native/         # React Native support
├── __tests__/          # Tests
└── dist/               # Build output
```

### Scripts

| Script | Description |
|--------|-------------|
| `pnpm build` | Build the library |
| `pnpm dev` | Build in watch mode |
| `pnpm test` | Run tests |
| `pnpm test:run` | Run tests once |
| `pnpm test:coverage` | Run tests with coverage |
| `pnpm lint` | Lint the code |
| `pnpm typecheck` | Type check the code |
| `pnpm size` | Check bundle size |

### Coding Style

- We use TypeScript for type safety
- We use ESLint for linting
- We use Prettier for formatting
- Write meaningful commit messages
- Add tests for new features
- Update documentation as needed

### Commit Messages

We follow conventional commits:

- `feat:` - A new feature
- `fix:` - A bug fix
- `docs:` - Documentation only changes
- `style:` - Changes that do not affect the meaning of the code
- `refactor:` - A code change that neither fixes a bug nor adds a feature
- `perf:` - A code change that improves performance
- `test:` - Adding missing tests or correcting existing tests
- `chore:` - Changes to the build process or auxiliary tools

Examples:
```
feat: add support for Azure Blob Storage
fix: handle network timeout errors correctly
docs: update README with chunked upload example
```

### Testing

- Write tests for all new features
- Ensure existing tests pass
- Aim for high test coverage
- Test edge cases

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test -- --watch

# Run tests with coverage
pnpm test:coverage
```

### Documentation

- Update README.md for new features
- Add JSDoc comments to public APIs
- Include code examples where helpful

## Release Process

Releases are handled by maintainers:

1. Update version in `package.json`
2. Update `CHANGELOG.md`
3. Create a git tag
4. Push to GitHub
5. Publish to npm

## Questions?

Feel free to open an issue with your question or reach out to the maintainers.

Thank you for contributing!
