// Business facts. Every page reads them from here.
export const SITE = {
  name: 'AEMC Technologies',
  origin: 'https://aemctech.com',
  phone: '+1 (602) 284-4777',
  tel: 'tel:+16022844777',
  email: 'info@advancedemc.com',
  address: '12620 N Cave Creek Rd, Phoenix, AZ, 85022',
  addressParts: { street: '12620 N Cave Creek Rd', city: 'Phoenix', region: 'AZ', postal: '85022', country: 'US' },
  maps: 'https://www.google.com/maps/search/?api=1&query=12620+N+Cave+Creek+Rd%2C+Phoenix%2C+AZ+85022',
  contact: { name: 'Dara Stantcheva', role: 'Marketing Associate', phone: '+1 602 992 0744', tel: 'tel:+16029920744', email: 'dara@advancedemc.com' },
  social: [
    { name: 'Facebook', icon: 'facebook', href: 'https://www.facebook.com/people/AEMC-Technologies-LLC/100054242917347/' },
    { name: 'LinkedIn', icon: 'linkedin', href: 'https://www.linkedin.com/company/advancedemc/' },
    { name: 'X', icon: 'x', href: 'https://x.com/AEMC_Technology' },
    { name: 'Google', icon: 'google', href: 'https://g.page/r/CcOXM949JQh1EBM' },
  ],
} as const;
