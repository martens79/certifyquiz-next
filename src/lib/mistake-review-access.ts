// Who may open the error review is decided by the server (Premium, trial, admin
// or a package that includes "mistake_review"). The profile only mirrors that
// answer, so package rules are never duplicated in the frontend.
export type MistakeReviewAccess = "checking" | "allowed" | "denied";

export async function fetchMistakeReviewAccess(
  get: (path: string) => Promise<{ status: number }>
): Promise<Exclude<MistakeReviewAccess, "checking">> {
  try {
    const { status } = await get("/user/error-review?limit=1");
    // Only an explicit refusal locks the button. On any other failure the link
    // stays usable: the review page asks the server again and shows its gate.
    return status === 403 ? "denied" : "allowed";
  } catch {
    return "allowed";
  }
}
