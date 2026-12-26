import { fireEvent, render, screen, waitFor, waitForElementToBeRemoved, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MantineProvider } from '@mantine/core';
import { beforeEach, expect, test, vi } from 'vitest';
import App from './App';
import MessageIn from './messageIn';
import { parseArchiveDate } from './archiveDate';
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

test('provides the contact’s Wikipedia article as an external link in the thread', async () => {
  const user = userEvent.setup();
  render(<MantineProvider env="test"><App /></MantineProvider>);
  expect(screen.queryByRole('link', { name: /Wikipedia/ })).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: /Tim Urban/ }));
  expect(screen.queryByRole('link', { name: /Wikipedia/ })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: "Who's in this chat" }));
  const dialog = await screen.findByRole('dialog', { name: "Who's in this chat" });
  const link = within(dialog).getByRole('link', { name: 'Tim Urban on Wikipedia (opens in a new tab)' });
  expect(link).toHaveAttribute('href', 'https://en.wikipedia.org/wiki/Tim_Urban_(author)');
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  expect(within(link.closest('li')).getByText('Co-founder and writer of the blog Wait But Why')).toBeInTheDocument();
});

test('reveals group participant bios and links in a dismissible popover', async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, '', '#' + encodeURIComponent('Egon Durban, Martha Twitter NomGov, Bret Taylor, Parag'));
  render(<MantineProvider env="test"><App /></MantineProvider>);

  const info = screen.getByRole('button', { name: "Who's in this chat" });
  expect(info).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('link', { name: /on Wikipedia/ })).not.toBeInTheDocument();

  await user.tab();
  expect(info).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(info).toHaveAttribute('aria-expanded', 'true');
  expect(await screen.findByRole('dialog', { name: "Who's in this chat" })).toBeInTheDocument();

  const links = screen.getAllByRole('link', { name: /on Wikipedia/ });
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    'https://en.wikipedia.org/wiki/Martha_Lane_Fox',
    'https://en.wikipedia.org/wiki/Bret_Taylor',
    'https://en.wikipedia.org/wiki/Parag_Agrawal',
  ]);
  const entries = screen.getAllByRole('listitem');
  expect(entries).toHaveLength(3);
  expect(entries[0]).toHaveTextContent('Co-founder of Lastminute.com and former Twitter board member');
  expect(entries[1]).toHaveTextContent('Twitter board chair during the acquisition and former co-CEO of Salesforce');
  expect(entries[2]).toHaveTextContent('CEO of Twitter when Musk acquired it');

  await waitFor(() => expect(links[0]).toHaveFocus());
  await user.keyboard('{Escape}');
  expect(info).toHaveAttribute('aria-expanded', 'false');
  await waitFor(() => expect(info).toHaveFocus());
  await waitFor(() => expect(screen.queryByRole('dialog', { name: "Who's in this chat" })).not.toBeInTheDocument());
});

test('identifies Satya Nadella as CEO of Microsoft', async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, '', '#' + encodeURIComponent('Satya, Reid Hoffman'));
  renderApp();

  await user.click(screen.getByRole('button', { name: "Who's in this chat" }));
  const link = await screen.findByRole('link', { name: 'Satya Nadella on Wikipedia (opens in a new tab)' });
  expect(within(link.closest('li')).getByText('CEO of Microsoft')).toBeInTheDocument();
});

test('does not link to a different person with the same name', async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, '', '#Brian%20Kingston');
  render(<MantineProvider env="test"><App /></MantineProvider>);

  expect(screen.getByRole('button', { name: 'Back to messages' })).toBeInTheDocument();
  const info = screen.getByRole('button', { name: "Who's in this chat" });
  await user.click(info);
  const dialog = await screen.findByRole('dialog', { name: "Who's in this chat" });
  const emptyMessage = within(dialog).getByText('No contact bios available for this chat.');
  expect(screen.queryByRole('link', { name: /Wikipedia/ })).not.toBeInTheDocument();
  await waitFor(() => expect(emptyMessage).toHaveFocus());
  await user.keyboard('{Escape}');
  expect(info).toHaveAttribute('aria-expanded', 'false');
  await waitFor(() => expect(info).toHaveFocus());
});

