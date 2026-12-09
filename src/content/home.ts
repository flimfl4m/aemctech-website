export const HOME = {
  h1: ['Build', 'Your', 'Tomorrow'],
  // Live home page, read 2026-12-08, with two missing spaces restored: its first sentence, then the rest.
  lead: 'AEMC Technologies can accelerate the idea creation, design, prototype, and launch of your connected products and devices.',
  statement: 'Our one-stop EU and US based shop takes your new smart and connected hardware devices from ideation to reality, and our global talent team can be deployed at a moment’s notice to provide scale and follow the sun for an effective workday.',
  // The core drawn in the hero: TruVision 640 PRO.
  figures: [['640 × 480', 'Detector'], ['12 µm', 'Pixel pitch'], ['21 × 21 × 19 mm', 'Size'], ['12.5 g', 'Weight']],
  facts: ['Since 2004', 'EU and US engineering team', 'Imaging devices', 'Connected devices', 'Mobile applications', 'Software and smart integration'],
  inside: {
    title: 'Inside the device',
    intro: 'One thermal core, taken apart.',
    layers: 'Every layer is a discipline we engineer.',
    /** text: two sentences, shown together everywhere. */
    services: [
      { id: 'imaging', name: 'Imaging Device Engineering', href: '/engineering/#imaging-device-engineering', more: 'More on imaging devices',
        text: ['Electrical engineering, optics and materials science, combined to design and develop imaging devices such as cameras, microscopes and telescopes.', 'The goal: high-quality images with high resolution, contrast and sensitivity, from devices that are compact, reliable and cost-effective.'] },
      { id: 'connected', name: 'Connected Device Engineering', href: '/engineering/#connected-device-engineering', more: 'More on connected devices',
        text: ['Devices that connect to the internet and to each other: hardware design, software development and system integration.', 'They communicate, collect and analyze data, and ultimately improve the user experience, in healthcare, automotive, home automation and more.'] },
      { id: 'mobile', name: 'Mobile Application Design', href: '/engineering/#mobile-application-design', more: 'More on mobile applications',
        text: ['A well-designed mobile application is easy to navigate, visually appealing and intuitive to use.', 'We weigh user experience, functionality and visual design, and optimize for different devices and operating systems, iOS or Android.'] },
      { id: 'software', name: 'Software Engineering & Smart Integration', href: '/engineering/#software-engineering', more: 'More on software engineering',
        text: ['End-to-end software development for smart and connected devices.', 'Our solutions optimize image and video stream processing, real-time data collection, and secure communication between hardware and the cloud.'] },
    ],
    /** On the phone's screen (the thermal scopes' descriptions), and the way there (the core's). */
    options: ['Graphic compass', 'Guided reticles', 'Graphic shot counter', 'On-screen controls'],
    link: 'Wi-Fi and USB video streaming',
  },
  supply: { title: 'What we supply', intro: 'The parts that go inside: thermal cores, displays, processors and components, with the software to run them.' },
  markets: {
    title: 'Markets',
    items: [
      { id: 'automotive-and-marine', name: 'Automotive and Marine', text: 'Components for engine control units, sensors, navigation and entertainment systems, and smart internetworking on board via the NMEA protocol.' },
      { id: 'medical-imaging', name: 'Medical Imaging', text: 'We have designed multiple medical imaging devices, including x-ray detectors and diagnostic imaging devices.' },
      { id: 'outdoor-and-hunting', name: 'Outdoor and Hunting', text: 'Hunting scopes enhanced with field interconnect capabilities and a connected app.' },
    ],
  },
  news: { title: 'News' },
  start: { title: 'Start a project', text: 'From ideation to reality: tell us about the device you want to build, or the part you need inside it.' },
} as const;
