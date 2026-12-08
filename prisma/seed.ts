// Demo data: one organization with a live event (full page, custom form, three ticket types,
// registrations spread over two weeks), a past closed event, and a draft.
// Run: npm run db:seed   (safe to re-run; it replaces the demo org)
import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const DEMO_EMAIL = "demo@gatepass.dev";

const FIRST = ["Aarav", "Diya", "Kabir", "Ananya", "Vihaan", "Ishita", "Arjun", "Meera", "Rohan", "Sneha", "Aditya", "Pooja", "Siddharth", "Neha", "Yash", "Tanvi", "Omkar", "Riya", "Pranav", "Sakshi"];
const LAST = ["Deshmukh", "Patil", "Kulkarni", "Joshi", "Wankhede", "Thakur", "Rao", "Iyer", "Shaikh", "Bhosale", "Gupta", "Mehta"];
const COLLEGES = ["Sipna COET", "PRMIT&R", "GCOE Amravati", "VNIT Nagpur", "COEP Pune", "Ramdeobaba Nagpur"];
const pick = <T,>(a: T[], i: number) => a[i % a.length];

async function main() {
  await db.organization.deleteMany({ where: { email: DEMO_EMAIL } });
  const org = await db.organization.create({
    data: {
      name: "Vidarbha Developers Collective",
      email: DEMO_EMAIL,
      phone: "+91 98220 00000",
      passwordHash: await bcrypt.hash("demo1234", 10),
      description: "Meetups and hack nights for developers in Amravati and Nagpur.",
    },
  });

  const summitPage = {
    template: "poster",
    theme: { accent: "#D23A1F", surface: "paper", type: "grotesk" },
    headline: "Amravati Dev Summit",
    tagline: "One day of talks from people who ship software in Vidarbha, plus a hiring corner and too much chai.",
    highlights: ["12 talks", "Hiring corner", "Free entry"],
    sections: [
      { id: "a1", type: "about", title: "About the summit", hidden: false, body: "The summit is a single-track day for students and working developers.\n\nEvery talk is about something the speaker actually built: a billing system for a bakery chain, a voice agent that answers clinic calls, a payroll engine. No sponsor pitches on stage." },
      { id: "a2", type: "schedule", title: "Schedule", hidden: false, items: [
        { time: "09:30", title: "Doors and registration", detail: "Show the QR code from your confirmation email." },
        { time: "10:15", title: "Offline-first billing in the real world", detail: "Keeping 10 outlets billing when the internet drops." },
        { time: "11:30", title: "Postgres row-level security, explained with mistakes", detail: "" },
        { time: "13:00", title: "Lunch", detail: "Included." },
        { time: "14:00", title: "Lightning talks", detail: "Five minutes each, sign up at the desk." },
        { time: "16:30", title: "Hiring corner", detail: "Local companies looking for freshers and interns." },
      ] },
      { id: "a3", type: "speakers", title: "Speakers", hidden: false, items: [
        { name: "Kavita Deshpande", role: "Engineering lead, Nagpur", photo: "", bio: "Runs a team of eight building logistics software." },
        { name: "Imran Shaikh", role: "Backend engineer", photo: "", bio: "Moves money around reliably for a living." },
        { name: "Neha Kulkarni", role: "Product designer", photo: "", bio: "Designs forms people actually finish." },
        { name: "Rahul Wankhede", role: "Founder, small SaaS", photo: "", bio: "Bootstrapped to 300 paying customers." },
      ] },
      { id: "a4", type: "sponsors", title: "Supported by", hidden: false, items: [
        { name: "Local Cloud Co.", tier: "Venue partner", logo: "", link: "" },
        { name: "Chai Point", tier: "Fuel", logo: "", link: "" },
        { name: "Synth Labs", tier: "Community", logo: "", link: "" },
      ] },
      { id: "a5", type: "venue", title: "Venue", hidden: false, address: "Sant Gadge Baba Amravati University\nAuditorium Hall 2\nAmravati, Maharashtra 444602", mapLink: "https://maps.google.com/?q=Sant+Gadge+Baba+Amravati+University", notes: "Two-wheeler parking at Gate 3. The hall is on the ground floor and step-free." },
      { id: "a6", type: "faqs", title: "FAQs", hidden: false, items: [
        { q: "Is it really free?", a: "Yes. Registration is required because the hall holds 250 people." },
        { q: "Can I come without a laptop?", a: "Yes. Talks only; the lightning-talk slots need slides on a pen drive." },
        { q: "I registered but can't come.", a: "Reply to your confirmation email and we'll free up your seat." },
      ] },
      { id: "a7", type: "contact", title: "Contact", hidden: false, email: DEMO_EMAIL, phone: "+91 98220 00000", note: "Replies within a day." },
    ],
  };

  const summitDate = new Date(Date.now() + 21 * 86_400_000);
  const summit = await db.event.create({
    data: {
      orgId: org.id, slug: "amravati-dev-summit-2027", name: "Amravati Dev Summit", category: "Conference",
      description: "A single-track day of talks from developers who ship software in Vidarbha.",
      date: new Date(summitDate.toISOString().slice(0, 10) + "T00:00:00Z"), startTime: "09:30", endTime: "17:30",
      mode: "OFFLINE", venue: "SGB Amravati University, Hall 2", organizerName: org.name, contactEmail: DEMO_EMAIL, contactPhone: org.phone,
      status: "PUBLISHED", maxCapacity: 250, page: summitPage,
      fields: { create: [
        { label: "Full name", type: "SHORT_TEXT", required: true, systemKey: "name", options: [], position: 0 },
        { label: "Email", type: "EMAIL", required: true, systemKey: "email", options: [], position: 1 },
        { label: "Phone", type: "PHONE", required: false, systemKey: "phone", options: [], position: 2 },
        { label: "College / Company", type: "SHORT_TEXT", required: true, options: [], position: 3, maxLength: 120 },
        { label: "You are a", type: "RADIO", required: true, options: ["Student", "Working professional", "Founder"], position: 4 },
        { label: "Year of study", type: "DROPDOWN", required: false, options: ["1st year", "2nd year", "3rd year", "4th year"], position: 5 },
        { label: "Topics you care about", type: "CHECKBOX", required: false, options: ["Backend", "Frontend", "AI", "Design", "Careers"], position: 6 },
      ] },
      tickets: { create: [
        { name: "General", description: "Working developers and everyone else.", quantity: 150, position: 0 },
        { name: "Student pass", description: "Bring your college ID.", quantity: 90, position: 1 },
        { name: "Speaker / volunteer", description: "Invite only.", quantity: 10, position: 2 },
      ] },
    },
    include: { fields: true, tickets: true },
  });

  // 46 registrations spread across the last 14 days
  const f = Object.fromEntries(summit.fields.map((x) => [x.label, x]));
  const regs: Prisma.RegistrationCreateManyInput[] = [];
  for (let i = 0; i < 46; i++) {
    const name = `${pick(FIRST, i * 7)} ${pick(LAST, i * 5)}`;
    const email = `${name.toLowerCase().replace(/\s/g, ".")}${i}@example.com`;
    const student = i % 3 !== 0;
    const ticket = summit.tickets[i % 11 === 0 ? 2 : student ? 1 : 0];
    const daysAgo = Math.floor(Math.pow((i * 37) % 100 / 100, 1.6) * 14);
    const answers = [
      { fieldId: f["Full name"].id, label: "Full name", type: "SHORT_TEXT", value: name },
      { fieldId: f["Email"].id, label: "Email", type: "EMAIL", value: email },
      { fieldId: f["Phone"].id, label: "Phone", type: "PHONE", value: `98${String(10000000 + i * 7919).slice(0, 8)}` },
      { fieldId: f["College / Company"].id, label: "College / Company", type: "SHORT_TEXT", value: student ? pick(COLLEGES, i) : "Synckraft Technologies" },
      { fieldId: f["You are a"].id, label: "You are a", type: "RADIO", value: student ? "Student" : "Working professional" },
      { fieldId: f["Year of study"].id, label: "Year of study", type: "DROPDOWN", value: student ? pick(["2nd year", "3rd year", "4th year"], i) : "" },
      { fieldId: f["Topics you care about"].id, label: "Topics you care about", type: "CHECKBOX", value: ["Backend", "AI", "Careers"].slice(0, (i % 3) + 1) },
    ];
    regs.push({
      code: `AMRA-${(i * 9973).toString(36).toUpperCase().padStart(6, "X").slice(-6)}`,
      eventId: summit.id, ticketId: ticket.id, name, email, phone: String(answers[2].value),
      answers, createdAt: new Date(Date.now() - daysAgo * 86_400_000 - i * 3_600_000),
    });
  }
  await db.registration.createMany({ data: regs });

  // A past event, closed
  const past = await db.event.create({
    data: {
      orgId: org.id, slug: "hack-night-2026", name: "Hack Night 2026", category: "Hackathon",
      description: "Six hours, pizza, and whatever you can ship.", date: new Date("2026-10-17T00:00:00Z"), startTime: "18:00", endTime: "23:59",
      mode: "OFFLINE", venue: "Synckraft office, Amravati", organizerName: org.name, contactEmail: DEMO_EMAIL, status: "CLOSED",
      page: { ...summitPage, template: "program", theme: { accent: "#1E6A3B", surface: "night", type: "mono" }, headline: "Hack Night 2026", tagline: "Six hours. Ship something.", highlights: ["6 hours"], sections: summitPage.sections.slice(0, 1) },
      fields: { create: [
        { label: "Full name", type: "SHORT_TEXT", required: true, systemKey: "name", options: [], position: 0 },
        { label: "Email", type: "EMAIL", required: true, systemKey: "email", options: [], position: 1 },
        { label: "Phone", type: "PHONE", required: false, systemKey: "phone", options: [], position: 2 },
      ] },
      tickets: { create: [{ name: "Hacker", quantity: 40, position: 0 }] },
    },
    include: { tickets: true },
  });
  await db.registration.createMany({
    data: Array.from({ length: 12 }, (_, i) => {
      const name = `${pick(FIRST, i * 3 + 1)} ${pick(LAST, i * 2 + 1)}`;
      return { code: `HACK-${(i * 7717 + 11).toString(36).toUpperCase().padStart(6, "Q").slice(-6)}`, eventId: past.id, ticketId: past.tickets[0].id, name,
        email: `${name.toLowerCase().replace(/\s/g, ".")}@example.com`, phone: "", answers: [], createdAt: new Date("2026-10-1" + (i % 6) + "T10:00:00Z") };
    }),
  });

  // A draft nobody can see yet
  await db.event.create({
    data: {
      orgId: org.id, slug: "react-native-workshop-2027", name: "React Native Workshop", category: "Workshop",
      description: "Build and ship an Android app in one afternoon.", date: new Date(Date.now() + 45 * 86_400_000), startTime: "14:00", endTime: "18:00",
      mode: "ONLINE", venue: "", onlineUrl: "https://meet.example.com/rn-workshop", organizerName: org.name, contactEmail: DEMO_EMAIL, status: "DRAFT",
      page: { ...summitPage, template: "program", theme: { accent: "#1F4E8C", surface: "white", type: "serif" }, headline: "React Native Workshop", tagline: "", highlights: [], sections: [] },
      fields: { create: [
        { label: "Full name", type: "SHORT_TEXT", required: true, systemKey: "name", options: [], position: 0 },
        { label: "Email", type: "EMAIL", required: true, systemKey: "email", options: [], position: 1 },
        { label: "Phone", type: "PHONE", required: false, systemKey: "phone", options: [], position: 2 },
      ] },
      tickets: { create: [{ name: "Seat", quantity: 60, position: 0 }] },
    },
  });

  console.log(`Seeded: ${org.email} / demo1234 · /event/${summit.slug}`);
}

main().finally(() => db.$disconnect());