test('does not show Bill Gurley’s profile for BL Lee', async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, '', '#BL%20Lee');
  renderApp();

  expect(screen.getByRole('button', { name: 'Back to messages' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: "Who's in this chat" }));
  expect(await screen.findByRole('dialog', { name: "Who's in this chat" })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Wikipedia/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('img', { name: 'Bill Gurley' })).not.toBeInTheDocument();
});

test('links TJ to Talulah Riley’s Wikipedia article', async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, '', '#TJ');
  renderApp();

  await user.click(screen.getByRole('button', { name: "Who's in this chat" }));
  expect(await screen.findByRole('link', { name: 'Talulah Riley on Wikipedia (opens in a new tab)' }))
    .toHaveAttribute('href', 'https://en.wikipedia.org/wiki/Talulah_Riley');
});

test('a conversation button exposes the name, date, and preview', () => {
  renderApp();
  expect(screen.getByRole('button', { name: /Larry Ellison/ })).toHaveAccessibleName(
    /^Larry Ellison\s*2022-04-24\s*Haha thanks :\)$/
  );
});

test('links message URLs in both bubble directions without changing surrounding text', () => {
  const outgoing = 'Open (https://example.com/a_(b)), then https://one.testhttps://two.test.';
  const incoming = 'Read:https://example.com/story, please.';
  const { container } = render(
    <MessageIn
      name="Jack Dorsey"
      participants={['Jack Dorsey']}
      messages={[
        { sender: 'Self', content: outgoing },
        { sender: 'Jack Dorsey', content: incoming },
      ]}
    />,
    { wrapper: MantineProvider }
  );

  for (const [selector, text, urls] of [
    ['.myTextLast', outgoing, ['https://example.com/a_(b)', 'https://one.test', 'https://two.test']],
    ['.otherTextLast', incoming, ['https://example.com/story']],
  ]) {
    const bubble = container.querySelector(selector);
    const links = within(bubble).getAllByRole('link');
    expect(bubble.textContent).toBe(text);
    expect(links.map((link) => link.textContent)).toEqual(urls);
    links.forEach((link, index) => {
      expect(link).toHaveAttribute('href', urls[index]);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(link).toHaveClass('messageLink');
    });
  }
});

test('leaves empty messages and text without a usable HTTP URL untouched', () => {
  const { container } = render(
    <MessageIn
      name="Jack Dorsey"
      participants={['Jack Dorsey']}
      messages={[
        { sender: 'Self', content: null },
        { sender: 'Jack Dorsey', content: 'Nothing to link: https://. javascript:alert(1)' },
      ]}
    />,
    { wrapper: MantineProvider }
  );

  expect(container.querySelector('.myTextLast').textContent).toBe('');
  expect(screen.getByText('Nothing to link: https://. javascript:alert(1)')).toBeInTheDocument();
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});

