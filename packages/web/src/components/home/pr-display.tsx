import { GitMerge, GitPullRequest, XCircle } from "lucide-react";

export function getPRIcon(state: string) {
  switch (state.toLowerCase()) {
    case "merged":
      return <GitMerge className="h-4 w-4 text-purple-400" />;
    case "closed":
      return <XCircle className="h-4 w-4 text-red-400" />;
    case "draft":
      return <GitPullRequest className="h-4 w-4 text-zinc-400" />;
    default:
      return <GitPullRequest className="h-4 w-4 text-green-400" />;
  }
}
