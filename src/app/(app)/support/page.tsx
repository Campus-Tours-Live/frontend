import { FaqAccordion } from "@/components/support/FaqAccordion";
import { FAQ_ITEMS, SUPPORT_EMAIL } from "@/components/support/faqItems";
import { Link, SectionHeading } from "@/components/ui";

/**
 * Support — static FAQ plus a contact link. Chrome (header + side menu) comes from the (app)
 * route-group layout via AppShell.
 */
export default function SupportPage() {
  return (
    <div className="flex flex-col gap-8">
      <SectionHeading
        eyebrow="Help"
        title="Support"
        lead="Answers to common questions about booking and guiding tours."
        level={1}
      />
      <section aria-labelledby="faq-heading" className="flex flex-col gap-4">
        <SectionHeading title="Frequently asked questions" titleId="faq-heading" />
        <FaqAccordion items={FAQ_ITEMS} />
      </section>
      <section aria-labelledby="contact-heading" className="flex flex-col gap-2">
        <SectionHeading
          title="Still need help?"
          titleId="contact-heading"
          lead="Send us a message and we'll get back to you."
        />
        <p>
          <Link href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</Link>
        </p>
      </section>
    </div>
  );
}