test('renders the three repaired Michael Grimes URLs and leaves the preview as text', () => {
  const { container } = renderApp();
  const row = screen.getByRole('button', { name: /Michael Grimes/ });
  const preview = data['Michael Grimes'].last_message;
  expect(preview).toBe(data['Michael Grimes'].messages[38].content);
  expect(preview).toMatch(/\/status\/1523616659365277698$/);
  expect(within(row).getByText(preview)).toBeInTheDocument();
  expect(within(row).queryByRole('link')).not.toBeInTheDocument();

  fireEvent.click(row);
  const bubble = [...container.querySelectorAll('.otherTextLast')].find(
    (element) => element.textContent.startsWith("Sam Bankman Fried is why I'm calling")
  );
  const urls = [
    'https://twitter.com/sbf_ftx/status/1514588820641128452',
    'https://www.vox.com/platform/amp/recode/2021/3/20/22335209/sam-bankman-fried-joe-biden-ftx-cryptocurrency-effective-altruism',
    'https://ftx.us',
  ];
  expect(data['Michael Grimes'].messages[2].content).toBe(`Sam Bankman Fried is why I'm calling ${urls.join(' ')}`);
  expect(within(bubble).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(urls);
});

test('renders the repaired Bret Taylor tweet without its damaged share query', () => {
  const url = 'https://twitter.com/trungtphan/status/1510994320471429131';
  window.history.replaceState(null, '', '#Bret%20Taylor');
  renderApp();

  expect(data['Bret Taylor'].messages[10].content).toBe(url);
  expect(screen.getByRole('link', { name: url })).toHaveAttribute('href', url);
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
  const panel = container.querySelector('.conversationList');
  await user.type(screen.getByPlaceholderText('Search'), 'Larry Ell');
  panel.scrollTop = 75;

  const row = screen.getByRole('button', { name: /Larry Ellison/ });
  await user.click(row);
  expect(panel).toHaveAttribute('inert');
  expect(screen.queryByRole('button', { name: /Larry Ellison/ })).not.toBeInTheDocument();
  expect(panel.scrollTop).toBe(75);
  await user.click(screen.getByRole('button', { name: 'Back to messages' }));

  expect(await screen.findByPlaceholderText('Search')).toHaveValue('Larry Ell');
  expect(panel.scrollTop).toBe(75);
  expect(rows(container)).toHaveLength(1);
  expect(screen.getByRole('button', { name: /Larry Ellison/ })).toHaveFocus();
  expect(screen.getByRole('button', { name: /Larry Ellison/ })).toBe(row);
  expect(panel).not.toHaveAttribute('inert');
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

  await user.click(screen.getByRole('button', { name: 'Back to messages' }));
  expect(screen.getByRole('button', { name: /Larry Ellison/ })).toHaveFocus();
  await waitFor(() => expect(window.location.hash).toBe(''));
});

test.each([false, true])('respects reduced motion when navigating (reduce: %s)', async (reduced) => {
  const matchMedia = window.matchMedia.getMockImplementation();
  window.matchMedia.mockImplementation((query) => ({
    ...matchMedia(query),
    matches: query === '(prefers-reduced-motion: reduce)' && reduced,
  }));
  const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});

  try {
    const { container } = renderApp();
    const row = screen.getByRole('button', { name: /Larry Ellison/ });
    fireEvent.click(row);
    const pane = container.querySelector('.conversationThread');
    fireEvent.click(screen.getByRole('button', { name: 'Back to messages' }));

    expect(back).toHaveBeenCalledOnce();
    expect(row).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Back to messages' })).not.toBeInTheDocument();
    if (reduced) {
      expect(pane).not.toBeInTheDocument();
    } else {
      expect(pane).toHaveAttribute('inert');
      const transitionEnd = new Event('transitionend', { bubbles: true });
      Object.defineProperty(transitionEnd, 'propertyName', { value: 'transform' });
      fireEvent(pane, transitionEnd);
      expect(pane).not.toBeInTheDocument();
    }
  } finally {
    back.mockRestore();
    window.matchMedia.mockImplementation(matchMedia);
  }
});

