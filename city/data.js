// Everything the city says lives here. A building is a company, a floor is a project,
// and the rooms are the parts of its case study. Change this file to change the site.
// "months" sets the height (two storeys for every three months). "result" is optional:
// a floor without one gets three rooms instead of four. "art" names a drawing in art.js.
// "site" is the page the big screen links to and "shot" is its screenshot (1280 x 720); a floor's own win over its building's.
// "action" replaces the link's usual "Open <site>" wording.
export const BUILDINGS = [
  {
    id: 'upwork', name: 'Upwork', where: 'Client in Canada, under NDA', role: 'Senior front-end engineer, freelance',
    dates: 'Sep 2022 to now', months: 52, style: 'fins', at: [0, -66], az: 0.42,
    about: 'Long-term work for a client on Upwork. Their product shows large companies how their offices are used, and I’ve worked on its front end since 2022.',
    floors: [
      { id: 'floor-plans', name: 'Floor-plan editor', brief: 'Customers needed to work on plans of their own offices, in the browser.', built: 'You upload a plan, then draw, edit and style zones directly on it.', tools: ['Angular', 'TypeScript', 'FabricJS'], art: 'zones' },
      { id: 'roles', name: 'Role-based dashboard', brief: 'Different types of customer use the same product, and must not see each other’s data.', built: 'A dashboard where each customer type sees only its own data.', tools: ['Angular', 'GoodData', 'TypeScript'], art: 'dashboard' },
      { id: 'load-time', name: 'Faster loading', brief: 'The dashboards took too long to open.', built: 'Lazy loading, and tighter data fetching, so a screen asks only for what it shows.', result: 'Dashboard load time went down by about 40%.', stat: '~40%', statNote: 'less time to load', tools: ['Angular', 'RxJS', 'Lazy loading'], art: 'loading' },
      { id: 'live', name: 'Live updates', brief: 'How full an office is changes all day, so a page that waits for a refresh is out of date.', built: 'Numbers that update on screen while you watch, on RxJS streams.', tools: ['RxJS', 'Angular', 'TypeScript'], art: 'live' },
    ],
  },
  {
    id: 'appcarry', name: 'Appcarry', where: 'India', role: 'Front-end engineer, part-time',
    site: 'https://appcarry.com/', shot: 'city/shots/appcarry.webp', dates: 'May 2020 to Oct 2024', months: 53, style: 'grid', at: [-66, -66], az: 0.5,
    about: 'Performance marketing and ad tracking. I worked on it alongside my other roles for more than four years.',
    floors: [
      { id: 'ad-reports', name: 'Ad-tracking dashboards', brief: 'Marketers needed to see impressions, events, conversions and installs in one place.', built: 'Analytics dashboards and charted reports for all four.', tools: ['Angular', 'Charts', 'TypeScript'], art: 'dashboard' },
      { id: 'forms', name: 'Filters and forms', brief: 'Every report has its own filters, and the fields change with the data.', built: 'Filterable report screens, dynamic forms and a set of reusable components.', tools: ['Angular', 'RxJS', 'Components'], art: 'form' },
      { id: 'upgrade', name: 'Angular 12 to 17', brief: 'The product had to keep growing while its framework moved on.', built: 'I split the app into feature modules and covered it with unit tests, so new work had a stable base.', result: 'The app moved from Angular 12 to Angular 17.', stat: '12 → 17', statNote: 'five major versions', tools: ['Angular', 'Unit tests', 'Modules'], art: 'versions' },
      { id: 'ai', name: 'AI in the product', brief: 'The team wanted AI to help people inside the product they already use.', built: 'Recommendations, and text that completes as you type.', tools: ['Angular', 'AI interface', 'TypeScript'], art: 'complete' },
    ],
  },
  {
    id: 'prospecta', name: 'Prospecta Software', where: 'India', role: 'Senior front-end developer',
    site: 'https://www.prospecta.com/', shot: 'city/shots/prospecta.webp', nda: true, dates: 'Oct 2020 to Sep 2022', months: 24, style: 'bands', at: [66, -66], az: -0.42,
    about: 'Enterprise data governance, fed by SAP: bringing data in, checking its quality, and showing all of it in one view.',
    floors: [
      { id: 'mapping', name: 'Visual data mapping', brief: 'People needed to match the columns of a dataset they uploaded to data connected to SAP.', built: 'Two tables side by side. You drag a line from a column on the left to its match on the right.', result: 'Large files stay smooth to work with: a web worker does the parsing, and only the rows on screen are drawn.', stat: '10,000+', statNote: 'rows, still smooth', tools: ['Angular', 'Web workers', 'Virtual scroll'], art: 'table' },
      { id: 'ui-library', name: 'UI component library', brief: 'Several products needed to look like one brand.', built: 'A shared set of components in Storybook, with the brand’s colours and themes built in.', tools: ['Angular', 'Storybook', 'Theming'], art: 'form' },
      { id: 'data-suite', name: 'Data management suite', brief: 'Several products, all taking in large datasets from SAP.', built: 'Better screens across the suite, for data integration and quality management.', tools: ['Angular', 'TypeScript', 'SAP data'], art: 'table' },
      { id: 'data-view', name: '360-degree data view', brief: 'Operators spend the day moving through a complete view of the data.', built: 'Screens that stay responsive, and follow the way operators actually work.', tools: ['Angular', 'RxJS', 'TypeScript'], art: 'dashboard' },
    ],
  },
  {
    id: 'estater', name: 'Estater', where: 'Kuwait and Bahrain', role: 'Senior front-end developer',
    site: 'https://estater.com/', shot: 'city/shots/estater.webp', nda: true, dates: 'Feb 2018 to May 2020', months: 28, style: 'balconies', at: [-66, 0], az: 0.5,
    about: 'Land survey and property analytics, used to make real estate decisions in the Gulf.',
    floors: [
      { id: 'catchment', name: 'Catchment analysis', brief: 'Buyers need to know what surrounds a property, not only the property.', built: 'A customer tool for analysing the area around a site.', tools: ['Angular', 'Maps', 'TypeScript'], art: 'map' },
      { id: 'prices', name: 'Price trends', brief: 'A price means little without the prices around it.', built: 'Tools for price trends and for benchmarking one property against others.', tools: ['Angular', 'Charts', 'TypeScript'], art: 'trend' },
      { id: 'surveys', name: 'Survey apps', brief: 'Field survey results were still in documents and spreadsheets.', built: 'Apps that capture survey data digitally, with CSV upload for the old files.', tools: ['Angular', 'CSV import', 'TypeScript'], art: 'form' },
    ],
  },
  {
    id: 'irexx', name: 'Irexx Technologies', where: 'India', role: 'Front-end web developer',
    dates: 'Feb 2017 to Jan 2018', months: 12, style: 'brick', at: [66, 0], az: -0.4,
    about: 'My first role: real-time features that run in the browser.',
    floors: [
      { id: 'calls', name: 'Video calls', brief: 'People needed to call each other from a web page.', built: 'Front-end features for video calls in a WebRTC app.', tools: ['WebRTC', 'JavaScript', 'HTML and CSS'], art: 'call' },
      { id: 'transfer', name: 'Data transfer', brief: 'The same app also had to move data between the people on a call.', built: 'Front-end features for data transfer over WebRTC.', tools: ['WebRTC', 'JavaScript', 'HTML and CSS'], art: 'transfer' },
    ],
  },
  {
    id: 'workshop', name: 'Personal projects', where: 'My own time', role: 'Side projects, not client work',
    dates: '2026', months: 5, style: 'workshop', at: [0, 0], az: 0.35,
    about: 'Things I build for myself. Play one in your browser, or run the other at home.',
    floors: [
      { id: 'labcanvas', name: 'LabCanvas', brief: 'Home servers need a dashboard, and changing one usually means editing config files.', built: 'A dashboard you change by chatting with AI. Widgets run in a sandbox, and reach only the sites and secrets you approve.', tools: ['Python', 'FastAPI', 'SQLite', 'Preact', 'Docker'], site: 'https://github.com/shahnshahmalik/labcanvas', action: 'See the code', shot: 'city/shots/labcanvas.webp' },
      { id: 'craftworld', name: 'AI Craftworld', brief: 'A block-building world for kids, where a robot can help with the building.', built: 'A 3D game that runs in the browser. You dig, build and explore, or ask Builder the robot to build for you.', tools: ['Three.js', 'JavaScript', 'WebGL'], site: 'https://game.shahnshah.dev/craftworld-demo/', action: 'Play the demo', shot: 'city/shots/craftworld.webp' },
    ],
  },
];
export const ROOMS = { brief: 'The brief', built: 'What I built', result: 'The result', tools: 'Tools' };
// A floor that borrows its building's screenshot shows the company website, not the project itself.
BUILDINGS.forEach((b) => b.floors.forEach((f) => { f.company = !f.shot && !!b.shot; f.site ??= b.site; f.shot ??= b.shot; }));
export const siteName = (url) => url.replace(/^https:\/\/(www\.)?/, '').split('/')[0];
