import { useEffect, useState } from 'react';
import { TitleBlock } from '../components/Bits';
import { SocialLinks } from '../components/Footer';
import { EnquiryForm } from '../components/Forms';
import { SITE } from '../content/site';

export const head = () => ({ title: 'Contact Us | AEMC Technologies', description: `Contact AEMC Technologies in Phoenix, Arizona: ${SITE.phone}, ${SITE.email}. Ask for a quote or start a project.`, path: '/contact-us/' });
export default function Contact() {
  const [off, setOff] = useState(false);
  useEffect(() => { setOff(new URLSearchParams(location.search).has('unsubscribed')); }, []);
  const c = SITE.contact;
  return (
    <>
      <div className="page-hero page-hero--tight"><div className="wrap"><TitleBlock n="06">Contact</TitleBlock><h1>Get In Touch</h1>{off && <p className="notice" role="status">You are unsubscribed from AEMC Technologies news.</p>}</div></div>
      <div className="wrap contact">
        <div className="contact__l">
          <dl className="facts-list"><div><dt>Phone</dt><dd><a href={SITE.tel}>{SITE.phone}</a></dd></div><div><dt>Email</dt><dd><a href={`mailto:${SITE.email}`}>{SITE.email}</a></dd></div></dl>
          <div className="map on-blueprint"><svg viewBox="0 0 48 48" aria-hidden="true"><path className="ax" d="M24 0v48M0 24h48" /><circle className="c" cx="24" cy="24" r="14" /><path d="M19 19h10v10H19z" fill="var(--amber)" /></svg><address>{SITE.address}</address><a className="link link--tap" href={SITE.maps} rel="noopener">Open in Google Maps</a></div>
          <div className="person"><h2>{c.name}</h2><p>{c.role}</p><p><a className="link link--tap" href={c.tel}>{c.phone}</a></p><p><a className="link link--tap" href={`mailto:${c.email}`}>{c.email}</a></p></div>
          <SocialLinks />
        </div>
        <section id="quote" aria-labelledby="write"><h2 id="write" className="mb-8">Get A Quote</h2><EnquiryForm /></section>
      </div>
    </>
  );
}
