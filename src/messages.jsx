import './App.css';
import { Box, Input } from '@mantine/core';
import { IconSearch, IconQuestionMark } from '@tabler/icons-react';
import MessageBox from './messageBox';
import MessageIn from './messageIn';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { parseArchiveDate } from './archiveDate';
import data from './output.json'

function conversationFromHash() {
    try {
        const name = decodeURIComponent(window.location.hash.slice(1));
        return Object.hasOwn(data, name) ? name : null;
    } catch {
        return null;
    }
}

function Messages(props) {
    const {setModalOpened} = props;
    const [conversation, setConversation] = useState(conversationFromHash);
    const [search, setSearch] = useState('');
    const panelRef = useRef(null);
    const listRef = useRef(null);
    const backButtonRef = useRef(null);
    const rowRefs = useRef(new Map());
    const listPosition = useRef(null);
    const activeTransition = useRef(null);

    const selectConversation = useCallback((name) => {
        if (name && listRef.current) {
            listPosition.current = { name, scrollTop: panelRef.current.scrollTop };
        }
        setConversation(name);
    }, []);

    const navigate = useCallback((name) => {
        activeTransition.current?.skipTransition();
        activeTransition.current = null;
        const root = document.documentElement;

        if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
            (!name && listRef.current)) {
            delete root.dataset.conversationTransition;
            selectConversation(name);
            return;
        }

        root.dataset.conversationTransition = name ? 'open' : 'back';
        const transition = document.startViewTransition(() => {
            if (activeTransition.current === transition) {
                flushSync(() => selectConversation(name));
            }
        });
        activeTransition.current = transition;

        const finish = () => {
            if (activeTransition.current !== transition) return;
            activeTransition.current = null;
            delete root.dataset.conversationTransition;
        };
        transition.finished.then(finish, finish);
    }, [selectConversation]);

    useEffect(() => {
        const onPopState = () => navigate(conversationFromHash());
        window.addEventListener('popstate', onPopState);
        return () => {
            window.removeEventListener('popstate', onPopState);
            activeTransition.current?.skipTransition();
            activeTransition.current = null;
            delete document.documentElement.dataset.conversationTransition;
        };
    }, [navigate]);

    useLayoutEffect(() => {
        if (conversation) {
            panelRef.current.scrollTop = 0;
            backButtonRef.current.focus({ preventScroll: true });
        } else if (listPosition.current) {
            const { name, scrollTop } = listPosition.current;
            listPosition.current = null;
            panelRef.current.scrollTop = scrollTop;
            rowRefs.current.get(name)?.focus({ preventScroll: true });
        }
    }, [conversation]);

    function openConversation(name) {
        window.history.pushState({ conversation: name }, '', '#' + encodeURIComponent(name));
        navigate(name);
    }

    function closeConversation() {
        if (window.history.state?.conversation === conversation) {
            window.history.back();
        } else {
            window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
            navigate(null);
        }
    }

    let data_array = [];
    for (let key in data) {
        data_array.push({
            name: key,
            last_message: data[key]['last_message'],
            last_message_date: parseArchiveDate(data[key]['last_message_date']),
            participants: data[key]['participants'],
        });
    }
    data_array.sort(function (a, b) {
        return (b.last_message_date?.timestamp ?? -Infinity) - (a.last_message_date?.timestamp ?? -Infinity);
    });
    return (
        <div>
            <Box
                className="messages"
                ref={panelRef}
            >
                {!conversation ? (<div ref={listRef}>
                    <Box className='searchBar'>
                        <Input
                            leftSection={<IconSearch />}
                            placeholder="Search"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                            }}
                            style={{ width: '100%' }}
                        />
                        <div className='iconWrapperSmall' onClick={() => setModalOpened(true)}>
                            <IconQuestionMark size={50} color="#1a1b1e" />
                        </div>
                    </Box>

                    {data_array.filter((person) => person.name.toLowerCase().includes(search.toLowerCase())).map((person) => (
                        <MessageBox
                            key={person.name}
                            name={person.name}
                            message={person.last_message}
                            date={person.last_message_date?.day}
                            participants={person.participants}
                            onClick={() => openConversation(person.name)}
                            buttonRef={(button) => {
                                if (button) rowRefs.current.set(person.name, button);
                                else rowRefs.current.delete(person.name);
                            }}
                        />
                    ))}
                </div>)
                    : (
                        <MessageIn
                            name={conversation}
                            participants={data[conversation].participants}
                            messages={data[conversation].messages}
                            onBack={closeConversation}
                            backButtonRef={backButtonRef}
                        />
                    )}
            </Box>
        </div>
    );
}

export default Messages;
