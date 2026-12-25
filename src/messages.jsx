import './App.css';
import { Box, Input } from '@mantine/core';
import { IconSearch, IconQuestionMark } from '@tabler/icons-react';
import MessageBox from './messageBox';
import MessageIn from './messageIn';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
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

    const selectConversation = useCallback((name) => {
        if (name && listRef.current) {
            listPosition.current = { name, scrollTop: panelRef.current.scrollTop };
        }
        setConversation(name);
    }, []);

    useEffect(() => {
        const onPopState = () => selectConversation(conversationFromHash());
        window.addEventListener('popstate', onPopState);
        return () => window.removeEventListener('popstate', onPopState);
    }, [selectConversation]);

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
        selectConversation(name);
    }

    function closeConversation() {
        if (window.history.state?.conversation === conversation) {
            window.history.back();
        } else {
            window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
            selectConversation(null);
        }
    }

    let data_array = [];
    for (let key in data) {
        data_array.push({
            name: key,
            last_message: data[key]['last_message'],
            last_message_date: data[key]['last_message_date'],
            participants: data[key]['participants'],
        });
    }
    function convertDate(date) {
        let date_array = date.split(' ');
        let year_month_day = date_array[0].split('-');
        let hour_minute_second = date_array[1].split(':');
        let year = parseInt(year_month_day[0]);
        let month = parseInt(year_month_day[1] - 1);
        let day = parseInt(year_month_day[2]);
        let hour = parseInt(hour_minute_second[0]);
        let minute = parseInt(hour_minute_second[1]);
        let second = parseInt(hour_minute_second[2]);
        let date_obj = new Date(year, month, day, hour, minute, second).toLocaleString("en-US", { timeZone: "America/Chicago" });
        return date_obj;
    }
    data_array.sort(function (a, b) {
        return new Date(convertDate(b.last_message_date)) - new Date(convertDate(a.last_message_date));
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
                            time={person.last_message_date}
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
