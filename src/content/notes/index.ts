export interface Note { path: string; h1: string; kind: 'oled' | 'flcos' | 'soc'; line: string; intro: string; pointsTitle: string; pointsIntro: string; points: { name: string; text: string; step: string }[]; close: string[]; stageNote?: string; /** the product whose figures the drawing carries */ rows?: Record<string, string>; meta: string }
export const NOTE_PAGES: Record<string, Note> = {
  oled: {
    path: '/oled-displays/', h1: 'oLED Displays', kind: 'oled', line: 'oled-displays',
    rows: { resolution: '1920 × 1080', pixel_arrangement: 'RGBW', pixel_size: '13.8 µm × 13.8 µm' }, // FHD120, the display on the page's first picture
    meta: 'How oLED displays work, their seven advantages over LCDs, their drawbacks, and the oLED microdisplays AEMC Technologies supplies.',
    intro: 'oLED (organic light emitting diode) displays use organic compounds to emit light when an electric current is applied. Compared to traditional LCD displays, they have higher contrast ratios, faster refresh rates, wider viewing angles and lower power consumption. They can produce true blacks, as each pixel emits its own light independently rather than relying on a backlight. This makes them popular in smartphones, televisions and wearable devices.',
    pointsTitle: 'Advantages', pointsIntro: 'OLED displays offer several advantages over traditional display technologies like LCD (Liquid Crystal Display).',
    points: [
      { name: 'Better Picture Quality', step: 'pixels', text: 'OLED displays typically have higher contrast ratios and wider viewing angles compared to LCDs. Each pixel emits its own light, allowing for true black and vibrant colors without the need for a backlight.' },
      { name: 'Thinner And Lighter', step: 'backlight', text: 'They can be made thinner and lighter because they don’t require a separate backlight layer like LCDs. This suits thin and lightweight devices such as smartphones, tablets and OLED TVs.' },
      { name: 'Flexible And Curved Designs', step: 'bend', text: 'OLED technology allows for flexible and even curved display designs, opening up innovative form factors and new types of devices, such as foldable smartphones and curved OLED TVs.' },
      { name: 'Faster Response Time', step: 'fast', text: 'Faster response times compared to LCDs result in smoother motion and reduced motion blur, which is particularly important for gaming and fast-paced video content.' },
      { name: 'Energy Efficiency', step: 'energy', text: 'OLED displays only consume power for the pixels that are emitting light. LCDs require a constant backlight, even for displaying dark content, which can waste energy.' },
      { name: 'Wide Color Gamut', step: 'gamut', text: 'OLED displays can reproduce a wide range of colors, for applications where color accuracy and vibrancy are important, such as professional photography and video editing.' },
      { name: 'Durability And Lifespan', step: 'age', text: 'They have a longer lifespan compared to older display technologies like plasma displays, and when properly engineered they can also be quite durable. However, OLED displays are susceptible to degradation over time, particularly in brightness and color accuracy, which is a factor to consider for long-term use.' },
    ],
    close: ['Despite these advantages, OLED displays also have some drawbacks, including potential issues with image retention (burn-in), higher production costs compared to LCDs, and concerns about long-term reliability and lifespan. Ongoing advancements in OLED technology are addressing many of these challenges, making OLED displays increasingly popular in consumer electronics and display applications.'],
  },
  flcos: {
    path: '/flcos-displays/', h1: 'FLCOS Displays', kind: 'flcos', line: 'flcos-displays',
    meta: 'How FLCOS (ferroelectric liquid crystal on silicon) microdisplays work, their key features and limits, and the FL1401 Quad-VGA module.',
    intro: 'FLCOS displays, also known as ferroelectric liquid crystal on silicon displays, are a type of microdisplay technology that uses a ferroelectric liquid crystal layer to modulate light. They are commonly used in heads-up displays, projectors and near-eye displays. They offer high resolution, high contrast and low power consumption, and can display full-color images without the need for color filters or polarizers.',
    pointsTitle: 'Key features', pointsIntro: 'FLCOS displays are often used in electronic viewfinders (EVFs) for digital cameras, head-mounted displays (HMDs) for virtual reality (VR) and augmented reality (AR), and other projection systems.',
    points: [
      { name: 'Reflective Technology', step: 'ray', text: 'FLCOS displays reflect ambient light rather than emit their own light like OLED or LCD displays. This suits bright environments and outdoor settings where ambient light may be abundant.' },
      { name: 'Liquid Crystal Modulation', step: 'voltage', text: 'Liquid crystal cells are deposited on a silicon backplane. Each pixel consists of a liquid crystal cell on top of a reflective silicon surface. Applying voltage to the cells modulates the polarization of light passing through the layer, controlling the amount of light that is reflected.' },
      { name: 'High Resolution', step: 'pixels', text: 'The small size of the individual silicon-based microdisplay elements allows for sharp and detailed imagery, which is particularly important for digital cameras and VR/AR headsets.' },
      { name: 'Color Reproduction', step: 'color', text: 'FLCOS displays can produce vibrant and accurate colors. Color reproduction is achieved through color filters or color sequential techniques, depending on the specific implementation.' },
      { name: 'Compact Size', step: 'compact', text: 'Typically compact and lightweight, they integrate into portable devices such as digital cameras and VR/AR headsets, and allow for sleek and ergonomic designs.' },
      { name: 'Low Power Consumption', step: 'power', text: 'Efficient use of the reflective technology and optimized driving circuitry keep power consumption relatively low, for battery-powered devices such as digital cameras and portable electronics.' },
      { name: 'Fast Response Time', step: 'fast', text: 'Fast response times reduce motion blur and maintain a smooth viewing experience, particularly in VR/AR applications where rapid head movements are common.' },
      { name: 'Scalability', step: 'scale', text: 'The technology scales to various sizes and resolutions, from compact EVFs in digital cameras to high-resolution HMDs in VR/AR systems.' },
    ],
    close: ['While FLCOS displays offer many advantages, they also have some limitations, including potential issues with image quality in low-light conditions, limited viewing angles and manufacturing complexity. Ongoing research and development efforts are addressing these challenges, paving the way for continued advancements in FLCOS display technology.'],
  },
  processors: {
    path: '/next-level-media-processors/', h1: 'Next Level Media Processors', kind: 'soc', line: 'media-processors',
    meta: 'What next-level media processors do, seven characteristics from AI to security, and the ERG1045 thermal ISP and AI processor.',
    intro: 'Media processors are advanced microprocessors that are optimized to handle high-performance multimedia applications, in devices including smartphones, tablets, televisions and gaming consoles. Next-level media processors deliver exceptional graphics and video performance. They handle video encoding and decoding, 3D graphics rendering and audio processing with ease, for a smooth and seamless multimedia experience.',
    pointsTitle: 'Characteristics and advancements', pointsIntro: 'These processors are designed to deliver high performance, energy efficiency and advanced features for demanding multimedia applications across devices and platforms.',
    stageNote: 'The block diagram is the ERG1045’s.',
    points: [
      { name: 'High Performance', step: 'cpu', text: 'Powerful CPU (Central Processing Unit) and GPU (Graphics Processing Unit) cores, with dedicated hardware accelerators for multimedia tasks, enable smooth playback of high-resolution videos, real-time video editing and immersive gaming experiences.' },
      { name: 'Hardware Acceleration', step: 'video', text: 'Specialized hardware blocks take on video decoding (e.g., H.264, H.265/HEVC, VP9), video encoding, image processing (e.g., resizing, filtering, color correction) and audio processing (e.g., decoding, mixing, spatial audio). Offloading these tasks from the CPU and GPU improves performance and energy efficiency.' },
      { name: 'AI And Machine Learning', step: 'ai', text: 'Some next-level media processors integrate AI and machine learning for content analysis (e.g., scene detection, object recognition), image enhancement (e.g., super-resolution, noise reduction) and personalized content recommendation.' },
      { name: 'Low Power Consumption', step: 'bus', text: 'High performance with minimal power consumption means longer battery life and better thermal management. Techniques such as dynamic voltage and frequency scaling (DVFS) and adaptive clock gating help optimize power efficiency.' },
      { name: 'Multimedia Standards Support', step: 'standards', text: 'Support for a wide range of standards and formats: video codecs (e.g., H.264, H.265/HEVC, VP9), audio codecs (e.g., AAC, MP3, Dolby Atmos), image formats (e.g., JPEG, PNG, WebP) and streaming protocols (e.g., HLS, MPEG-DASH).' },
      { name: 'Connectivity', step: 'interfaces', text: 'High-speed interfaces such as USB, PCIe, HDMI, DisplayPort and Ethernet, and wireless technologies such as Wi-Fi, Bluetooth and NFC (Near Field Communication), for seamless integration with external devices and networks.' },
      { name: 'Security', step: 'security', text: 'Hardware-based security features, such as secure boot, secure key storage and hardware-based DRM support, protect sensitive content such as digital rights management (DRM)-protected media against piracy, tampering and unauthorized access.' },
    ],
    close: ['Overall, next-level media processors play a crucial role in enabling advanced multimedia experiences across smartphones, tablets, smart TVs, gaming consoles, automotive infotainment systems and IoT (Internet of Things) devices. As multimedia technologies continue to evolve, they will likely undergo further advancements to meet the growing demands for richer, more immersive and more interactive media content.'],
  },
};
