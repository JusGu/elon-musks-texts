import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MantineProvider } from '@mantine/core';
import { beforeEach, expect, test } from 'vitest';
import App from './App';
import data from './output.json';

const renderApp = () => render(<App />, { wrapper: MantineProvider });
const rows = (container) => container.querySelectorAll('.messageBox');

beforeEach(() => {
  window.history.replaceState(null, '', window.location.pathname);
});

test('lists every conversation', () => {
  const { container } = renderApp();
  expect(rows(container)).toHaveLength(Object.keys(data).length);
});

test('search filters conversations by name, ignoring case', async () => {
  const user = userEvent.setup();
  const { container } = renderApp();

  await user.type(screen.getByPlaceholderText('Search'), 'LARRY ELL');
  expect(rows(container)).toHaveLength(1);
  expect(screen.getByText('Larry Ellison')).toBeInTheDocument();

  await user.type(screen.getByPlaceholderText('Search'), 'zzz');
  expect(rows(container)).toHaveLength(0);
});

test('opens a conversation and returns to the full list', async () => {
  const user = userEvent.setup();
  const { container } = renderApp();

  await user.click(screen.getByText('Larry Ellison'));
  expect(container.querySelectorAll('.myTextLast, .otherTextLast')).toHaveLength(
    data['Larry Ellison'].messages.length
  );

  expect(screen.getByRole('button', { name: 'Back to messages' })).toHaveClass('messageHeaderBack');
  await user.click(container.querySelector('.messageHeaderBack'));
  await screen.findByRole('button', { name: /Larry Ellison/ });
  expect(rows(container)).toHaveLength(Object.keys(data).length);
});

test('a conversation button exposes the name, date, and preview', () => {
  renderApp();
  const { last_message, last_message_date } = data['Larry Ellison'];
  expect(screen.getByRole('button', { name: /Larry Ellison/ })).toHaveAccessibleName(
    ['Larry Ellison', last_message_date.split(' ')[0], last_message].join(' ')
  );
});

test.each(['{Enter}', ' '])('opens a conversation with the keyboard (%j)', async (key) => {
  const user = userEvent.setup();
  renderApp();
  const row = screen.getAllByRole('button')[0];
  const name = row.querySelector('.messageName').textContent;

  await user.tab();
  await user.tab();
  expect(row).toHaveFocus();
  await user.keyboard(key);

  const back = screen.getByRole('button', { name: 'Back to messages' });
  expect(back).toHaveFocus();
  await user.keyboard('{Enter}');
  expect((await screen.findByText(name)).closest('button')).toHaveFocus();
});

test('restores the search, list scroll and selected row focus on Back', async () => {
  const user = userEvent.setup();
  const { container } = renderApp();
  const panel = container.querySelector('.messages');
  await user.type(screen.getByPlaceholderText('Search'), 'Larry Ell');
  panel.scrollTop = 75;

  await user.click(screen.getByRole('button', { name: /Larry Ellison/ }));
  expect(panel.scrollTop).toBe(0);
  await user.click(screen.getByRole('button', { name: 'Back to messages' }));

  expect(await screen.findByPlaceholderText('Search')).toHaveValue('Larry Ell');
  expect(panel.scrollTop).toBe(75);
  expect(rows(container)).toHaveLength(1);
  expect(screen.getByRole('button', { name: /Larry Ellison/ })).toHaveFocus();
});

test('browser Back returns to the list and Forward reopens the conversation', async () => {
  const user = userEvent.setup();
  renderApp();
  await user.click(screen.getByRole('button', { name: /Larry Ellison/ }));
  expect(window.location.hash).toBe('#Larry%20Ellison');

  window.history.back();
  expect(await screen.findByRole('button', { name: /Larry Ellison/ })).toHaveFocus();
  expect(window.location.hash).toBe('');

  window.history.forward();
  expect(await screen.findByRole('button', { name: 'Back to messages' })).toHaveFocus();
  expect(window.location.hash).toBe('#Larry%20Ellison');
});

test('opens a conversation from an initial hash and clears it on in-app Back', async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, '', '?view=archive#Larry%20Ellison');
  renderApp();

  expect(screen.getByText('Larry Ellison')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Back to messages' }));

  expect(screen.getByRole('button', { name: /Larry Ellison/ })).toBeInTheDocument();
  expect(window.location.hash).toBe('');
  expect(window.location.search).toBe('?view=archive');
});

test.each(['#Not%20a%20conversation', '#%ZZ', '#constructor'])(
  'keeps the list open for an invalid conversation hash (%s)',
  (hash) => {
    window.history.replaceState(null, '', hash);
    renderApp();

    expect(screen.getByRole('button', { name: /Larry Ellison/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Back to messages' })).not.toBeInTheDocument();
  }
);

test('opens the about dialog', async () => {
  const user = userEvent.setup();
  const { container } = renderApp();

  await user.click(container.querySelector('.sideBar .iconWrapper'));
  expect(await screen.findByRole('dialog')).toHaveTextContent('Background');
});
