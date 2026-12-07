import { Mail, MapPin, ArrowUpRight } from "lucide-react";
import { getProfile, getEntries, metadataFor } from "@/lib/content.mjs";
import PublicShell, { Socials } from "@/components/PublicShell";
import ContactForm from "@/components/ContactForm";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return metadataFor("contact", "/contact");
}
export default async function Contact() {
  const [p, items] = await Promise.all([getProfile(), getEntries()]);
  return (
    <PublicShell profile={p} active="contact">
      <section className="container contact-layout">
        <div className="contact-copy">
          <p className="eyebrow">LET’S CONNECT</p>
          <h1>{p.contactHeading}</h1>
          <p className="lead">{p.contactIntro}</p>
          <div className="contact-details">
            {p.email && (
              <a href={`mailto:${p.email}`}>
                <Mail size={20} />
                {p.email}
              </a>
            )}
            {p.location && (
              <p>
                <MapPin size={20} />
                {p.location}
              </p>
            )}
            {p.whatsapp && (
              <a
                href={`https://wa.me/${p.whatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Chat on WhatsApp <ArrowUpRight size={18} />
              </a>
            )}
            {p.bookingUrl && (
              <a href={p.bookingUrl} target="_blank" rel="noopener noreferrer">
                Book a conversation <ArrowUpRight size={18} />
              </a>
            )}
          </div>
          <Socials profile={p} />
        </div>
        <ContactForm services={items.filter((i) => i.kind === "service")} />
      </section>
    </PublicShell>
  );
}
