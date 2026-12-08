import { useTranslation } from "react-i18next";
import { Link, redirect, useFetcher, useSearchParams } from "react-router";
import { workerContext } from "~/util/worker-context";
import { Button, TextArea, Label, Input } from "react-aria-components";
import type { Route } from "./+types/feedback";
import { readFormData } from "~/util/form-data";
import { Card } from "~/components/card";
import { PageShell } from "~/components/page-shell";
import { siteAndLocale } from "~/site/route-meta";

export const meta: Route.MetaFunction = ({ matches }) => {
  const { site, locale } = siteAndLocale(matches);
  const { siteName } = site.copy[locale];
  const title =
    locale === "nl" ? "Feedback – " + siteName : "Feedback – " + siteName;
  const description =
    locale === "nl"
      ? "Geef feedback over de " + siteName
      : "Give feedback about the " + siteName;

  return [{ title }, { name: "description", content: description }];
};

export async function action({ request, context }: Route.ActionArgs) {
  const formData = await readFormData(request);
  const field = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };

  const feedback = {
    currentTools: field("currentTools"),
    improvements: field("improvements"),
    interestedInCustomTools: field("interestedInCustomTools"),
    email: field("email"),
    additionalComments: field("additionalComments"),
    submittedAt: new Date().toISOString(),
    userAgent: request.headers.get("user-agent") ?? "",
  };

  const store = context.get(workerContext)?.env.FEEDBACK_KV;
  if (store) {
    const key = `feedback:${Date.now()}:${crypto.randomUUID()}`;
    await store.put(key, JSON.stringify(feedback));
  } else {
    // Without the KV binding (local dev outside the Worker) the submission
    // is dropped. Not logged: it can hold an email address.
    console.warn("FEEDBACK_KV is not bound; feedback not stored");
  }

  return redirect("/feedback?success=true");
}

export default function FeedbackPage() {
  const { t } = useTranslation();
  const fetcher = useFetcher();
  const [searchParams] = useSearchParams();

  // Check for success in URL
  const isSuccess = searchParams.get("success") === "true";

  if (isSuccess) {
    return (
      <PageShell>
        <Card>
          <div className="text-center py-8">
            <div className="heading-1 mbe-4">&#10003;</div>
            <h1 className="heading-3 mbe-4">{t("feedbackThankYou")}</h1>
            <p className="text-gray-11 mbe-6">{t("feedbackThankYouMessage")}</p>
            <Link to="/" className="cta-button">
              {t("backToViewer")}
            </Link>
          </div>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <h1 className="heading-2 mbe-2">{t("feedbackTitle")}</h1>
      <p className="text-gray-11 mbe-8">{t("feedbackSubtitle")}</p>

      <fetcher.Form method="post" className="space-y-6">
        <Card>
          <div className="space-y-6">
            {/* Question 1: Current tools */}
            <div>
              <Label className="block text-sm font-medium text-gray-12 mbe-2">
                {t("feedbackQ1")} <span className="text-red-500">*</span>
              </Label>
              <TextArea
                name="currentTools"
                required
                className="w-full p-3 border border-gray-6 rounded-sm resize-y min-h-24"
                placeholder={t("feedbackQ1Placeholder")}
              />
            </div>

            {/* Question 2: Improvements */}
            <div>
              <Label className="block text-sm font-medium text-gray-12 mbe-2">
                {t("feedbackQ2")} <span className="text-red-500">*</span>
              </Label>
              <TextArea
                name="improvements"
                required
                className="w-full p-3 border border-gray-6 rounded-sm resize-y min-h-24"
                placeholder={t("feedbackQ2Placeholder")}
              />
            </div>

            {/* Question 3: Interest in custom tools */}
            <div>
              <Label className="block text-sm font-medium text-gray-12 mbe-2">
                {t("feedbackQ3")} <span className="text-red-500">*</span>
              </Label>
              <div className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="interestedInCustomTools"
                    value="yes"
                    required
                    className="size-4"
                  />
                  <span>{t("feedbackQ3Yes")}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="interestedInCustomTools"
                    value="maybe"
                    className="size-4"
                  />
                  <span>{t("feedbackQ3Maybe")}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="interestedInCustomTools"
                    value="no"
                    className="size-4"
                  />
                  <span>{t("feedbackQ3No")}</span>
                </label>
              </div>
            </div>

            {/* Email capture */}
            <div>
              <Label className="block text-sm font-medium text-gray-12 mbe-2">
                {t("feedbackEmail")}
              </Label>
              <Input
                type="email"
                name="email"
                className="w-full p-3 border border-gray-6 rounded-sm"
                placeholder={t("feedbackEmailPlaceholder")}
              />
              <p className="text-xs text-gray-11 mbs-1">
                {t("feedbackEmailNote")}
              </p>
            </div>

            {/* Additional comments */}
            <div>
              <Label className="block text-sm font-medium text-gray-12 mbe-2">
                {t("feedbackAdditional")}
              </Label>
              <TextArea
                name="additionalComments"
                className="w-full p-3 border border-gray-6 rounded-sm resize-y min-h-20"
                placeholder={t("feedbackAdditionalPlaceholder")}
              />
            </div>
          </div>
        </Card>

        <div className="flex gap-4">
          <Button
            type="submit"
            isDisabled={fetcher.state === "submitting"}
            className="cta-button"
          >
            {fetcher.state === "submitting"
              ? t("feedbackSubmitting")
              : t("feedbackSubmit")}
          </Button>
          <Link to="/" className="cta-button-secondary">
            {t("cancel")}
          </Link>
        </div>
      </fetcher.Form>
    </PageShell>
  );
}
