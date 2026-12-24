export const SITE = {
  name: 'Next Stop',
  nameHi: 'अगला स्टेशन',
  author: 'Sourabh Somani',
  description: 'A blog by Sourabh Somani about code, AI and things worth building. Every post is a station.',
  // Paste a subscribe address here to open the ticket counter. It must accept a POST
  // with the field "email" and answer with status 200 when the address is saved.
  // While this is empty, the ticket shows the RSS link instead.
  subscribeEndpoint: '',
  links: {
    main: 'https://sourabhsomani.com',
    github: 'https://github.com/sourabhsomani',
    linkedin: 'https://www.linkedin.com/in/sourabh-somani-28969234/',
    x: 'https://twitter.com/sourabh_somani',
    csharpcorner: 'https://www.c-sharpcorner.com/members/sourabh-somani',
  },
};

/** Address inside the site, correct for a custom domain and for a project page. */
export const url = (path = '') =>
  `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...o });
export const longDate = (d: Date) => fmt({ day: 'numeric', month: 'long', year: 'numeric' }).format(d);
export const shortDate = (d: Date) => fmt({ day: '2-digit', month: 'short', year: '2-digit' }).format(d);
export const monthName = (d: Date) => fmt({ month: 'long', year: 'numeric' }).format(d);
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
export const readsText = (n: number) => (n >= 1000 ? `${Math.floor(n / 1000)}K reads` : `${n} reads`);
