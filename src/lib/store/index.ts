import { ApiStore } from './api-store';
import { getStoredGitHubToken, GitHubStore } from './github-store';
import type { ContentStore } from './types';

export function createContentStore(): ContentStore {
  const mode = process.env.NEXT_PUBLIC_DEPLOY_MODE === 'github' ? 'github' : 'server';
  if (mode === 'github') {
    const repo = process.env.NEXT_PUBLIC_GITHUB_REPO ?? '';
    const branch = process.env.NEXT_PUBLIC_GITHUB_BRANCH ?? 'main';
    return new GitHubStore({
      repo,
      branch,
      getToken: getStoredGitHubToken,
    });
  }
  return new ApiStore();
}

export * from './types';
export { ApiStore } from './api-store';
export {
  GitHubStore,
  getStoredGitHubToken,
  setStoredGitHubToken,
  clearStoredGitHubToken,
} from './github-store';
