import bcrypt from 'bcrypt';
import { User, Award } from './models.js';

export const sampleAwards = [
  {
    title: 'Digital Storyteller of the Year',
    discipline: 'Digital',
    description: 'For original voices who turn everyday moments into stories that stay with us.',
    eligibility: 'Creators aged 18+ with an active public profile and original storytelling work.',
    ageGroups: ['18-25', '26-40', '41+'],
  },
  {
    title: 'Lifestyle Creator of the Year',
    discipline: 'Lifestyle',
    description:
      'Celebrating thoughtful perspectives on how we live, explore, and express ourselves.',
    eligibility: 'Creators aged 18+ publishing original lifestyle content on a public platform.',
    ageGroups: ['18-25', '26-40', '41+'],
  },
  {
    title: 'Creative Voice of the Year',
    discipline: 'Arts',
    description:
      'A stage for artists, performers, and makers whose creativity brings people together.',
    eligibility: 'Creators aged 18+ with an original art, music, performance, or design portfolio.',
    ageGroups: ['18-25', '26-40', '41+'],
  },
  {
    title: 'Community Impact Creator',
    discipline: 'Impact',
    description: 'Honouring voices that educate, inspire action, and make a meaningful difference.',
    eligibility: 'Creators aged 18+ who can describe the positive impact of their community work.',
    ageGroups: ['18-25', '26-40', '41+'],
  },
  {
    title: 'Young Digital Star',
    discipline: 'Junior',
    description: 'Big ideas have no age limit. Recognising the next generation of creative voices.',
    eligibility: 'Creators aged 8–17. Parent or legal guardian details and consent are required.',
    ageGroups: ['8-17'],
  },
  {
    title: 'Emerging Creator of the Year',
    discipline: 'Digital',
    description: 'For fresh perspectives finding their audience and shaping what comes next.',
    eligibility:
      'Creators aged 18+ with an active public profile and a developing body of original work.',
    ageGroups: ['18-25', '26-40', '41+'],
  },
  {
    title: 'Travel & Discovery Creator',
    discipline: 'Lifestyle',
    description: 'New places. New perspectives. Stories that bring the world a little closer.',
    eligibility: 'Creators aged 18+ sharing original travel, culture, or discovery content.',
    ageGroups: ['18-25', '26-40', '41+'],
  },
  {
    title: 'Young Changemaker',
    discipline: 'Junior',
    description: 'Recognising young people using their voice to make their communities better.',
    eligibility:
      'Creators aged 8–17 with a community project and parent or legal guardian consent.',
    ageGroups: ['8-17'],
  },
];

export const primaryAdmin = {
  name: 'Darshan Venkatesan',
  email: 'darshanvenkatesan2005@gmail.com',
  password: process.env.INITIAL_ADMIN_PASSWORD || 'Dar.1010',
};

export async function seedData(
  adminEmail = primaryAdmin.email,
  adminPassword = primaryAdmin.password,
) {
  for (const award of sampleAwards) {
    const slug = award.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await Award.updateOne(
      { slug },
      { $setOnInsert: { ...award, slug, active: true } },
      { upsert: true },
    );
  }
  if (adminPassword.length < 8) {
    throw new Error('Administrator seed password must have at least 8 characters.');
  }
  const normalizedEmail = adminEmail.trim().toLowerCase();
  await User.updateOne(
    { email: normalizedEmail },
    {
      $setOnInsert: {
        name: primaryAdmin.name,
        email: normalizedEmail,
        role: 'admin',
        passwordHash: await bcrypt.hash(adminPassword, 12),
        nominationCount: 0,
      },
    },
    { upsert: true },
  );
}
