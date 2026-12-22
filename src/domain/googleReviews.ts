export const emptyReviews = {
  profile: "",
  review: "",
  showProfile: false,
  showReview: false,
  afterOrder: false,
};
export type ReviewLinks = {
  profile?: string;
  review?: string;
  afterOrder?: string;
};
export function validGoogleLink(value?: string): value is string {
  return (
    !!value &&
    value.length <= 2048 &&
    !/[\s\x00-\x1f\x7f\\]/.test(value) &&
    /^https:\/\/(?:(?:www\.|maps\.)?google\.com(?:\.br)?\/maps\/|maps\.google\.com(?:\.br)?\/|maps\.app\.goo\.gl\/|goo\.gl\/maps\/|g\.page\/|share\.google\/|search\.google\.com\/local\/(?:write|place)review\?placeid=|business\.google\.com\/).+$/i.test(
      value,
    )
  );
}
export function validReviews(g: typeof emptyReviews) {
  return (
    ((!g.profile && !g.showProfile) || validGoogleLink(g.profile)) &&
    ((!g.review && !g.showReview && !g.afterOrder) || validGoogleLink(g.review))
  );
}
