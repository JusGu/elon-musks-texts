import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { expect, test } from 'vitest';
import AvatarCustom, { contactPhotos } from './avatar';

const renderAvatars = (participants) => render(<AvatarCustom participants={participants} />, {
  wrapper: MantineProvider,
});

test('maps every contact photo to an existing WebP file', () => {
  const filenames = Object.values(contactPhotos);

  expect(filenames).toHaveLength(44);
  expect(filenames.every((filename) => filename.endsWith('.webp'))).toBe(true);
  expect(filenames.sort()).toEqual(readdirSync(resolve('public/pfps')).sort());
});

test.each([
  ['Adeo Ressi', 'Adeo Ressi', 'adeo-ressi.webp'],
  ['James Gorman', 'James Gorman', 'james-gorman.webp'],
  ['Martha Twitter NomGov', 'Martha Twitter NomGov', 'martha-lane-fox.webp'],
  ['Satya', 'Satya Nadella', 'satya-nadella.webp'],
  ['Sam BF', 'Sam Bankman-Fried', 'sam-bankman-fried.webp'],
  ['Parag', 'Parag Agrawal', 'parag-agrawal.webp'],
  ['BL Lee', 'Bill Gurley', 'bill-gurley.webp'],
  ['Mathias Döpfner', 'Mathias Dopfner', 'mathias-dopfner.webp'],
  ['TJ', 'TJ', 'talulah-riley.webp'],
])('loads the photo for %s lazily at avatar size', (participant, name, filename) => {
  renderAvatars([participant]);

  const photo = screen.getByRole('img', { name });
  expect(photo).toHaveAttribute('src', `${import.meta.env.BASE_URL}pfps/${filename}`);
  expect(photo).toHaveAttribute('loading', 'lazy');
  expect(photo).toHaveAttribute('decoding', 'async');
  expect(photo).toHaveAttribute('width', '50');
  expect(photo).toHaveAttribute('height', '50');
});

test.each([
  ['James Musk', 'JM'],
  ['Kyle', 'KY'],
  ['Maddie', 'MA'],
  ['Mike Pop', 'MP'],
  ['Unknown', 'UN'],
])('renders initials without an image source for %s', (participant, initials) => {
  const { container } = renderAvatars([participant]);

  expect(screen.getByText(initials)).toBeInTheDocument();
  expect(container.querySelector('[src]')).toBeNull();
});

test('does not request a photo for an empty participant list', () => {
  const { container } = renderAvatars([]);

  expect(container.querySelector('[src]')).toBeNull();
});

test('falls back to initials if a photo fails to load', () => {
  const { container } = renderAvatars(['James Gorman']);

  fireEvent.error(screen.getByRole('img', { name: 'James Gorman' }));

  expect(screen.getByText('JG')).toBeInTheDocument();
  expect(container.querySelector('[src]')).toBeNull();
});
