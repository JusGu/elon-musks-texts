import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MantineProvider } from '@mantine/core';
import { expect, test } from 'vitest';
import App from './App';
import data from './output.json';

const renderApp = () => render(<App />, { wrapper: MantineProvider });
const rows = (container) => container.querySelectorAll('.messageBox');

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

  await user.click(container.querySelector('.messageHeaderBack'));
  expect(rows(container)).toHaveLength(Object.keys(data).length);
});

test('opens the about dialog', async () => {
  const user = userEvent.setup();
  const { container } = renderApp();

  await user.click(container.querySelector('.sideBar .iconWrapper'));
  expect(await screen.findByRole('dialog')).toHaveTextContent('Background');
});
