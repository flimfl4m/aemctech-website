export const MARKETS = {
  h1: 'Markets',
  lead: 'Where our engineering goes to work: on the road and the water, in the clinic, and out in the field.',
  items: [
    { id: 'automotive-and-marine', name: 'Automotive and Marine', drawing: 'bus' as const, paras: [
      'Our projects in automotive electronics involve the application of electronics in vehicles to enhance their functionality, safety and performance. Our work includes components for engine control units, sensors, navigation systems, entertainment systems, and more.',
      'We also do work for boat and marine electronics. That includes smart internetworking via NMEA protocol for measuring temperature, speed, navigation and entertainment control units.'] },
    { id: 'medical-imaging', name: 'Medical Imaging', drawing: 'xray' as const, paras: [
      'Our projects on medical device electronics involve the use of electronic components in devices designed for medical purposes, such as diagnostics, monitoring, treatment and rehabilitation. These devices play a crucial role in healthcare by providing accurate data, enabling better patient care and improving medical procedures.',
      'We have designed multiple medical imaging devices, including x-ray detectors and diagnostic imaging devices.'] },
    { id: 'outdoor-and-hunting', name: 'Outdoor and Hunting', drawing: 'field' as const, paras: [
      'Our hunting scopes are designed to enhance accuracy and improve the overall hunting experience. They come in various magnification levels, lens coatings and reticle types to suit different hunting styles and environments. Many are equipped with features like waterproofing and shock resistance to withstand rugged outdoor conditions.',
      'Our hunting scopes are additionally enhanced with field interconnect capabilities. The connected app allows the user to see all hunters in the area, their location and targets, as well as to save images, stream video and remote control their cameras.'],
      link: { href: '/products/#thermal-scopes', text: 'See the thermal scopes' } },
  ] as { id: string; name: string; drawing: 'bus' | 'xray' | 'field'; paras: string[]; link?: { href: string; text: string } }[],
};
