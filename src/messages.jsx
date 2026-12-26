import './App.css';
import { Box, Input } from '@mantine/core';
import { IconSearch, IconQuestionMark } from '@tabler/icons-react';
import MessageBox from './messageBox';
import MessageIn from './messageIn';
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { parseArchiveDate } from './archiveDate';
import data from './output.json'

const conversations = Object.entries(data).map(([name, conversation]) => ({
    name,
    ...conversation,
    date: parseArchiveDate(conversation.last_message_date),
})).sort((a, b) => (b.date?.timestamp ?? -Infinity) - (a.date?.timestamp ?? -Infinity));

function conversationFromHash() {
    try {
        const name = decodeURIComponent(window.location.hash.slice(1));
        return Object.hasOwn(data, name) ? name : null;
    } catch {
        return null;
    }
}

const ConversationList = memo(function ConversationList({ setModalOpened, onOpen, rowRefs, searchInputRef }) {
    const [search, setSearch] = useState('');

    return (
        <>
            <Box className='searchBar'>
                <Input
                    ref={searchInputRef}
                    leftSection={<IconSearch />}
                    placeholder="Search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{ width: '100%' }}
                />
                <div className='iconWrapperSmall' onClick={() => setModalOpened(true)}>
                    <IconQuestionMark size={50} color="#1a1b1e" />
                </div>
            </Box>

            {conversations.filter(({ name }) => name.toLowerCase().includes(search.toLowerCase())).map((person) => (
                <MessageBox
                    key={person.name}
                    name={person.name}
                    message={person.last_message}
                    date={person.date?.day}
                    participants={person.participants}
                    onClick={() => onOpen(person.name)}
                    buttonRef={(button) => {
                        if (button) rowRefs.current.set(person.name, button);
                        else rowRefs.current.delete(person.name);
                    }}
                />
            ))}
        </>
    );
});

function Messages({ setModalOpened }) {
    const [thread, setThread] = useState(() => {
        const name = conversationFromHash();
        return name ? { name, open: true } : null;
    });
    const backButtonRef = useRef(null);
    const searchInputRef = useRef(null);
    const rowRefs = useRef(new Map());
    const lastOpenThread = useRef(null);
    const historyBackPending = useRef(false);

    const navigate = useCallback((name, returnToRow = false) => {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        setThread((current) => {
            if (name) {
                return current?.name === name && current.open ? current : { name, open: true, returnToRow };
            }
            if (!current?.open) return current;
            return reduce ? null : { ...current, open: false };
        });
    }, []);

    useEffect(() => {
        const onPopState = () => {
            historyBackPending.current = false;
            const name = conversationFromHash();
            navigate(name, window.history.state?.conversation === name);
        };
        window.addEventListener('popstate', onPopState);
        return () => window.removeEventListener('popstate', onPopState);
    }, [navigate]);

    useLayoutEffect(() => {
        if (thread?.open) {
            lastOpenThread.current = thread;
            backButtonRef.current.focus({ preventScroll: true });
        } else if (lastOpenThread.current) {
            const { name, returnToRow } = lastOpenThread.current;
            const row = returnToRow ? rowRefs.current.get(name) : null;
            (row ?? searchInputRef.current)?.focus({ preventScroll: true });
            lastOpenThread.current = null;
        }
    }, [thread]);

    const finishClose = useCallback((closingThread) => {
        setThread((current) => current === closingThread && !current.open ? null : current);
    }, []);

    useEffect(() => {
        if (!thread || thread.open) return;
        const timer = window.setTimeout(() => finishClose(thread), 280);
        return () => window.clearTimeout(timer);
    }, [thread, finishClose]);

    const openConversation = useCallback((name) => {
        if (historyBackPending.current) return;
        window.history.pushState({ conversation: name }, '', '#' + encodeURIComponent(name));
        navigate(name, true);
    }, [navigate]);

    function closeConversation() {
        navigate(null);
        if (window.history.state?.conversation === thread.name) {
            historyBackPending.current = true;
            window.history.back();
        } else {
            window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
        }
    }

    return (
        <Box className="messages" data-thread-open={thread?.open || undefined}>
            <div className="conversationList" inert={thread?.open} aria-hidden={thread?.open || undefined}>
                <ConversationList
                    setModalOpened={setModalOpened}
                    onOpen={openConversation}
                    rowRefs={rowRefs}
                    searchInputRef={searchInputRef}
                />
            </div>
            {thread && (
                <div
                    className="conversationThread"
                    key={thread.name}
                    inert={!thread.open}
                    aria-hidden={!thread.open || undefined}
                    onTransitionEnd={(event) => {
                        if (event.target === event.currentTarget && event.propertyName === 'transform' && !thread.open) {
                            finishClose(thread);
                        }
                    }}
                >
                    <MessageIn
                        name={thread.name}
                        participants={data[thread.name].participants}
                        messages={data[thread.name].messages}
                        onBack={closeConversation}
                        backButtonRef={backButtonRef}
                    />
                </div>
            )}
        </Box>
    );
}

export default Messages;