test('unmounts the closing pane even if transitionend does not fire', async () => {
  const { container } = renderApp();
  fireEvent.click(screen.getByRole('button', { name: /Larry Ellison/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Back to messages' }));

  await waitForElementToBeRemoved(container.querySelector('.conversationThread'));
});

test('opens a conversation from an initial hash and clears it on in-app Back', async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, '', '?view=archive#Larry%20Ellison');
  renderApp();

  expect(screen.getByRole('button', { name: 'Back to messages' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Back to messages' }));

  expect(screen.getByRole('button', { name: /Larry Ellison/ })).toBeInTheDocument();
  expect(window.location.hash).toBe('');
  expect(window.location.search).toBe('?view=archive');
});

test('Back from a deep-linked conversation focuses search before the first row', async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, '', '#Alex%20Stillings');
  const { container } = renderApp();

  await user.click(screen.getByRole('button', { name: 'Back to messages' }));

  expect(screen.getByPlaceholderText('Search')).toHaveFocus();
  await user.tab();
  expect(rows(container)[0]).toHaveFocus();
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

test('opens Mathias Döpfner from the list with repaired April 6 timestamps', async () => {
  const user = userEvent.setup();
  const { container } = renderApp();
  await user.click(screen.getByRole('button', { name: /Mathias Döpfner/ }));

  const bubbles = [...container.querySelectorAll('.myTextLast, .otherTextLast')];
  const shortCall = screen.getByText('A short call about Twitter?').closest('.otherTextLast');
  expect(bubbles[bubbles.indexOf(shortCall) - 1]).toHaveTextContent('👍');
  expect(screen.getByText('Apr 6, 2022 at 9:23 AM')).toBeInTheDocument();
  expect(container.querySelector('.textContainer')).not.toHaveTextContent('Invalid Date');
});

test.each(Object.entries(data))('%s opens with every archived message', (name, conversation) => {
  window.history.replaceState(null, '', '#' + encodeURIComponent(name));
  const { container } = renderApp();

  expect(screen.getByRole('button', { name: 'Back to messages' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: "Who's in this chat" })).toBeInTheDocument();
  expect(container.querySelectorAll('.myTextLast, .otherTextLast')).toHaveLength(conversation.messages.length);
});

test.each([
  ['2022-03-30 14:54:37 (CDT)', '2022-03-30T19:54:37Z'],
  ['2022-01-24 23:13:08 (CST)', '2022-01-25T05:13:08Z'],
  ['2022-04-2418:25:20 (CDT)', '2022-04-24T23:25:20Z'],
  ['2022-04-24 22:44:44) (CDT)', '2022-04-25T03:44:44Z'],
])('parses archived date %s', (date, isoDate) => {
  expect(parseArchiveDate(date)?.timestamp).toBe(Date.parse(isoDate));
});

test.each(['', null, 'unknown', '2022-02-30 12:00:00 (CST)'])('rejects invalid archive date %j', (date) => {
  expect(parseArchiveDate(date)).toBeNull();
});

test('opens the about dialog', async () => {
  const user = userEvent.setup();
  const { container } = renderApp();

  await user.click(container.querySelector('.sideBar .iconWrapper'));
  expect(await screen.findByRole('dialog')).toHaveTextContent('Background');
});

test('archived messages contain verified OCR fixes and valid timestamps', () => {
  expect(data['Unknown'].messages[7].content).toContain('$7B');
  expect(data['Unknown'].messages[7].content).toContain('$1.2B');
  expect(data['Unknown'].messages[7].content).toContain('$4.8B');
  expect(data['Michael Grimes'].messages[12].content).toBe('Does Sam actually have $3B liquid?');
  expect(data['Jason Calacanis'].messages[77].content).toContain('Morgan Stanley');
  expect(data['Reid Hoffman'].messages[17].content).toContain('I took LI public');
  expect(data['Mike Pop'].messages[3].content).toContain('better AI');
  expect(data['Jack Dorsey'].messages[1].content).toBe(
    'https://twitter.com/elonmusk/status/1507777913042571267?s=20&t=8z3h0h0JG5ntB6Zuxd6IWg'
  );
  expect(data['Michael Grimes'].messages[16].content).toBe('https://youtu.be/D0W1v0kOELA');
  expect(data['Mathias Döpfner'].last_message).toBe(
    '<Attachment - application/vnd.openxmlformats-officedocument.wordprocessingml.document-Twitter Interview.docx>'
  );

  for (const conversation of Object.values(data)) {
    for (const message of conversation.messages) {
      expect(parseArchiveDate(message.date)).not.toBeNull();
      expect(message.content || '').not.toMatch(/\bl'(?:ll|d|m| m)\b/);
    }
  }
});
